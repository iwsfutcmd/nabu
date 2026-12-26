/**
 * Manchu pronouns and the case their role governs (merging across words: packages/katantra/languages/mnc's `phrase`, one merge, ADR 0158
 * carried to phrases). A Manchu verb marks no person and a noun no possessor, so nothing is marked on a head: a
 * pronoun's role decides its case (`as`), the nominative as a subject, the genitive as an owner, the accusative as an
 * object. Writes the tables a reviewer reads, docs/rules/mnc-phrases.md, and the vectors that pin them,
 * conformance/realise-mnc-phrases.json. Run from packages/core after changing the rules (and after a reviewer has
 * checked the change):
 *   node scripts/mnc-phrases.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexicon, OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import { compileLanguage, compileSpeller, findHeads, realisePhrase, spell, type PhraseRealisedWord, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(readFileSync(`${ROOT}/packages/katantra/languages/mnc/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/packages/katantra/languages/mnc/lexemes.yaml`, "utf8")) as Lexicon;
const latinProfile = parse(readFileSync(`${ROOT}/profiles/mnc-Latn.mollendorff.yaml`, "utf8")) as OrthographyProfile;
const scriptProfile = parse(readFileSync(`${ROOT}/profiles/mnc-Mong.standard.yaml`, "utf8")) as OrthographyProfile;
const lang = compileLanguage(declared, lexicon);
const notation = declared.notation ?? { sets: {} };
const latn = compileSpeller(latinProfile, notation);
const mong = compileSpeller(scriptProfile, notation);
if (!lang.ok || !latn.ok || !mong.ok) throw new Error(JSON.stringify([lang, latn, mong].flatMap((r) => (r.ok ? [] : r.error))));

/** A phrase in the phrase explorer's shorthand: words apart by spaces, lexemes by commas, the base marked *, `>head:rel`. */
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
  const l = words.map((w) => spell(latn.value, w.realisation.form).spelling).join(" ");
  const m = words.map((w) => spell(mong.value, w.realisation.form).spelling).join(" ");
  return `${l} <bdi lang="mnc-Mong">${m}</bdi>`;
};

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (id: string, spec: string): string => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "mnc", words };
  if (!r.ok) {
    vectors.push({ id: `realise/mnc/phrase/${id}`, op: "realise-phrase", args, expected: { ok: false, error: r.error }, note: `${spec}: ${r.error.kind}.` });
    const e = r.error.kind === "word" ? r.error.error : r.error;
    const what = [e.kind, "feature" in e ? e.feature : undefined, "lexemes" in e ? `(${e.lexemes.map(short).join(", ")})` : undefined, "lexeme" in e ? short(e.lexeme) : undefined, "at" in e ? `(at ${String(e.at)})` : undefined, "missing" in e ? e.missing.join(" ") : undefined];
    return `✗ ${what.filter((x) => x !== undefined).join(" ")}`;
  }
  vectors.push({
    id: `realise/mnc/phrase/${id}`,
    op: "realise-phrase",
    args,
    expected: { ok: true, value: r.value.map((w) => ({ n: w.n, added: w.added, removed: w.removed, realisation: { form: w.realisation.form } })) },
    note: `${spec}.`,
  });
  return spelled(r.value);
};

const PRONOUNS = [
  ["bi", "nom", "I"],
  ["si", "", "you (one)"],
  ["i", "", "he, she"],
  ["be", "nom", "we (not you)"],
  ["muse", "", "we (with you)"],
  ["suwe", "", "you (several)"],
  ["ce", "", "they"],
] as const;
const word = (p: string, kase: string): string => (kase === "" ? p : `*${p},${kase}`);

let out = `# mnc pronouns: the case a role governs (generated)
Written by packages/core/scripts/mnc-phrases.ts from packages/katantra/languages/mnc and profiles/mnc-Latn.mollendorff.yaml and
mnc-Mong.standard.yaml: never by hand. Merging across words: each phrase is its words joined by their relations (a token's
\`head\` and \`rel\`). One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its part of
speech's \`on\` in language.yaml's \`phrase\`. A Manchu verb marks no person and a noun no possessor (Gorelova pp. 216-219),
so no head marks anything: an owner's or object's role governs its case (\`as\`). A subject (\`nsubj\`) stands before its
verb or predicate as it is: the nominative is unmarked (only bi and be have a form of their own for it, beside min-, men-,
which a zero \`nom\` brings onto them alone), so a subject governs no case and a subject in another case is not refused
(REVIEW: the merge cannot yet say "in the nominative, or in no case"); an owner (\`nmod:poss\`) before its noun in the genitive; an object (\`obj\`) before its verb
in the accusative. The pronoun writes its case as one word with it (mini, mimbe); a noun takes its case word apart
(bithe be), a word of its own that no rule here governs. Nothing may be left out: no head says anything of its pronoun,
so the phrase states no \`drop\`. Every form is REVIEW.
To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: \`#/mnc/mnc-Latn/mollendorff/phrases/w=*bi,nom>2:nsubj *genembi,impf\`.
`;
const TABLES = [
  ["subject", "A subject: bi genembi, I go", (p: string, k: string) => `${word(p, k === "" ? "" : "nom")}>2:nsubj *genembi,impf`],
  ["owner", "An owner: mini boo, my house", (p: string) => `*${p},i.gen>2:nmod:poss boo`],
  ["object", "An object: mimbe tuwambi, he looks at me", (p: string) => `*${p},be.acc>2:obj *tuwambi,impf`],
] as const;
for (const [key, title, make] of TABLES) {
  out += `\n## ${title}\n\n| pronoun | | the phrase |\n|---|---|---|\n`;
  for (const [p, k, gloss] of PRONOUNS) out += `| ${p} | ${gloss} | ${phrase(`${key}/${p}`, make(p, k))} |\n`;
}
out += `\n## What the rules refuse\n\n| | |\n|---|---|\n`;
const refused = [
  ["after", "*genembi,impf *bi,nom>1:nsubj", "A subject after its verb: a subject stands before its head (`at: before`)."],
  ["owner-nominative", "*bi,nom>2:nmod:poss boo", "An owner in the nominative: an owner is in the genitive (`as`)."],
  ["object-genitive", "*bi,i.gen>2:obj *tuwambi,impf", "An object in the genitive: an object is in the accusative (`as`)."],
] as const;
for (const [key, spec, why] of refused) out += `| ${phrase(`refused/${key}`, spec)} | ${why} |\n`;

out += `
## Heads found by the merge

A course's tokens state no head: core \`findHeads\` finds one only where the head marks a value the word decides. No
Manchu head marks anything, so the merge finds no head and leaves none unsettled (\`nabu heads ../courses/mnc\`: 0 found,
0 unsettled). Composition rests on noun swaps, which need no head (ADR 0171 amendment).

| sentence | the words | found | unsettled |
|---|---|---|---|
`;
const FOUND = [
  ["subject", "*bi,nom *genembi,impf", "a subject and its verb"],
  ["owner", "*bi,i.gen boo", "an owner and its noun"],
] as const;
for (const [id, spec, why] of FOUND) {
  const words = parsePhrase(spec);
  const r = findHeads(lang.value, words, { spellings: false });
  vectors.push({ id: `find-heads/mnc/${id}`, op: "find-heads", args: { lang: "mnc", words, spellings: false }, expected: r.ok ? { ok: true, value: r.value } : { ok: false, error: r.error }, note: `${id}: ${why}: nothing marked, no head found.` });
  const found = r.ok ? r.value.found.map((x) => `${String(x.n)} → ${String(x.head)} ${x.rel}`).join(", ") : `✗ ${r.error.kind}`;
  const unsettled = r.ok ? r.value.unsettled.map((x) => String(x.n)).join(", ") : "";
  out += `| ${why} | \`${spec}\` | ${found || "none"} | ${unsettled || "none"} |\n`;
}

writeFileSync(`${ROOT}/docs/rules/mnc-phrases.md`, out);
writeFileSync(
  `${ROOT}/conformance/realise-mnc-phrases.json`,
  `${JSON.stringify(
    {
      $comment:
        "Manchu pronouns in the case their role governs (merging across words, `as`: a subject's nominative, an owner's genitive, an object's accusative), what the rules refuse, and heads the merge cannot find (`find-heads`: nothing is marked); docs/rules/mnc-phrases.md, written with these by packages/core/scripts/mnc-phrases.ts. Every form is REVIEW.",
      vectors,
    },
    null,
    1,
  )}\n`,
);
console.log(`${String(vectors.length)} vectors`);
