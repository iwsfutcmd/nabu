/**
 * Cantonese classifiers and the nouns that take them (merging across words: packages/katantra/languages/yue's `phrase`, one merge, ADR 0158
 * carried to phrases): a classifier or measure word stands before its noun and merges onto it only where the noun lists
 * it (`listed: classifiers`, government by lexeme: the owner on #97, 2026-12-16). Nothing agrees and nothing is marked:
 * the merge only says which classifier a noun takes. Writes the tables a reviewer reads, docs/rules/yue-phrases.md, and
 * the vectors that pin them, conformance/realise-yue-phrases.json. Run from packages/core after changing the rules or a
 * noun's classifiers (and after a reviewer has checked the change):
 *   node scripts/yue-phrases.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexicon, OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import { compileLanguage, compileSpeller, findHeads, frameRoles, putsAt, realisePhrase, spell, type PhraseRealisedWord, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(readFileSync(`${ROOT}/packages/katantra/languages/yue/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/packages/katantra/languages/yue/lexemes.yaml`, "utf8")) as Lexicon;
const hanProfile = parse(readFileSync(`${ROOT}/profiles/yue-Hant-HK.standard.yaml`, "utf8")) as OrthographyProfile;
const jyutpingProfile = parse(readFileSync(`${ROOT}/profiles/yue-Latn.jyutping.yaml`, "utf8")) as OrthographyProfile;
const lang = compileLanguage(declared, lexicon);
const notation = declared.notation ?? { sets: {} };
const han = compileSpeller(hanProfile, notation);
const jyutping = compileSpeller(jyutpingProfile, notation);
if (!lang.ok || !han.ok || !jyutping.ok) throw new Error(JSON.stringify([lang, han, jyutping].flatMap((r) => (r.ok ? [] : r.error))));

/**
 * A phrase in shorthand, as the phrase explorer's address writes it: words apart by spaces, each its lexemes apart by
 * commas (the base marked by a leading * where there are several), then `>head:rel` where it depends on another.
 */
const parsePhrase = (spec: string): PhraseWord[] =>
  spec.split(" ").map((word, k) => {
    const [body = "", dep] = word.split(">");
    const lexemes = body.split(",").map((id) => (id.startsWith("*") ? { lexeme: `lexeme:${id.slice(1)}`, base: true } : { lexeme: `lexeme:${id}` }));
    const at = dep?.indexOf(":") ?? -1;
    return {
      n: k + 1,
      lexemes: lexemes.length === 1 ? [{ lexeme: (lexemes[0] as { lexeme: string }).lexeme }] : lexemes,
      ...(dep !== undefined && { head: Number(dep.slice(0, at)), rel: dep.slice(at + 1) }),
    };
  });

const vectors: unknown[] = [];
const short = (id: string): string => id.replace(/^lexeme:/u, "");
const spelled = (words: readonly PhraseRealisedWord[]): string => {
  const h = words.map((w) => spell(han.value, w.realisation.form).spelling).join("");
  const j = words.map((w) => spell(jyutping.value, w.realisation.form).spelling).join(" ");
  return `<bdi lang="yue-Hant-HK">${h}</bdi> ${j}`;
};

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (id: string, spec: string): string => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "yue", words };
  if (!r.ok) {
    vectors.push({ id: `realise/yue/phrase/${id}`, op: "realise-phrase", args, expected: { ok: false, error: r.error }, note: `${spec}: ${r.error.kind}.` });
    const e = r.error.kind === "word" ? r.error.error : r.error;
    const what = [e.kind, "lexeme" in e ? short(e.lexeme) : undefined, "at" in e ? `(at ${String(e.at)})` : undefined, "listed" in e ? `(not in its noun's ${String(e.listed)})` : undefined];
    return `✗ ${what.filter((x) => x !== undefined).join(" ")}`;
  }
  vectors.push({
    id: `realise/yue/phrase/${id}`,
    op: "realise-phrase",
    args,
    expected: { ok: true, value: r.value.map((w) => ({ n: w.n, added: w.added, removed: w.removed, realisation: { form: w.realisation.form } })) },
    note: `${spec}.`,
  });
  return spelled(r.value);
};

const nouns = lexicon.lexemes.filter((l) => (l.classifiers ?? []).length > 0);
const gloss = (id: string): string => lexicon.lexemes.find((l) => l.id === id)?.gloss?.["en"] ?? "";

let out = `# yue classifiers: government by lexeme (generated)
Written by packages/core/scripts/yue-phrases.ts from packages/katantra/languages/yue and profiles/yue-Hant-HK.standard.yaml and
yue-Latn.jyutping.yaml: never by hand. Merging across words: each phrase is its words joined by their relations (a
token's \`head\` and \`rel\`). One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its part
of speech's \`on\` in language.yaml's \`phrase\`. Cantonese agrees in nothing, but a noun selects its classifier or measure
word (Matthews & Yip 2011, 6.1.4): a classifier (\`clf\`) stands before its noun and merges onto it only where the noun
lists it under \`classifiers\` in lexemes.yaml (\`listed: classifiers\`: government by lexeme, the owner on #97,
2026-12-16), so a noun swapped in takes its own. A demonstrative, a number or a question word written with its classifier
(呢本, 嗰隻, 邊個, 幾位) is one token whose base is the classifier. A classifier with no noun after it (呢個係…, 三點,
十蚊) heads its own phrase. Every noun's list is REVIEW: the first is its usual one, the others those the course writes or
Cantonese commonly uses.
To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: \`#/yue/yue-Hant-HK/standard/phrases/w=呢,*本>2:clf 書\` (words apart by spaces, each its
lexemes apart by commas, the base marked *, then \`>head:rel\`).

## The nouns and their classifiers

| noun | | classifiers | the phrase |
|---|---|---|---|
`;
for (const n of nouns) {
  const id = short(n.id);
  const phrases = (n.classifiers ?? []).map((c) => phrase(`noun/${id}/${short(c)}`, `呢,*${short(c)}>2:clf ${id}`));
  out += `| <bdi lang="yue-Hant-HK">${id}</bdi> | ${n.gloss?.["en"] ?? ""} | ${(n.classifiers ?? []).map((c) => `<bdi lang="yue-Hant-HK">${short(c)}</bdi> (${gloss(c).split(/[;(]/u)[0]?.trim() ?? ""})`).join(", ")} | ${phrases.join("<br>")} |\n`;
}

out += `\n## A number before its classifier\n\n| | the phrase |\n|---|---|\n`;
for (const [key, spec, why] of [
  ["one-cat", "一 隻>3:clf 貓", "a number and a classifier, each a word of its own"],
  ["two-coffees", "兩 杯>3:clf 咖啡", "a measure word: two cups of coffee"],
  ["three-books", "三 本>3:clf 書", "三本書, three books"],
] as const)
  out += `| ${why} | ${phrase(key, spec)} |\n`;

out += `\n## What the rules refuse\n\n| | |\n|---|---|\n`;
for (const [key, spec, why] of [
  ["wrong-classifier", "呢,*隻>2:clf 書", "A classifier its noun does not take: a book takes 本, never 隻 (`listed`)."],
  ["measure-not-listed", "兩 碗>3:clf 咖啡", "A measure word its noun does not take: coffee comes in a 杯, not a 碗."],
  ["after", "書 呢,*本>1:clf", "A classifier after its noun: it stands before it (`at: before`)."],
] as const)
  out += `| ${phrase(`refused/${key}`, spec)} | ${why} |\n`;

out += `
## Heads found by the merge

Where a token states no head, core \`findHeads\` finds it by the same merge: a classifier attaches onto a noun after it
that lists it (the noun's list is the evidence, \`listed\`). Where it could attach onto more than one such noun (呢個人係我嘅
同事: 人 and 同事 both take 個), the course states the relation on its tokens (\`n\`, \`head\`, \`rel\`); a classifier that
stands alone beside one stated under the same noun is left unsettled (嗰架係邊架巴士: 嗰架 heads its own phrase, 1 in the
course, 2026-12-16). Each row is a phrase as the course writes it.

| phrase | the words | found | unsettled |
|---|---|---|---|
`;
const FOUND = [
  ["this-book", "呢,*本 書 係 我 嘅", "this book is mine: 本 onto 書"],
  ["two-coffees", "我 要 兩 杯 咖啡", "a measure word onto its noun"],
  ["two-nouns", "呢,*個 人 係 我 嘅 同事", "個 onto 人 or 同事: unsettled, stated in the course"],
  ["stated", "嗰,*架 係 邊,*架>4:clf 巴士", "嗰架 stands alone beside 邊架, stated: unsettled"],
  ["frame-obj", "我 想 飲 咖啡", "咖啡 the object of 飲 by its frame (ADR 0186)"],
  ["frame-rain", "聽日 會 落 雨", "雨 the object of 落 by its frame (ADR 0186)"],
] as const;
// The role each slot of a frame plays (ADR 0190): 食's by the language's rules, 落's object by its own statement.
for (const id of ["食", "落"]) {
  const entry = lang.value.lexemes.get(`lexeme:${id}`);
  if (entry === undefined) throw new Error(`no lexeme ${id}`);
  vectors.push({ id: `frame-roles/yue/${id}`, op: "frame-roles", args: { lang: "yue", lexeme: entry.id }, expected: frameRoles(lang.value.declared, entry), note: id === "落" ? "an override: rain is not acted on, it falls." : "a transitive verb: who does it, and what it is done to." });
}
for (const [id, spec, why] of FOUND) {
  const words = parsePhrase(spec);
  const r = findHeads(lang.value, words, { spellings: false });
  vectors.push({ id: `find-heads/yue/${id}`, op: "find-heads", args: { lang: "yue", words, spellings: false }, expected: r.ok ? { ok: true, value: r.value } : { ok: false, error: r.error }, note: `${id}: ${why}.` });
  if (!r.ok) {
    out += `| ${id} | \`${spec}\` | ✗ ${r.error.kind} | |\n`;
    continue;
  }
  const made = realisePhrase(lang.value, words.map((w) => ({ n: w.n, lexemes: w.lexemes })));
  const text = made.ok ? spelled(made.value) : `\`${spec}\``;
  const found = r.value.found.map((x) => `${String(x.n)} → ${String(x.head)} ${x.rel}`).join(", ");
  const unsettled = r.value.unsettled.map((x) => `${String(x.n)}: ${x.heads.map((h) => `${String(h.head)} ${h.rel}`).join(" or ")}`).join("; ");
  out += `| ${id}: ${why} | ${text} | ${found || "none"} | ${unsettled} |\n`;
}

out += `
## A noun put in another's place

A composed sentence may put another noun in a noun's place (core \`putsAt\`, ADR 0171 amendment, #98). Its classifier
is governed by lexeme (\`listed\`): where the noun put in does not take the classifier, the classifier becomes the
first the noun lists (一隻貓 → 一本書, reported as a word changed), and a noun that lists none is not put in. A verb's
\`frame\` (ADR 0186, REVIEW) names the semantic classes each of its slots expects: a noun put in that has classes and
none of them is marked absurd (我想飲雞), never refused; only a frame's grammatical slots refuse. Each row
is a phrase, the noun at the place named, and the nouns offered.

| phrase | offered | the puts |
|---|---|---|
`;
const PUTS = [
  ["one-cat", "我 有 一 隻>5:clf 貓", 5, ["lexeme:狗", "lexeme:書", "lexeme:錢"], "狗 keeps 隻, 書 takes 本, 錢 lists none"],
  ["this-cat", "呢,*隻>2:clf 貓 好 高", 2, ["lexeme:書", "lexeme:咖啡"], "the classifier written with its demonstrative changes with it"],
  ["drink", "我 想 飲 咖啡>3:obj", 4, ["lexeme:茶", "lexeme:雞"], "茶 is a drink; 雞 is put in but marked absurd: 飲's object expects a drink (ADR 0186)"],
  ["rain", "聽日 會 落 雨>3:obj", 4, ["lexeme:日"], "日 put in for 雨 is marked absurd: 落's object expects weather or a place (ADR 0186)"],
] as const;
for (const [id, spec, n, offered, why] of PUTS) {
  const words = parsePhrase(spec);
  const r = putsAt(lang.value, words, n, offered, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ lexeme: x.lexeme, ...(x.absurd === true && { absurd: true }), words: x.words.map((w) => ({ n: w.n, added: w.added, removed: w.removed, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-puts/yue/${id}`, op: "phrase-puts", args: { lang: "yue", words, n, lexemes: offered, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${id}: ${why}.` });
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => `${spelled(x.words)}${x.absurd === true ? " (absurd)" : ""}`).join("<br>");
  out += `| ${id}: ${why} | ${offered.map((o) => `\`${short(o)}\``).join(", ")} | ${text} |\n`;
}

writeFileSync(`${ROOT}/docs/rules/yue-phrases.md`, out);
writeFileSync(
  `${ROOT}/conformance/realise-yue-phrases.json`,
  `${JSON.stringify(
    {
      $comment:
        "Cantonese classifiers merging onto the nouns that list them (merging across words, `listed: classifiers`: government by lexeme), the forms refused, and heads found by the merge (`find-heads`); docs/rules/yue-phrases.md, written with these by packages/core/scripts/yue-phrases.ts. Every noun's list is REVIEW.",
      vectors,
    },
    null,
    1,
  )}\n`,
);
console.log(`${String(vectors.length)} vectors`);
