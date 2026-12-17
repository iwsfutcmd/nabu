/**
 * South Tyrolean phrases (merging across words: lexicons/bar's `phrase`, one merge, ADR 0158 carried to phrases): a
 * subject marks its person and number on its verb; an article and an adjective take their noun's gender, number and
 * case; a preposition governs its noun's case. Writes the tables a reviewer reads, docs/rules/bar-phrases.md, and the
 * vectors that pin them, conformance/realise-bar-phrases.json. Run from packages/core after changing the rules (and
 * after a reviewer has checked the change):
 *   node scripts/bar-phrases.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexicon, OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import { compileLanguage, compileSpeller, findHeads, phraseVariants, realisePhrase, spell, type PhraseRealisedWord, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(readFileSync(`${ROOT}/lexicons/bar/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/lexicons/bar/lexemes.yaml`, "utf8")) as Lexicon;
const profile = parse(readFileSync(`${ROOT}/profiles/bar-Latn.moser.yaml`, "utf8")) as OrthographyProfile;
const lang = compileLanguage(declared, lexicon);
const notation = declared.notation ?? { sets: {} };
const latn = compileSpeller(profile, notation);
if (!lang.ok || !latn.ok) throw new Error(JSON.stringify([lang, latn].flatMap((r) => (r.ok ? [] : r.error))));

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
const spelled = (words: readonly PhraseRealisedWord[]): string => `<bdi lang="bar-Latn-IT">${words.map((w) => spell(latn.value, w.realisation.form).spelling).join(" ")}</bdi>`;

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (id: string, spec: string): { text: string; words?: readonly PhraseRealisedWord[] } => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "bar", words };
  if (!r.ok) {
    vectors.push({ id: `realise/bar/phrase/${id}`, op: "realise-phrase", args, expected: { ok: false, error: r.error }, note: `${spec}: ${r.error.kind}.` });
    const e = r.error.kind === "word" ? r.error.error : r.error;
    const what = [e.kind, "feature" in e ? e.feature : undefined, "lexemes" in e ? `(${e.lexemes.map(short).join(", ")})` : undefined, "lexeme" in e ? short(e.lexeme) : undefined, "at" in e ? `(at ${String(e.at)})` : undefined, "missing" in e ? e.missing.join(" ") : undefined];
    return { text: `✗ ${what.filter((x) => x !== undefined).join(" ")}` };
  }
  const text = spelled(r.value);
  vectors.push({
    id: `realise/bar/phrase/${id}`,
    op: "realise-phrase",
    args,
    expected: { ok: true, value: r.value.map((w) => ({ n: w.n, added: w.added, removed: w.removed, realisation: { form: w.realisation.form } })) },
    note: `${spec}.`,
  });
  return { text, words: r.value };
};

/** A word's lexemes after the merge, those it was given and lost named. */
const how = (w: PhraseRealisedWord | undefined): string => {
  if (w === undefined) return "";
  const lexemes = w.lexemes.map((l) => (l.base === true ? `**${short(l.lexeme)}**` : short(l.lexeme))).join(" + ");
  return `${lexemes}${w.removed.length > 0 ? ` (in place of ${w.removed.map(short).join(", ")})` : ""}`;
};

const SUBJECTS = [
  ["*i,nom", "i", "I"],
  ["*du,nom", "du", "you (one, familiar)"],
  ["*er,nom", "er", "he"],
  ["*sie,nom", "sie", "she"],
  ["*mir,nom", "mir", "we"],
  ["*es,nom", "es", "you (several)"],
  ["*sie.pl,nom", "sie", "they"],
  ["*sie.formal,nom", "Sie", "you (polite)"],
  ["*tatte,sg,nom", "Tatte", "dad"],
  ["*kind,pl,nom", "Kinder", "the children"],
] as const;
const HEADS = [
  ["sein", "bin, bisch, isch: sein (to be)", "*sein,pres,1sg"],
  ["hobm", "hon, hosch, hot: hobm (to have)", "*hobm,pres,1sg"],
  ["redn", "red, redsch, redt: a regular verb", "*redn,pres,1sg"],
  ["past", "wor, worsch: sein's past", "*sein,past,1sg"],
] as const;

let out = `# bar phrases: agreement and government across words (generated)
Written by packages/core/scripts/bar-phrases.ts from lexicons/bar and profiles/bar-Latn.moser.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's \`head\` and \`rel\`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's \`on\` in language.yaml's
\`phrase\`. Every ruling here is REVIEW (drafted 2026-12-17, for a native reviewer).

- A subject (\`nsubj\`) is nominative (\`as\`) and has its person and number marked on its verb (\`marks\`): the verb takes
  them, by \`mergeFor\`, in place of the person ending it was given. A noun or a name heads a third person's phrase
  (\`realises: {Person: '3'}\`). It stands before or after its verb (V2, questions), so its side is not stated.
- In a copular sentence the subject depends on the copula (sein), whose ending says its person, where UD would hang
  it on the predicate: a departure, as fa's.
- An article (\`det\`) and an adjective before its noun (\`amod\`) take the noun's gender, number and case (\`agrees\`);
  in the plural, number and case alone (di Kinder: the plural shows no gender). The noun marks no case: the article
  does (Weiß 1998, pp. 44–48, for Bavarian as a whole). A predicative adjective (der Wein isch guat) takes none.
- A preposition (\`case\`) governs its noun's case: its own \`Case\` (UD's convention for a preposition), which its noun's
  phrase must have (\`agrees\`). in and af store both (Acc,Dat: where something is, where it goes); a word fits any of a
  value its base stores.
- Fused forms (afn, mitn, geat's) are one token: the article's n is a lexeme of the preposition's word, so it agrees
  with nothing across words.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: \`#/bar/bar-Latn/moser/phrases/w=*i,nom>2:nsubj *sein,pres,1sg\` (words apart by spaces, each
its lexemes apart by commas, the base marked *, then \`>head:rel\`).
`;
for (const [key, title, head] of HEADS) {
  out += `\n## ${title}\n\n| subject | | the phrase | the verb |\n|---|---|---|---|\n`;
  for (const [s, word, gloss] of SUBJECTS) {
    const r = phrase(`${key}/${word}${s.includes("formal") ? "-formal" : s.includes("sie.pl") ? "-pl" : ""}`, `${s}>2:nsubj ${head}`);
    out += `| ${word} | ${gloss} | ${r.text} | ${how(r.words?.[1])} |\n`;
  }
}

out += `\n## The noun phrase: the article takes the noun's values\n\nEach article is given bare: the merge finds its gender, number and case.\n\n| noun | case | the phrase | the article |\n|---|---|---|---|\n`;
const NOUNS = [
  ["tatte", "sg", "Tatte, dad (masculine)"],
  ["mamme", "sg", "Mamme, mum (feminine)"],
  ["kind", "sg", "Kind, child (neuter)"],
  ["tatte", "pl", "Tattn, dads"],
  ["keschtn", "pl", "Keschtn, chestnuts (feminine)"],
  ["kind", "pl", "Kinder, children"],
] as const;
for (const [noun, number, gloss] of NOUNS) {
  for (const c of ["nom", "acc", "dat"] as const) {
    const r = phrase(`np/der/${noun}/${number}/${c}`, `der>2:det *${noun},${number},${c}`);
    out += `| ${gloss} | ${c} | ${r.text} | ${how(r.words?.[0])} |\n`;
  }
}
for (const [noun, number, gloss] of NOUNS.filter(([, number]) => number === "sg")) {
  for (const c of ["nom", "acc", "dat"] as const) {
    const r = phrase(`np/a/${noun}/${number}/${c}`, `a>2:det *${noun},${number},${c}`);
    out += `| ${gloss}, a | ${c} | ${r.text} | ${how(r.words?.[0])} |\n`;
  }
}
out += `\n## The adjective before its noun\n\nGiven bare, as the article. The lexicon gives an adjective its ending after a, koan and mei, in the nominative and the
accusative singular (a guater Wein, a guate Suppe, a schians Madl: the course's own forms, REVIEW). It gives none yet after
der, in the dative or in the plural: the course writes no adjective there, and a sentence that did would stop on the
missing form (\`form\`, below), never be guessed.\n\n| noun | case | the phrase | the adjective |\n|---|---|---|---|\n`;
for (const [noun, number, gloss] of NOUNS.filter(([, number]) => number === "sg")) {
  for (const c of ["nom", "acc"] as const) {
    const r = phrase(`np/adj/${noun}/${c}`, `a>3:det schian>3:amod *${noun},${number},${c}`);
    out += `| ${gloss} | ${c} | ${r.text} | ${how(r.words?.[1])} |\n`;
  }
}

out += `\n## Prepositions govern the case\n\n| preposition | governs | the phrase |\n|---|---|---|\n`;
const GOVERNED = [
  ["mit", "dative", "dat", "mamme"],
  ["va", "dative", "dat", "tatte"],
  ["bei", "dative", "dat", "oma"],
  ["fir", "accusative", "acc", "tatte"],
  ["um", "accusative", "acc", "kind"],
  ["in", "dative (where)", "dat", "stodt"],
  ["in", "accusative (where to)", "acc", "stodt"],
  ["af", "dative (where)", "dat", "olm"],
  ["af", "accusative (where to)", "acc", "olm"],
] as const;
for (const [p, governs, c, noun] of GOVERNED) {
  const r = phrase(`case/${p}/${c}`, `${p}>3:case der>3:det *${noun},sg,${c}`);
  out += `| ${p} | ${governs} | ${r.text} |\n`;
}

out += `\n## What the rules refuse\n\n| | |\n|---|---|\n`;
const refused = [
  ["mit-acc", "mit>3:case der>3:det *tatte,sg,acc", "mit with an accusative: mit governs the dative."],
  ["fir-dat", "fir>3:case der>3:det *tatte,sg,dat", "fir with a dative: fir governs the accusative."],
  ["gender", "*der,fs,nom>2:det *tatte,sg,nom", "A feminine article before a masculine noun: the article takes its noun's gender."],
  ["number", "*der,ms,nom>2:det *tatte,pl,nom", "A singular article before a plural noun."],
  ["subject-case", "*i,acc>2:nsubj *sein,pres,1sg", "A subject in the accusative: a subject is nominative."],
  ["two-subjects", "*i,nom>3:nsubj *du,nom>3:nsubj *sein,pres,1sg", "Two subjects marking two persons on one verb: the person is marked twice."],
  ["adj-dat", "a>3:det schian>3:amod *mamme,sg,dat", "An adjective in the dative: the lexicon gives it no ending yet (REVIEW), so it stops."],
] as const;
for (const [key, spec, why] of refused) out += `| ${phrase(`refused/${key}`, spec).text} | ${why} |\n`;

out += `
## Heads found by the merge

A course's tokens may state no head: core \`findHeads\` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's \`on\` only where the two, merged, are what the sentence writes and the head marks a value
the word decides: its person and number, never one its part of speech brings of itself (a noun's third person). So a
subject is found; an article, an adjective or a preposition is not (agreement proves no head: der stands before any
masculine noun), and a sentence that needs one states it. A subject two verbs would take (Mir essn Brot und trinkn
Milch) is stated on its token in the source (\`n\`, \`head\`, \`rel\`), to the first verb. Each row is a course sentence's
tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
`;
const FOUND = [
  ["s.u02.2", "*i,nom *sein,pres,1sg va *bozn,sg,dat", "the verb's ending marks its subject"],
  ["s.u02.4", "*sein,pres,2sg *du,nom va *brixn,sg,dat", "a subject after its verb, in a question"],
  ["s.u04.4", "*mir,nom *essn,pres,1pl *brot,sg,acc und *trinkn,pres,1pl *milch,sg,acc", "a subject before two verbs: unsettled"],
] as const;
for (const [id, spec, why] of FOUND) {
  const words = parsePhrase(spec);
  const r = findHeads(lang.value, words, { spellings: false });
  vectors.push({ id: `find-heads/bar/${id}`, op: "find-heads", args: { lang: "bar", words, spellings: false }, expected: r.ok ? { ok: true, value: r.value } : { ok: false, error: r.error }, note: `${id}: ${why}.` });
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
## Left out

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out (core
\`phraseVariants\`, language.yaml \`drop\`), and the one merge makes each variant. Weiß (1998, pp. 116–133) states for
Bavarian as a whole that the second person's pronoun may be left out where the verb's ending says it (2sg -sd, 2pl -ds;
here -sch, -ts): optional, mostly heard for emphasis. In the first and third person the pronoun stands (Weiß: the clitic and
the full pronoun exclude each other in 3sg; 1pl -ma varies by region, so it is not taken). Tyrolean is not documented on
the point (Moser shows -sch only on verbs): the ruling follows Weiß, REVIEW. So \`drop: {where: {Person: '2'}, at: after}\`:
du and es only, and only after their verb (Wos trinksch? Bisch va Brixn?). A du before its verb (Du bisch miad) stays: left
out there it would be topic drop, which Weiß (pp. 58–60) keeps apart from pro-drop. The course keeps writing the pronoun;
\`nabu variants ../courses/bar --write\` adds the variants to the accept sets.

| phrase | the variants |
|---|---|
`;
const VARIANTS = [
  ["du-after", "*sein,pres,2sg *du,nom>1:nsubj va *brixn,sg,dat", "du after its verb: left out"],
  ["es-after", "*redn,pres,2pl *es,nom>1:nsubj", "es (you, several) after its verb: left out"],
  ["du-before", "*du,nom>2:nsubj *sein,pres,2sg miad", "du before its verb: stays (topic drop is not pro-drop)"],
  ["i-after", "*sein,pres,1sg *i,nom>1:nsubj miad", "i after its verb: stays"],
  ["er-after", "*sein,pres,3sg *er,nom>1:nsubj miad", "er after its verb: stays"],
] as const;
for (const [id, spec, why] of VARIANTS) {
  const words = parsePhrase(spec);
  const r = phraseVariants(lang.value, words, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ dropped: x.dropped, left: x.left, alike: x.alike, words: x.words.map((w) => ({ n: w.n, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-variants/bar/${id}`, op: "phrase-variants", args: { lang: "bar", words, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${spec}: ${why}.` });
  const made = realisePhrase(lang.value, words, { spellings: false });
  const self = made.ok ? spelled(made.value) : "✗";
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => spelled(x.words)).join("<br>");
  out += `| ${self}: ${why} | ${text} |\n`;
}

writeFileSync(`${ROOT}/docs/rules/bar-phrases.md`, out);
writeFileSync(
  `${ROOT}/conformance/realise-bar-phrases.json`,
  `${JSON.stringify(
    {
      $comment:
        "South Tyrolean subjects marking their person and number on their verb, articles and adjectives agreeing with their noun, prepositions governing its case (merging across words: `marks`, `agrees`, `as`), heads found by the merge (`find-heads`), and the second person's pronoun left out after its verb (`phrase-variants`, `drop` with `where` and `at`); docs/rules/bar-phrases.md, written with these by packages/core/scripts/bar-phrases.ts. Every form is REVIEW.",
      vectors,
    },
    null,
    1,
  )}\n`,
);
console.log(`${String(vectors.length)} vectors`);
