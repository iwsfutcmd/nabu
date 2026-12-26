/**
 * Cuban Spanish phrases (merging across words: packages/katantra/languages/es's `phrase`, one merge, ADR 0158 carried to phrases): a
 * subject marks its person and number on its verb, and a pronoun subject may be left out; a determiner and an adjective
 * take their noun's gender and number. Writes the tables a reviewer reads, docs/rules/es-phrases.md, and the vectors
 * that pin them, conformance/realise-es-phrases.json. Run from packages/core after changing the rules (and
 * after a reviewer has checked the change):
 *   node scripts/es-phrases.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexicon, OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import { compileLanguage, compileSpeller, findHeads, phraseVariants, putsAt, realisePhrase, spell, swapsAt, type PhraseRealisedWord, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(readFileSync(`${ROOT}/packages/katantra/languages/es/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/packages/katantra/languages/es/lexemes.yaml`, "utf8")) as Lexicon;
const profile = parse(readFileSync(`${ROOT}/profiles/es-Latn.standard.yaml`, "utf8")) as OrthographyProfile;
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
    // A lexeme's chosen values after @ (nosotros@Number=Plur), as a token states them.
    const lexemes = body.split(",").map((part) => {
      const [id = "", chosen] = part.split("@");
      const feats = chosen === undefined ? undefined : Object.fromEntries(chosen.split(";").map((kv) => kv.split("=") as [string, string]));
      return { lexeme: `lexeme:${id.replace(/^\*/u, "")}`, ...(id.startsWith("*") && { base: true }), ...(feats !== undefined && { feats }) };
    });
    const at = dep?.indexOf(":") ?? -1;
    return {
      n: k + 1,
      lexemes: lexemes.length === 1 && (lexemes[0] as { feats?: unknown }).feats === undefined ? [{ lexeme: (lexemes[0] as { lexeme: string }).lexeme }] : lexemes,
      ...(dep !== undefined && { head: Number(dep.slice(0, at)), rel: dep.slice(at + 1) }),
    };
  });

const vectors: unknown[] = [];
const short = (id: string): string => id.replace(/^lexeme:/u, "");
const spelled = (words: readonly PhraseRealisedWord[]): string => `<bdi lang="es-Latn-CU">${words.map((w) => spell(latn.value, w.realisation.form).spelling).join(" ")}</bdi>`;

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (id: string, spec: string): { text: string; words?: readonly PhraseRealisedWord[] } => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "es", words };
  if (!r.ok) {
    vectors.push({ id: `realise/es/phrase/${id}`, op: "realise-phrase", args, expected: { ok: false, error: r.error }, note: `${spec}: ${r.error.kind}.` });
    const e = r.error.kind === "word" ? r.error.error : r.error;
    const what = [e.kind, "feature" in e ? e.feature : undefined, "lexemes" in e ? `(${e.lexemes.map(short).join(", ")})` : undefined, "lexeme" in e ? short(e.lexeme) : undefined, "at" in e ? `(at ${String(e.at)})` : undefined, "missing" in e ? e.missing.join(" ") : undefined];
    return { text: `✗ ${what.filter((x) => x !== undefined).join(" ")}` };
  }
  const text = spelled(r.value);
  vectors.push({
    id: `realise/es/phrase/${id}`,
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
  ["yo", "yo", "I"],
  ["tú", "tú", "you (one, familiar)"],
  ["usted", "usted", "you (one, polite)"],
  ["él", "él", "he"],
  ["ella", "ella", "she"],
  ["nosotros", "nosotros", "we"],
  ["ustedes", "ustedes", "you (several)"],
  ["ellos", "ellos", "they"],
  ["*niño,masc,sg", "el niño", "the boy"],
  ["*niño,masc,pl", "los niños", "the children"],
  ["*marisol", "Marisol", "Marisol"],
] as const;
const HEADS = [
  ["hablar", "hablo, hablas, habla: a regular verb (hablar, to speak)", "*hablar,pres,1sg"],
  ["ser", "soy, eres, es: ser (to be)", "*ser,pres,1sg"],
  ["tener", "tengo, tienes, tiene: tener (to have)", "*tener,pres,1sg"],
  ["pret", "hablé, hablaste, habló: hablar's preterite", "*hablar,pret,1sg"],
] as const;

let out = `# es phrases: agreement across words (generated)
Written by packages/core/scripts/es-phrases.ts from packages/katantra/languages/es and profiles/es-Latn.standard.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's \`head\` and \`rel\`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's \`on\` in language.yaml's
\`phrase\`. Every ruling here is REVIEW (drafted 2026-12-18, #48, for a native reviewer).

- A subject (\`nsubj\`) has its person and number marked on its verb (\`marks\`): the verb takes them, in place of the
  person ending it was given. A noun or a name heads a third person's phrase (\`realises: {Person: '3'}\`); usted and
  ustedes are third person by their own values. A subject stands before or after its verb (¿Qué tú quieres?), so its
  side is not stated. In a copular sentence the subject depends on the copula (ser, estar), whose ending says its
  person, where UD would hang it on the predicate: a departure, as fa's and bar's.
- A pronoun subject may be left out (\`drop\`): the ending says who is meant. Never one with words of its own (yo mismo),
  and never a clitic (me, nos, se: \`expl:pv\`, \`obj\`) or a pronoun after comparative como (\`obl\`), which the source
  states on their tokens.
- A determiner (\`det\`, before its noun) and an adjective (\`amod\`, either side) take the noun's gender and number
  (\`agrees\`). A predicative adjective (la casa es blanca) takes the subject's: not stated here.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: \`#/es/es-Latn/standard/phrases/w=yo>2:nsubj *hablar,pres,1sg\` (words apart by spaces, each
its lexemes apart by commas, the base marked *, then \`>head:rel\`).
`;
for (const [key, title, head] of HEADS) {
  out += `\n## ${title}\n\n| subject | | the phrase | the verb |\n|---|---|---|---|\n`;
  for (const [s, word, gloss] of SUBJECTS) {
    const words = s.startsWith("*niño") ? `el>2:det ${s}>3:nsubj ${head}` : `${s}>2:nsubj ${head}`;
    const r = phrase(`${key}/${word.replace(/ /gu, "-")}`, words);
    out += `| ${word} | ${gloss} | ${r.text} | ${how(r.words?.[r.words.length - 1])} |\n`;
  }
}

out += `\n## The noun phrase: the determiner and the adjective take the noun's values\n\nEach is given bare: the merge finds its gender and number.\n\n| noun | the phrase | the determiner | the adjective |\n|---|---|---|---|\n`;
const NOUNS = [
  ["libro", "sg", "libro, book (masculine)"],
  ["casa", "sg", "casa, house (feminine)"],
  ["libro", "pl", "libros, books"],
  ["casa", "pl", "casas, houses"],
] as const;
for (const [noun, number, gloss] of NOUNS) {
  for (const det of ["el", "un", "este", "mi"] as const) {
    const r = phrase(`np/${det}/${noun}/${number}`, `${det}>2:det *${noun},${number} nuevo>2:amod`);
    out += `| ${gloss}, ${det} | ${r.text} | ${how(r.words?.[0])} | ${how(r.words?.[2])} |\n`;
  }
}

out += `\n## Said of the subject\n\nA noun or an adjective said of the subject after ser or estar is stated on its token (\`xcomp\` of the copula) and takes\nthe number the copula marks (\`agrees: [Number]\`), unless it is a group noun (semantic class \`group\`, \`notSemantic\` on the agreeing host;\nthe owner on #453): REVIEW.\n\n| | |\n|---|---|\n`;
const PREDICATES = [
  ["nosotros-cubanos", "nosotros>2:nsubj *ser,pres,1pl *cubano,masc,pl>2:xcomp", "an adjective in its subject's number"],
  ["nosotros-hermanos", "nosotros>2:nsubj *ser,pres,1pl *hermano,masc,pl>2:xcomp", "a noun in its subject's number"],
  ["nosotros-familia", "nosotros>2:nsubj *ser,pres,1pl *familia,sg>2:xcomp", "a group noun keeps its own number"],
  ["refused/nosotros-cubano", "nosotros>2:nsubj *ser,pres,1pl *cubano,masc,sg>2:xcomp", "refused: a singular adjective said of a plural subject"],
] as const;
for (const [key, spec, why] of PREDICATES) out += `| ${why} | ${phrase(`predicate/${key}`, spec).text} |\n`;

out += `\n## Prepositions\n\nA preposition (\`case\`) stands before its noun, name, pronoun or numeral and any determiner of it. It gives and takes\nnothing: a noun shows no case (#560). A line with one is a phrase as any other: its subject may be left out or swapped,\nand another noun may stand in the preposition's place for it. The source states every one. REVIEW.\n\n| | the phrase |\n|---|---|\n`;
const PREPOSITIONS = [
  ["en-la-casa", "en>3:case *el,fem,sg>3:det *casa,sg", "before a noun and its article"],
  ["de-cuba", "de>2:case cuba", "before a name"],
  ["con-él", "con>2:case él", "before a pronoun"],
  ["al-parque", "al>2:case *parque,sg", "al, a word of its own, holds the article"],
  ["refused/al-feminine", "al>2:case *casa,sg", "refused: al before a feminine noun (`fits`)"],
  ["refused/after", "*casa,sg en>1:case", "refused: after its noun"],
] as const;
for (const [key, spec, why] of PREPOSITIONS) out += `| ${why} | ${phrase(`preposition/${key}`, spec).text} |\n`;

out += `\n## What the rules refuse\n\n| | |\n|---|---|\n`;
const refused = [
  ["gender", "*el,fem,sg>2:det *libro,sg", "A feminine article before a masculine noun: the article takes its noun's gender."],
  ["number", "*el,masc,sg>2:det *libro,pl", "A singular article before a plural noun."],
  ["adj-gender", "*casa,sg *blanco,masc,sg>1:amod", "A masculine adjective after a feminine noun."],
  ["two-subjects", "yo>3:nsubj tú>3:nsubj *hablar,pres,1sg", "Two subjects marking two persons on one verb: the person is marked twice."],
] as const;
for (const [key, spec, why] of refused) out += `| ${phrase(`refused/${key}`, spec).text} | ${why} |\n`;

out += `
## Heads found by the merge

A course's tokens may state no head: core \`findHeads\` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's \`on\` only where the two, merged, are what the sentence writes and the head marks a value
the word decides: its person and number, never one its part of speech brings of itself (a noun's third person). So a
pronoun subject is found; a determiner or an adjective is not (agreement proves no head), and a sentence that needs one
states it. A word two verbs would take is the subject of its own clause's (language.yaml \`clause\`: what pero or a
subordinator ends), and the search tells the other (\`across\`, #472): a subject two verbs share is never swapped. An
object marks nothing on its verb, so it is stated where it would pass for a subject (*tenía un patio grande*). Each row is
a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
`;
const FOUND = [
  ["s.cf01.8", "él *ser,pres,3sg *cubano,masc,sg", "a pronoun before its verb"],
  ["s.u18.13", "*ir,pres,3sg con>3:case él", "a pronoun with a preposition is no subject (#560)"],
  ["s.u19.29", "yo *ir,cond,sg.verb *trabajar,pres,1sg", "a subject of two verbs, one of which does not say its person: neither (#560)"],
  ["s.cf05.10", "Qué tú *saber,pres,2sg", "a pronoun after its verb, in a Cuban question"],
  ["s.u10.49", "yo *querer,pres,1sg *ir,inf pero no *poder,pres,1sg", "a subject two verbs could take: its own clause's (#472)"],
  ["s.cf08.33", "él *saber,pres,3sg que ella *estar,pres,3sg aquí", "que begins a clause with a subject of its own (#472)"],
] as const;
for (const [id, spec, why] of FOUND) {
  const words = parsePhrase(spec.replace("Qué ", "qué "));
  const r = findHeads(lang.value, words, { spellings: false });
  vectors.push({ id: `find-heads/es/${id}`, op: "find-heads", args: { lang: "es", words, spellings: false }, expected: r.ok ? { ok: true, value: r.value } : { ok: false, error: r.error }, note: `${id}: ${why}.` });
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
\`phraseVariants\`, language.yaml \`drop\`), and the one merge makes each variant. Spanish is a null-subject language: a
pronoun subject may be left out wherever its verb's ending says the person (hablo, hablamos), and the course's Cuban
forms keep it more than most (¿Qué tú quieres?). A noun subject stays. A pronoun with words of its own (yo mismo) stays,
in every language (core). The course keeps writing the pronoun where it writes it; \`nabu variants ../courses/es --write\`
adds the variants to the accept sets.

| phrase | the variants |
|---|---|
`;
const VARIANTS = [
  ["yo-before", "yo>2:nsubj *hablar,pres,1sg", "yo before its verb: left out"],
  ["tú-after", "qué *querer,pres,2sg tú>2:nsubj", "tú after its verb: left out"],
  ["ella", "ella>2:nsubj *ser,pres,3sg", "ella: left out"],
  ["noun", "el>2:det *niño,masc,sg>3:nsubj *hablar,pres,3sg", "a noun subject: stays"],
  ["yo-en-la-casa", "yo>2:nsubj *vivir,pres,1sg en>5:case *el,fem,sg>5:det *casa,sg", "a line with a preposition: yo left out (#560)"],
  ["yo-cond", "yo>2:nsubj *ir,cond,sg.verb", "yo beside a verb that does not say its person: stays (#560)"],
  ["y-ella", "y>2:cc ella>3:nsubj *vivir,pres,3sg", "y ella, set against an earlier subject: stays (#560)"],
  ["yo-mismo", "yo>3:nsubj *mismo,masc,sg>1:det *hacer,pret,1sg", "yo with mismo of its own: stays"],
  ["s.cf08.33", "él>2:nsubj *saber,pres,3sg que ella>5:nsubj *estar,pres,3sg aquí", "ella stays: él would be taken for the one who is here (#472); él may go"],
  ["s.u10.49/yo", "yo>2:nsubj *querer,pres,1sg *ir,inf pero yo>6:nsubj *poder,pres,1sg", "the same person twice: either yo may go (#472)"],
] as const;
for (const [id, spec, why] of VARIANTS) {
  const words = parsePhrase(spec);
  const r = phraseVariants(lang.value, words, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ dropped: x.dropped, left: x.left, alike: x.alike, words: x.words.map((w) => ({ n: w.n, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-variants/es/${id}`, op: "phrase-variants", args: { lang: "es", words, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${spec}: ${why}.` });
  const made = realisePhrase(lang.value, words, { spellings: false });
  const self = made.ok ? spelled(made.value) : "✗";
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => spelled(x.words)).join("<br>");
  out += `| ${self}: ${why} | ${text} |\n`;
}

out += `
## Swapped

Sentences composed by the rules (ADR 0171, core \`swapsAt\`): a subject put in another's place, its verb made again by
the one merge. Only a pronoun differing in what the verb marks (person, number) stands in; never a clitic (me, te, nos,
se: a lexeme that merges onto a verb, \`on\`), though nos stores the values nosotros does. What agrees with what changed
is made again (#318): a noun or an adjective said of the subject (\`xcomp\` of ser or estar, stated on its token) takes
its new number, and its article or possessive with it, but a group noun (class \`group\`: familia, gente, pueblo, club)
keeps its own (the owner on #453, 2026-12-20). Its gender stays as written: es's pronouns store none (#465).
A value a token chose is kept only where the new lexeme \`chooses\` it too (#478): *nosotros* with Number=Plur gives *yo soy*.

| phrase | swapped |
|---|---|
`;
const SWAPS = [
  ["yo", "yo>2:nsubj *volver,pret,1sg", "yo before its verb"],
  ["nosotros", "nosotros>2:nsubj *hablar,pres,1pl", "nosotros: never nos"],
  ["yo-en-la-casa", "yo>2:nsubj *vivir,pres,1sg en>5:case *el,fem,sg>5:det *casa,sg", "a line with a preposition (#560)"],
  ["yo-cond", "yo>2:nsubj *ir,cond,sg.verb", "the conditional: a verb that says one person, not which (#560)"],
  ["yo-cubano", "yo>2:nsubj *ser,pres,1sg *cubano,masc,sg>2:xcomp", "an adjective said of the subject takes its number"],
  ["yo-hermano", "yo>2:nsubj *ser,pres,1sg *mi,masc,sg>4:det *hermano,masc,sg>2:xcomp", "a noun said of the subject, and its possessive"],
  ["yo-ultimo", "yo>2:nsubj *ser,pres,1sg *el,masc,sg>4:det *último,masc,sg>2:xcomp", "el último: the article on an adjective"],
  ["yo-familia", "yo>2:nsubj *ser,pres,1sg *mi,fem,sg>4:det *familia,sg>2:xcomp", "a group noun keeps its own number"],
  ["nosotros-number", "nosotros@Number=Plur>2:nsubj *ser,pres,1pl *hermano,masc,pl>2:xcomp", "a value the token chose of what its lexeme has is not the new one's (#478)"],
  ["nosotros-impf", "nosotros>2:nsubj *comer,impf,1pl", "the imperfect: yo, él and usted take sg.verb (comía)"],
] as const;
for (const [id, spec, why] of SWAPS) {
  const words = parsePhrase(spec);
  const r = swapsAt(lang.value, words, 1, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ lexeme: x.lexeme, words: x.words.map((w) => ({ n: w.n, added: w.added, removed: w.removed, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-swaps/es/${id}`, op: "phrase-swaps", args: { lang: "es", words, n: 1, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${spec}: ${why}.` });
  const made = realisePhrase(lang.value, words, { spellings: false });
  const self = made.ok ? spelled(made.value) : "✗";
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => spelled(x.words)).join("<br>");
  out += `| ${self}: ${why} | ${text} |\n`;
}

out += `
## Another noun in a noun's place

A composed sentence may put another noun in a noun's place (core \`putsAt\`, ADR 0171 amendment). Most singular nouns need a
determiner, so what stands in the place of a noun without one is held to its class (\`bare\`, #588; the owner, 2026-12-23;
REVIEW). A noun that refers by itself, as a person's name does (class \`name\`: abuela, abuelo, mami, papi), takes another
such noun or a person's name, and a name takes either; a substance (\`mass\`) takes another substance; a language or a
day another. A bare noun of no class (de niño, tener hambre, hermano as an address) takes none, nor does a place's name,
nor a noun or name right beside a name, which may be one with it (abuela Cachita, tía Marisol, don Pepe). A noun with a
determiner (but mucho, which says only how much), or after al or del, takes any noun of its gender. A name is singular with no lexeme, so one put in for
abuela loses its singular, and abuela put in for a name gains it.

| phrase | offered | the puts |
|---|---|---|
`;
const PUTS = [
  ["abuela-subject", "*abuela,sg *tener,fut,3sg *regalo,pl", 1, ["mata", "mami", "marisol", "hermano", "habana"], "bare, as a name: another such noun or a person's name, never mata or Havana"],
  ["abuela-object", "*visitar,pres,3sg a>3:case *abuela,sg", 3, ["cerveza", "marisol"], "after a preposition, the same"],
  ["mi-abuela", "*mi,fem,sg>2:det *abuela,sg *cocinar,pres,3sg", 2, ["mata", "marisol"], "with a determiner: any noun, no name"],
  ["la-abuela-unstated", "*el,fem,sg *abuela,sg *cocinar,pres,3sg", 2, ["mata", "marisol"], "a determiner that states no head counts"],
  ["del-abuelo", "de>3:case *el,fem,sg>3:det *casa,sg del>5:case *abuelo,sg", 5, ["carro", "libro", "daniel"], "del holds the article"],
  ["name", "daniel *hablar,pres,3sg *inglés,sg", 1, ["yasiel", "abuelo", "libro", "miami"], "a name: another, or a noun standing as one"],
  ["place", "*vivir,pres,3sg en>3:case miami", 3, ["daniel", "hialeah", "abuelo"], "a place's name is of no class: not swapped"],
  ["title", "*abuelo,sg pepe *tener,pret,3sg *suerte,sg", 1, ["papi", "daniel"], "beside a name: not swapped"],
  ["titled", "*tío,fem,sg marisol *venir,pres,3sg", 2, ["lili", "abuela"], "a name after a title: not swapped"],
  ["mass", "tú *tomar,pres,2sg *café,sg con>5:case *leche,sg", 3, ["sillón", "arroz", "papi"], "a substance: another substance"],
  ["mucho", "*mucho,masc,sg>2:det *café,sg", 2, ["sillón", "arroz"], "mucho says how much, not which: still a substance"],
  ["mass-plural", "*comprar,pret,3sg *regalo,pl", 2, ["libro"], "a bare plural: any noun"],
  ["set", "*tener,pres,3sg *hambre,sg", 2, ["agua", "casa"], "of no class: not swapped"],
  ["language", "*hablar,pres,1sg *español,sg", 2, ["libro", "inglés"], "a language: another"],
] as const;
for (const [id, spec, n, offered, why] of PUTS) {
  const words = parsePhrase(spec);
  const lexemes = offered.map((o) => `lexeme:${o}`);
  const r = putsAt(lang.value, words, n, lexemes, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ lexeme: x.lexeme, words: x.words.map((w) => ({ n: w.n, lexemes: w.lexemes, added: w.added, removed: w.removed, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-puts/es/${id}`, op: "phrase-puts", args: { lang: "es", words, n, lexemes, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${spec}: ${why}.` });
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => spelled(x.words)).join("<br>");
  const made = realisePhrase(lang.value, words);
  out += `| ${made.ok ? spelled(made.value) : "✗"}, word ${String(n)}: ${why} | ${offered.map((o) => `\`${o}\``).join(", ")} | ${text} |\n`;
}

writeFileSync(`${ROOT}/docs/rules/es-phrases.md`, out);
writeFileSync(
  `${ROOT}/conformance/realise-es-phrases.json`,
  `${JSON.stringify(
    {
      $comment:
        "Cuban Spanish subjects marking their person and number on their verb, determiners and adjectives agreeing with their noun (merging across words: `marks`, `agrees`), a noun or adjective said of the subject taking its number unless it is a group noun (`notSemantic`), heads found by the merge (`find-heads`), and a pronoun subject left out, never one with words of its own (`phrase-variants`, `drop`), and a subject swapped, never for a clitic, remaking what is said of it (`phrase-swaps`), and another noun in a noun's place, one that nothing determines only within its class (`phrase-puts`, `bare`); docs/rules/es-phrases.md, written with these by packages/core/scripts/es-phrases.ts. Every form is REVIEW.",
      vectors,
    },
    null,
    1,
  )}\n`,
);
console.log(`${String(vectors.length)} vectors`);
