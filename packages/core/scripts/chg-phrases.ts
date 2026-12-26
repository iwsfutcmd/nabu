/**
 * Chaghatay subjects and what they mark (merging across words: packages/katantra/languages/chg's `phrase`, one merge, ADR 0158 carried to
 * phrases): a subject marks its person and number on its head (`marks`, head-marking agreement), a finite verb's
 * person ending or a predicate's copula, each found by `mergeFor` in place of the one the head was given. Writes the
 * tables a reviewer reads, docs/rules/chg-phrases.md, and the vectors that pin them, conformance/realise-chg-phrases.json.
 * Run from packages/core after changing the rules (and after a reviewer has checked the change):
 *   node scripts/chg-phrases.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexicon, OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import { compileLanguage, compileSpeller, findHeads, phraseVariants, putsAt, realisePhrase, spell, swapsAt, type PhraseRealisedWord, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(readFileSync(`${ROOT}/packages/katantra/languages/chg/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/packages/katantra/languages/chg/lexemes.yaml`, "utf8")) as Lexicon;
const arabic = parse(readFileSync(`${ROOT}/profiles/chg-Arab.standard.yaml`, "utf8")) as OrthographyProfile;
const latin = parse(readFileSync(`${ROOT}/profiles/chg-Latn.schluessel.yaml`, "utf8")) as OrthographyProfile;
const lang = compileLanguage(declared, lexicon);
const notation = declared.notation ?? { sets: {} };
const arab = compileSpeller(arabic, notation);
const latn = compileSpeller(latin, notation);
if (!lang.ok || !arab.ok || !latn.ok) throw new Error(JSON.stringify([lang, arab, latn].flatMap((r) => (r.ok ? [] : r.error))));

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
  const a = words.map((w) => spell(arab.value, w.realisation.form).spelling).join(" ");
  const l = words.map((w) => spell(latn.value, w.realisation.form).spelling).join(" ");
  return `<bdi lang="chg" dir="rtl">${a}</bdi> ${l}`;
};

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (id: string, spec: string): { text: string; words?: readonly PhraseRealisedWord[] } => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "chg", words };
  if (!r.ok) {
    vectors.push({ id: `realise/chg/phrase/${id}`, op: "realise-phrase", args, expected: { ok: false, error: r.error }, note: `${spec}: ${r.error.kind}.` });
    const e = r.error.kind === "word" ? r.error.error : r.error;
    const what = [e.kind, "feature" in e ? e.feature : undefined, "lexemes" in e ? `(${e.lexemes.map(short).join(", ")})` : undefined, "lexeme" in e ? short(e.lexeme) : undefined, "at" in e ? `(at ${String(e.at)})` : undefined, "missing" in e ? e.missing.join(" ") : undefined];
    return { text: `✗ ${what.filter((x) => x !== undefined).join(" ")}` };
  }
  const text = spelled(r.value);
  vectors.push({
    id: `realise/chg/phrase/${id}`,
    op: "realise-phrase",
    args,
    expected: { ok: true, value: r.value.map((w) => ({ n: w.n, added: w.added, removed: w.removed, realisation: { form: w.realisation.form } })) },
    note: `${spec}.`,
  });
  return { text, words: r.value };
};

/** What the head marks: its lexemes after the merge, those it was given and lost struck through. */
const how = (w: PhraseRealisedWord | undefined): string => {
  if (w === undefined) return "";
  const lexemes = w.lexemes.map((l) => (l.base === true ? `**${short(l.lexeme)}**` : short(l.lexeme))).join(" + ");
  return `${lexemes}${w.removed.length > 0 ? ` (in place of ${w.removed.map(short).join(", ")})` : ""}`;
};

const SUBJECTS = [
  ["man", "I"],
  ["san", "you (one, familiar)"],
  ["siz", "you (polite)"],
  ["biz", "we"],
  ["bizlar", "we (bizlär)"],
  ["sizlar", "you (several)"],
  ["ul", "he, she, it"],
  ["ular", "they"],
  ["padishah,nom", "the king"],
  ["padishah,pl,nom", "the kings"],
] as const;
const asWord = (s: string): string => (s.includes(",") ? `*${s}` : `*${s},nom`);
const HEADS = [
  ["past", "kättim, I left (s.cf07.1): the past's endings (S 6.3.1, p. 36)", "*kat,past,pp1s"],
  ["present", "kätämän, I leave (s.cf04.2): the Present-Future's endings (S 5.2.1, pp. 27-28)", "*kat,pres,p1s"],
  ["predicate", "inimän, I am a younger brother (s.cf01.2): the copula on a predicate (S 4.3.2, pp. 22-23)", "*ini,nom,cop.1s"],
] as const;

let out = `# chg subjects: agreement across words (generated)
Written by packages/core/scripts/chg-phrases.ts from packages/katantra/languages/chg and profiles/chg-Arab.standard.yaml and
chg-Latn.schluessel.yaml: never by hand. Merging across words: each phrase is its words joined by their relations (a
token's \`head\` and \`rel\`). One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its part
of speech's \`on\` in language.yaml's \`phrase\`. A subject (\`nsubj\`) stands before its head and has its person and number
marked there (\`marks\`): its head takes them, by \`mergeFor\`, in place of the person ending or copula it was given. A value
no lexeme of the head can bring is left unmarked (the third person singular: kätti), and a value the subject leaves open
may be brought beside one it marks (sizlär's -siz, which says Polite=Form, beside -lär). A predicate that writes no copula
is left as written (S 4.3.3, p. 23: män bay). A noun or a name heads a third person's phrase. Every form is REVIEW.
To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: \`#/chg/chg-Arab/standard/phrases/w=*sizlar,nom>2:nsubj *kat,past,pp1s\` (words apart by spaces,
each its lexemes apart by commas, the base marked *, then \`>head:rel\`).

Chaghatay drops its subject pronouns (the owner, 2026-12-08; S 4.3.3, 6.1), and a verb with a plural subject may leave
its -lAr out (S 6.3.1, p. 36: ular bardi; S 8, ular erdi(lär)): the tables give the form the subject marks whole.
`;
for (const [key, title, head] of HEADS) {
  out += `\n## ${title}\n\n| subject | | the phrase | the head |\n|---|---|---|---|\n`;
  for (const [s, gloss] of SUBJECTS) {
    const r = phrase(`${key}/${s.replace(/,/gu, "-")}`, `${asWord(s)}>2:nsubj ${head}`);
    out += `| ${s.split(",")[0] ?? s} | ${gloss} | ${r.text} | ${how(r.words?.[1])} |\n`;
  }
}
out += `\n## A predicate with no copula\n\n| subject | | the phrase | the head |\n|---|---|---|---|\n`;
for (const [s, gloss] of SUBJECTS.slice(0, 3)) {
  const r = phrase(`predicate-bare/${s}`, `${asWord(s)}>2:nsubj *ini,nom`);
  out += `| ${s} | ${gloss} | ${r.text} | ${how(r.words?.[1])} |\n`;
}
out += `\n## What the rules refuse\n\n| | |\n|---|---|\n`;
const refused = [
  ["after", "*kat,past,pp1s *man,nom>1:nsubj", "A subject after its verb: a subject stands before its head (`at: before`)."],
  ["two-subjects", "*man,nom>3:nsubj *san,nom>3:nsubj *kat,past,pp1s", "Two subjects marking two persons on one verb: the person is marked twice."],
] as const;
for (const [key, spec, why] of refused) out += `| ${phrase(`refused/${key}`, spec).text} | ${why} |\n`;

out += `
## Heads found by the merge

A course's tokens state no head: core \`findHeads\` finds them by the same merge. A word attaches onto another by a relation
of its part of speech's \`on\` only where the two, merged, are what the sentence writes (neither word gains or loses a
lexeme) and the head marks a value the word decides: its person and number, never one its part of speech brings of
itself (a noun's third person: a bare object is no subject). A word that more than one head would take is left
unsettled, and so is a word beside another the same head would take by the same relation. A word whose own lexemes
bring what a head marks (a predicate with its copula) heads its clause. Each row is a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
`;
const FOUND = [
  ["s.cf01.2", "*man,nom *ini,nom,cop.1s", "the predicate's copula marks its subject"],
  ["s.cf07.1", "*man,nom *kat,past,pp1s", "the verb's ending marks its subject"],
  ["s.cf05.1", "*man,nom *pichaq,acc *ach,pres,p1s", "an object in the accusative is not taken"],
  ["s.cv04.2", "*ul,nom *namaz,nom *ota,pres,p3.dur", "a bare object is not taken: the noun's third person is its own"],
  ["s.02.24", "ul.that *shahar,loc *at,nom yoq", "ul as a determiner (ul.that) is no subject; yoq marks no person"],
  ["s.cf01.19", "*ul,nom *alma,nom emas", "emas marks no person: nothing proves the relation"],
  ["s.13.20", "*ul,nom *bazar,dat *bar.go,aor,p3 *er,past,p3", "two verbs that each mark a third person: unsettled"],
] as const;
for (const [id, spec, why] of FOUND) {
  const words = parsePhrase(spec);
  const r = findHeads(lang.value, words, { spellings: false });
  vectors.push({ id: `find-heads/chg/${id}`, op: "find-heads", args: { lang: "chg", words, spellings: false }, expected: r.ok ? { ok: true, value: r.value } : { ok: false, error: r.error }, note: `${id}: ${why}.` });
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
## A subject swapped

A composed sentence (recombination, docs/rules/chg.md) puts in a subject's place each lexeme that differs from it only in
what a head marks for it (core \`swapsAt\`; chg's personal pronouns, never kim or öz), and the one merge makes the head
again. A phrase with a reflexive (UD Reflex=Yes: öz) is not swapped: the reflexive agrees with its antecedent, which the
merge does not join yet. Nor is a first person, in either number, put in where a first-person personal pronoun no head
marks (an object, a postposition's complement) stands: we are I and others, so the subject would take in its referent,
which needs a reflexive (ul män učun kälür never becomes biz män učun kälämiz, which would want özümiz). A second person
may be another addressee, so it is put in (män sän učun kälämän becomes sän sän učun käläsän: you, for you over there;
the same addressee's line is the authored özüŋ učun; ADR 0183, the owner's ruling of 2026-12-20). Only a pronoun of the subject's own
clause counts (the PRON role's \`binding\`; core \`clausesOf\`): a conjunction joining clauses (\`clause\`: ammā, kim,
-ke; not wa or taqi, which join words as well, so a clause they join is not split) ends one, so män munda, ammā ul
anda·dur becomes män munda, ammā män anda·män. A wa or taqi whose token states its head (\`rel: cc\`, the conjunct after
it, as UD attaches a cc; issue #442) joins clauses where that conjunct is a predicate (a verb, a word with a copula or
a subject): män inimän wä ul siŋil·dur, its wä stated cc of siŋil·dur, is two clauses, and its ul may become män. One
with no head stated never splits a clause (#118). Each row is a course sentence, its subject found by the merge, swapped
at the word named.

| sentence | the swaps |
|---|---|
`;
const SWAPS = [
  ["s.cf07.1", "*man,nom>2:nsubj *kat,past,pp1s", "a verb's ending"],
  ["s.cf05.1", "*man,nom>3:nsubj *pichaq,acc *ach,pres,p1s", "the Present-Future, an object between"],
  ["s.cf01.2", "*man,nom>2:nsubj *ini,nom,cop.1s", "a predicate's copula"],
  ["s.09.9", "*ul,nom>4:nsubj *oz,nom *kitab,poss3,acc *oqu,past,p3", "a reflexive: no swap"],
  ["s.cf06.7", "*man,nom>4:nsubj *san,nom ucun *kal,pres,p1s", "a postposition's second person: sän too (another addressee, ADR 0183)"],
  ["s.cf05.19", "*ular,nom>3:nsubj *biz,dat *kal,pres,p3.dur,p3pl", "a first-person object: never män, biz or bizlär (we are I and others, ADR 0183)"],
  ["apart", "*ul,nom>4:nsubj *alma,nom *san,dat *bar.give,past,p3", "a second-person object not beside its subject: sän too (another addressee)"],
  ["s.cf04.26", "*man,nom *bu,loc amma *ul,nom>5:nsubj *ul,loc,dur", "at 4, across clauses: män in the first clause is no concern of the second, so män is put in", 4],
  ["clause", "*man,nom *bu,loc amma *ul,nom>7:nsubj *alma,nom *man,dat *bar.give,past,p3", "at 4, a first-person object in the subject's own clause after ammā: never män, biz or bizlär", 4],
  ["wa-clause", "*man,nom *ini,nom,cop.1s wa>5:cc *ul,nom>5:nsubj *singil,nom,dur", "at 4, after s.cf01.27 with its män left unattached: wä stated cc of siŋil·dur, a predicate by its copula (issue #442), so two clauses and män is put in", 4],
  ["wa-no-head", "*man,nom *ini,nom,cop.1s wa *ul,nom>5:nsubj *singil,nom,dur", "at 4, the same with no head stated: one clause (#118), never män, biz or bizlär", 4],
  ["wa-word", "*man,nom *ini,nom,cop.1s wa>4:cc *ul,nom>5:nsubj *singil,nom,dur", "at 4, wä stated cc of ul, no predicate: it joins words, one clause (constructed)", 4],
  ["taqi-clause", "*ul,nom>3:nsubj *man,acc *kor,past,p3 taqi>6:cc *ul,nom>6:nsubj *kul,past,p3", "at 5, ul mäni kördi taqi ul küldi (constructed): taqi stated cc of küldi, a verb (issue #442), so the object mäni is in the other clause and män is put in", 5],
  ["taqi-no-head", "*ul,nom>3:nsubj *man,acc *kor,past,p3 taqi *ul,nom>6:nsubj *kul,past,p3", "at 5, the same with no head stated: one clause, never män, biz or bizlär", 5],
] as const;
for (const [id, spec, why, at = 1] of SWAPS as readonly (readonly [string, string, string, number?])[]) {
  const words = parsePhrase(spec);
  const r = swapsAt(lang.value, words, at, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ lexeme: x.lexeme, words: x.words.map((w) => ({ n: w.n, added: w.added, removed: w.removed, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-swaps/chg/${id}`, op: "phrase-swaps", args: { lang: "chg", words, n: at, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${id}: ${why}.` });
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => spelled(x.words)).join("<br>");
  out += `| ${id}: ${why} | ${text} |\n`;
}

out += `
## A noun put in another's place

A composed sentence may also put another lexeme in a noun's place (core \`putsAt\`, ADR 0171 amendment): one of the same
part of speech, the same values of its own and another meaning, its merged lexemes kept, and the one merge makes the
word again (the allomorphs follow the new stem). A lexeme of another part of speech, the word's own, or one another
word of the sentence writes (ini pičaq tilädi never becomes ini ini tilädi) is passed over,
and so is a word of a phrase (ADR 0170: a light verb's noun, a set ezafe phrase's words), whose meaning is the phrase's.
Each row is a course sentence, the noun at the place named, and the lexemes offered.

| sentence | offered | the puts |
|---|---|---|
`;
const PUTS = [
  ["s.cf05.1", "*man,nom>3:nsubj *pichaq,acc *ach,pres,p1s", 2, ["lexeme:kitab", "lexeme:at.name", "lexeme:kat", "lexeme:pichaq"], "an object with -ni"],
  ["s.09.9", "*ul,nom>4:nsubj *oz,nom *kitab,poss3,acc *oqu,past,p3", 3, ["lexeme:pichaq", "lexeme:at.name"], "a possessed object"],
  ["s.14.22", "*shukr-qil,nom *shukr-qil,past,p3", 1, ["lexeme:kitab", "lexeme:namaz"], "a word of a phrase (šukr qïl-, a light verb): none"],
  ["s.cf08.18", "*ini,nom>3:nsubj *pichaq,nom *tila,past,p3", 2, ["lexeme:ini", "lexeme:alma"], "a noun the sentence writes already: never ini"],
] as const;
for (const [id, spec, n, offered, why] of PUTS) {
  const words = parsePhrase(spec);
  const r = putsAt(lang.value, words, n, offered, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ lexeme: x.lexeme, words: x.words.map((w) => ({ n: w.n, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-puts/chg/${id}`, op: "phrase-puts", args: { lang: "chg", words, n, lexemes: offered, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${id}: ${why}.` });
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => spelled(x.words)).join("<br>");
  out += `| ${id}: ${why} | ${offered.map((o) => `\`${o.replace("lexeme:", "")}\``).join(", ")} | ${text} |\n`;
}

out += `
## Left out, left unmarked

What the prompt does not decide, the learner may choose (ADR 0085): the subject rules say what a sentence may leave out
(core \`phraseVariants\`, language.yaml \`drop\` and \`unmarked\`), and the one merge makes each variant. A subject
pronoun may be left out where its verb or copula still marks one of its values (chg is pro-drop: S 4.3.3); a third
person's -lAr may be left out on the verb or the copula (S 5.2.1, 6.3.1); a copula's person may be left out beside its
subject pronoun (S 4.3.3: män bay), never with the pronoun gone; and a pronoun of the same values and meaning may stand
for it (biz, bizlär). A numeral's noun may take the plural, its number stressed (Eckmann 1966 §94; \`opens\`, ADR 0189),
but not after bir, nor a counting word or a measure. A predicate with no copula marks nothing: its subject stays. Every row is REVIEW.

| phrase | the variants |
|---|---|
`;
const VARIANTS = [
  ["drop-verb", "*man,nom>2:nsubj *kat,past,pp1s", "a verb's ending says I"],
  ["lar-verb", "*ular,nom>2:nsubj *qil,past,p3,p3pl", "they: the pronoun, -lAr or both left out"],
  ["noun-lar", "*at,pl,nom>2:nsubj *qil,past,p3,p3pl", "a noun subject: -lAr left out, the noun stays"],
  ["copula-1s", "*man,nom>2:nsubj *ini,nom,cop.1s", "a copula: the pronoun or the copula left out, never both"],
  ["copula-3pl", "*ular,nom>2:nsubj *yakhshi,dur,cop.pl", "a third person's copula"],
  ["no-copula", "*man,nom>2:nsubj *ini,nom", "no copula: nothing marked, nothing left out"],
  ["biz", "*biz,nom>2:nsubj *kat,past,pp1p", "biz or bizlär"],
  ["numeral", "toqquz>2:nummod *at,nom>3:nsubj yoq", "a numeral's noun, singular or, its number stressed, plural (#505)"],
  ["numeral-verb", "uch>2:nummod *kishi,nom>3:nsubj *kal,past,p3", "the verb of the plural noun with -lAr or without"],
  ["numeral-case", "ikki>2:nummod *kitab,acc", "the plural before the case"],
  ["numeral-one", "bir>2:nummod *at,nom", "bir is singular: no plural"],
  ["numeral-clf", "yatti>2:nummod *para,nom", "a counting word: no plural"],
  ["numeral-age", "ikki>2:nummod *yash,loc", "years of age: no plural"],
] as const;
for (const [id, spec, why] of VARIANTS) {
  const words = parsePhrase(spec);
  const r = phraseVariants(lang.value, words, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ dropped: x.dropped, left: x.left, alike: x.alike, ...(x.opened !== undefined && { opened: x.opened }), words: x.words.map((w) => ({ n: w.n, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-variants/chg/${id}`, op: "phrase-variants", args: { lang: "chg", words, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${spec}: ${why}.` });
  const made = realisePhrase(lang.value, words, { spellings: false });
  const self = made.ok ? spelled(made.value) : "✗";
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => spelled(x.words)).join("<br>");
  out += `| ${self}: ${why} | ${text} |\n`;
}

writeFileSync(`${ROOT}/docs/rules/chg-phrases.md`, out);
writeFileSync(
  `${ROOT}/conformance/realise-chg-phrases.json`,
  `${JSON.stringify(
    {
      $comment:
        "Chaghatay subjects marking their person and number on their verb or predicate (merging across words, `marks`), subjects found by the merge in course sentences (`find-heads`), swapped (`phrase-swaps`), a noun put in another's place (`phrase-puts`), and left out or left unmarked (`phrase-variants`); docs/rules/chg-phrases.md, written with these by packages/core/scripts/chg-phrases.ts. Every form is REVIEW.",
      vectors,
    },
    null,
    1,
  )}\n`,
);
console.log(`${String(vectors.length)} vectors`);
