/**
 * Uzbek subjects and possessors and what they mark (merging across words: packages/katantra/languages/uz's `phrase`, one merge, ADR 0158
 * carried to phrases): a subject marks its person and number on its head (a finite verb's person ending, a predicate's
 * copula), a possessor in the genitive its person and number on the noun it owns (the possessive ending), each found by
 * `mergeFor` in place of the one the head was given. Writes the tables a reviewer reads, docs/rules/uz-phrases.md, and
 * the vectors that pin them, conformance/realise-uz-phrases.json. Run from packages/core after changing the rules (and
 * after a reviewer has checked the change):
 *   node scripts/uz-phrases.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexicon, OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import { compileLanguage, compileSpeller, findHeads, phraseVariants, realisePhrase, spell, type PhraseRealisedWord, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(readFileSync(`${ROOT}/packages/katantra/languages/uz/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/packages/katantra/languages/uz/lexemes.yaml`, "utf8")) as Lexicon;
const latinProfile = parse(readFileSync(`${ROOT}/profiles/uz-Latn.standard.yaml`, "utf8")) as OrthographyProfile;
const cyrillicProfile = parse(readFileSync(`${ROOT}/profiles/uz-Cyrl.standard.yaml`, "utf8")) as OrthographyProfile;
const lang = compileLanguage(declared, lexicon);
const notation = declared.notation ?? { sets: {} };
const latn = compileSpeller(latinProfile, notation);
const cyrl = compileSpeller(cyrillicProfile, notation);
if (!lang.ok || !latn.ok || !cyrl.ok) throw new Error(JSON.stringify([lang, latn, cyrl].flatMap((r) => (r.ok ? [] : r.error))));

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
  const l = words.map((w) => spell(latn.value, w.realisation.form).spelling).join(" ");
  const c = words.map((w) => spell(cyrl.value, w.realisation.form).spelling).join(" ");
  return `${l} <bdi lang="uz-Cyrl">${c}</bdi>`;
};

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (id: string, spec: string): { text: string; words?: readonly PhraseRealisedWord[] } => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "uz", words };
  if (!r.ok) {
    vectors.push({ id: `realise/uz/phrase/${id}`, op: "realise-phrase", args, expected: { ok: false, error: r.error }, note: `${spec}: ${r.error.kind}.` });
    const e = r.error.kind === "word" ? r.error.error : r.error;
    const what = [e.kind, "feature" in e ? e.feature : undefined, "lexemes" in e ? `(${e.lexemes.map(short).join(", ")})` : undefined, "lexeme" in e ? short(e.lexeme) : undefined, "at" in e ? `(at ${String(e.at)})` : undefined, "missing" in e ? e.missing.join(" ") : undefined];
    return { text: `✗ ${what.filter((x) => x !== undefined).join(" ")}` };
  }
  const text = spelled(r.value);
  vectors.push({
    id: `realise/uz/phrase/${id}`,
    op: "realise-phrase",
    args,
    expected: { ok: true, value: r.value.map((w) => ({ n: w.n, added: w.added, removed: w.removed, realisation: { form: w.realisation.form } })) },
    note: `${spec}.`,
  });
  return { text, words: r.value };
};

/** What the head marks: its lexemes after the merge, those it was given and lost named. */
const how = (w: PhraseRealisedWord | undefined): string => {
  if (w === undefined) return "";
  const lexemes = w.lexemes.map((l) => (l.base === true ? `**${short(l.lexeme)}**` : short(l.lexeme))).join(" + ");
  return `${lexemes}${w.removed.length > 0 ? ` (in place of ${w.removed.map(short).join(", ")})` : ""}`;
};

const SUBJECTS = [
  ["men", "I"],
  ["sen", "you (one, familiar)"],
  ["siz", "you (polite)"],
  ["siz,pl", "you (several: sizlar)"],
  ["biz", "we"],
  ["u", "he, she, it"],
  ["ular", "they"],
  ["ota", "the father"],
  ["ota,pl", "the fathers"],
] as const;
const asWord = (s: string, kase: string): string => `*${s},${kase}`;
const HEADS = [
  ["past", "keldim, I came: the past's person endings", "*kelmoq,past,past-1sg"],
  ["present", "boraman, I go: the present-future's endings, the copula's", "*bormoq,pres,cop-1sg"],
  ["predicate", "talabaman, I am a student: the copula on a predicate", "*talaba,nom,cop-1sg"],
] as const;

let out = `# uz subjects and possessors: agreement across words (generated)
Written by packages/core/scripts/uz-phrases.ts from packages/katantra/languages/uz and profiles/uz-Latn.standard.yaml and
uz-Cyrl.standard.yaml: never by hand. Merging across words: each phrase is its words joined by their relations (a token's
\`head\` and \`rel\`). One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its part of
speech's \`on\` in language.yaml's \`phrase\`. A subject (\`nsubj\`, in the nominative) stands before its head and has its
person and number marked there (\`marks\`): its head takes them, by \`mergeFor\`, in place of the person ending or copula it
was given. A possessor (\`nmod:poss\`, in the genitive) has its person and number marked on the noun it owns, as the
possessive's layered values (\`Person[psor]\`, \`Number[psor]\`, \`Polite[psor]\`: UD's layer for the possessor). A value no
lexeme of the head can bring is left unmarked (the third person singular: keldi), and a value the subject leaves open
may be brought beside one it marks (sizlar's -ngiz, which says Polite=Form, beside -lar). A noun or a name heads a third
person's phrase (\`realises: {Person: '3'}\`). Every form is REVIEW.
To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: \`#/uz/uz-Latn/standard/phrases/w=*men,nom>2:nsubj *kelmoq,past,p3\` (words apart by spaces,
each its lexemes apart by commas, the base marked *, then \`>head:rel\`).

Uzbek drops its subject and possessor pronouns where the head still marks them (REVIEW), and a
verb with a third person plural subject may leave its -lar out (ular keldi beside ular keldilar): the tables give the form
the subject marks whole.
`;
for (const [key, title, head] of HEADS) {
  out += `\n## ${title}\n\n| subject | | the phrase | the head |\n|---|---|---|---|\n`;
  for (const [s, gloss] of SUBJECTS) {
    const r = phrase(`${key}/${s.replace(/,/gu, "-")}`, `${asWord(s, "nom")}>2:nsubj ${head}`);
    out += `| ${s.replace(",pl", "lar")} | ${gloss} | ${r.text} | ${how(r.words?.[1])} |\n`;
  }
}
out += `\n## A possessor and its noun: kitobim, my book\n\n| possessor | | the phrase | the noun |\n|---|---|---|---|\n`;
for (const [s, gloss] of SUBJECTS) {
  const r = phrase(`possessor/${s.replace(/,/gu, "-")}`, `${asWord(s, "gen")}>2:nmod:poss *kitob,poss-1sg,nom`);
  out += `| ${s.replace(",pl", "lar")} | ${gloss} | ${r.text} | ${how(r.words?.[1])} |\n`;
}
out += `\n## What the rules refuse\n\n| | |\n|---|---|\n`;
const refused = [
  ["after", "*kelmoq,past,past-1sg *men,nom>1:nsubj", "A subject after its verb: a subject stands before its head (`at: before`)."],
  ["two-subjects", "*men,nom>3:nsubj *sen,nom>3:nsubj *kelmoq,past,past-1sg", "Two subjects marking two persons on one verb: the person is marked twice."],
  ["possessor-nominative", "*men,nom>2:nmod:poss *kitob,poss-1sg,nom", "A possessor in the nominative: a possessor is in the genitive (`as`)."],
] as const;
for (const [key, spec, why] of refused) out += `| ${phrase(`refused/${key}`, spec).text} | ${why} |\n`;

out += `
## Heads found by the merge

A course's tokens state no head: core \`findHeads\` finds them by the same merge. A word attaches onto another by a relation
of its part of speech's \`on\` only where the two, merged, are what the sentence writes and the head marks a value the word
decides: its person and number, never one its part of speech brings of itself (a noun's third person). A word that more
than one head would take is left unsettled: a subject shared by two clauses (Men ketdim, chunki band edim), a possessor
before two owned nouns (Mening akam yoʻq, opam bor). \`nabu heads\` does not read a head a token states yet, so these stay
unsettled (9 in the course, 2026-12-16); each is a right reading either way. Each row is a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
`;
const FOUND = [
  ["s.15", "*men,nom *aziz,nom,cop-1sg", "the predicate's copula marks its subject"],
  ["s.cv07.1", "*men,nom *uchrashmoq,past,past-1sg", "the verb's ending marks its subject"],
  ["possessor", "*men,gen *kitob,poss-1sg,nom", "the possessive marks its possessor"],
  ["s.cf04.15", "*ular,nom *quti,pl,acc *ochmoq,pres,pres-3sg,p3pl", "a plural object takes -lar too: unsettled"],
  ["s.cv07.10", "*u,nom *qaytmoq,past,p3", "a third person: the verb's zero marks it"],
] as const;
for (const [id, spec, why] of FOUND) {
  const words = parsePhrase(spec);
  const r = findHeads(lang.value, words, { spellings: false });
  vectors.push({ id: `find-heads/uz/${id}`, op: "find-heads", args: { lang: "uz", words, spellings: false }, expected: r.ok ? { ok: true, value: r.value } : { ok: false, error: r.error }, note: `${id}: ${why}.` });
  if (!r.ok) {
    out += `| ${id} | \`${spec}\` | ✗ ${r.error.kind} | |\n`;
    continue;
  }
  const joined = words.map((w) => {
    const f = r.value.found.find((x) => x.n === w.n);
    return f === undefined ? w : { ...w, head: f.head, rel: f.rel };
  });
  const made = realisePhrase(lang.value, joined);
  const text = made.ok ? spelled(made.value) : `\`${spec}\``;
  const found = r.value.found.map((x) => `${String(x.n)} → ${String(x.head)} ${x.rel}`).join(", ");
  const unsettled = r.value.unsettled.map((x) => `${String(x.n)}: ${x.heads.map((h) => `${String(h.head)} ${h.rel}`).join(" or ")}`).join("; ");
  out += `| ${id}: ${why} | ${text} | ${found || "none"} | ${unsettled} |\n`;
}

out += `
## Left out, left unmarked

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out (core
\`phraseVariants\`, language.yaml \`drop\` and \`unmarked\`), and the one merge makes each variant. A subject or possessor
pronoun may be left out where its head still marks one of its values; a third person plural's -lar may be left out on the
verb or the copula; a noun subject or possessor is never left out. \`nabu variants ../courses/uz --write\` adds them to
the accept sets. Every row is REVIEW.

| phrase | the variants |
|---|---|
`;
const VARIANTS = [
  ["drop-verb", "*men,nom>2:nsubj *kelmoq,past,past-1sg", "a verb's ending says I"],
  ["lar-verb", "*ular,nom>2:nsubj *kelmoq,past,p3,p3pl", "they: the pronoun or -lar left out, never both"],
  ["noun-lar", "*ota,pl,nom>2:nsubj *kelmoq,past,p3,p3pl", "a noun subject: -lar left out, the noun stays"],
  ["copula-1sg", "*men,nom>2:nsubj *talaba,nom,cop-1sg", "a copula: the pronoun left out"],
  ["possessor", "*men,gen>2:nmod:poss *kitob,poss-1sg,nom", "a possessor pronoun left out"],
  ["noun-possessor", "*ota,gen>2:nmod:poss *kitob,poss-3,nom", "a noun possessor: nothing left out"],
] as const;
for (const [id, spec, why] of VARIANTS) {
  const words = parsePhrase(spec);
  const r = phraseVariants(lang.value, words, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ dropped: x.dropped, left: x.left, alike: x.alike, words: x.words.map((w) => ({ n: w.n, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-variants/uz/${id}`, op: "phrase-variants", args: { lang: "uz", words, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${spec}: ${why}.` });
  const made = realisePhrase(lang.value, words, { spellings: false });
  const self = made.ok ? spelled(made.value) : "✗";
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => spelled(x.words)).join("<br>");
  out += `| ${self}: ${why} | ${text} |\n`;
}

writeFileSync(`${ROOT}/docs/rules/uz-phrases.md`, out);
writeFileSync(
  `${ROOT}/conformance/realise-uz-phrases.json`,
  `${JSON.stringify(
    {
      $comment:
        "Uzbek subjects marking their person and number on their verb or predicate and possessors on the noun they own (merging across words, `marks`), heads found by the merge (`find-heads`), and left out or left unmarked (`phrase-variants`); docs/rules/uz-phrases.md, written with these by packages/core/scripts/uz-phrases.ts. Every form is REVIEW.",
      vectors,
    },
    null,
    1,
  )}\n`,
);
console.log(`${String(vectors.length)} vectors`);
