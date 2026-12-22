/**
 * Attic Greek phrases (merging across words: lexicons/grc's `phrase`, one merge, ADR 0158 carried to phrases): a
 * subject marks its person and number on its verb (a neuter plural may leave its number unmarked); the article, a
 * possessive and an adjective take their noun's gender, number and case; a preposition governs its noun's case; an
 * owner is genitive. Writes the tables a reviewer reads, docs/rules/grc-phrases.md, and the vectors that pin them,
 * conformance/realise-grc-phrases.json. Run from packages/core after changing the rules (and after a reviewer has
 * checked the change):
 *   node scripts/grc-phrases.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type {
  LanguageDeclaration,
  Lexicon,
  OrthographyProfile,
} from "@nabu/schema";
import { parse } from "yaml";
import {
  compileLanguage,
  compileSpeller,
  findHeads,
  phraseVariants,
  realisePhrase,
  spell,
  type PhraseRealisedWord,
  type PhraseWord,
} from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(
  readFileSync(`${ROOT}/lexicons/grc/language.yaml`, "utf8"),
) as LanguageDeclaration;
const lexicon = parse(
  readFileSync(`${ROOT}/lexicons/grc/lexemes.yaml`, "utf8"),
) as Lexicon;
const profile = parse(
  readFileSync(`${ROOT}/profiles/grc-Grek.polytonic.yaml`, "utf8"),
) as OrthographyProfile;
const lang = compileLanguage(declared, lexicon);
const notation = declared.notation ?? { sets: {} };
const grek = compileSpeller(profile, notation);
if (!lang.ok || !grek.ok)
  throw new Error(
    JSON.stringify([lang, grek].flatMap((r) => (r.ok ? [] : r.error))),
  );

/**
 * A phrase in shorthand, as the phrase explorer's address writes it: words apart by spaces, each its lexemes apart by
 * commas (the base marked by a leading * where there are several), then `>head:rel` where it depends on another.
 */
const parsePhrase = (spec: string): PhraseWord[] =>
  spec.split(" ").map((word, k) => {
    const [body = "", dep] = word.split(">");
    const lexemes = body
      .split(",")
      .map((id) =>
        id.startsWith("*")
          ? { lexeme: `lexeme:${id.slice(1)}`, base: true }
          : { lexeme: `lexeme:${id}` },
      );
    const at = dep?.indexOf(":") ?? -1;
    return {
      n: k + 1,
      lexemes:
        lexemes.length === 1
          ? [{ lexeme: (lexemes[0] as { lexeme: string }).lexeme }]
          : lexemes,
      ...(dep !== undefined && {
        head: Number(dep.slice(0, at)),
        rel: dep.slice(at + 1),
      }),
    };
  });

const vectors: unknown[] = [];
const short = (id: string): string => id.replace(/^lexeme:/u, "");
const spelled = (words: readonly PhraseRealisedWord[]): string =>
  `<bdi lang="grc">${words.map((w) => spell(grek.value, w.realisation.form).spelling).join(" ")}</bdi>`;

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (
  id: string,
  spec: string,
): { text: string; words?: readonly PhraseRealisedWord[] } => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "grc", words };
  if (!r.ok) {
    vectors.push({
      id: `realise/grc/phrase/${id}`,
      op: "realise-phrase",
      args,
      expected: { ok: false, error: r.error },
      note: `${spec}: ${r.error.kind}.`,
    });
    const e = r.error.kind === "word" ? r.error.error : r.error;
    const what = [
      e.kind,
      "feature" in e ? e.feature : undefined,
      "lexemes" in e ? `(${e.lexemes.map(short).join(", ")})` : undefined,
      "lexeme" in e ? short(e.lexeme) : undefined,
      "at" in e ? `(at ${String(e.at)})` : undefined,
      "missing" in e ? e.missing.join(" ") : undefined,
    ];
    return { text: `✗ ${what.filter((x) => x !== undefined).join(" ")}` };
  }
  const text = spelled(r.value);
  vectors.push({
    id: `realise/grc/phrase/${id}`,
    op: "realise-phrase",
    args,
    expected: {
      ok: true,
      value: r.value.map((w) => ({
        n: w.n,
        added: w.added,
        removed: w.removed,
        realisation: { form: w.realisation.form },
      })),
    },
    note: `${spec}.`,
  });
  return { text, words: r.value };
};

/** A word's lexemes after the merge, those it was given and lost named. */
const how = (w: PhraseRealisedWord | undefined): string => {
  if (w === undefined) return "";
  const lexemes = w.lexemes
    .map((l) => (l.base === true ? `**${short(l.lexeme)}**` : short(l.lexeme)))
    .join(" + ");
  return `${lexemes}${w.removed.length > 0 ? ` (in place of ${w.removed.map(short).join(", ")})` : ""}`;
};

const SUBJECTS = [
  ["*ego,nom", "ἐγώ", "I"],
  ["*sy,nom", "σύ", "you (one)"],
  ["*autos,masc,nom.sg", "αὐτός", "he (himself)"],
  ["*houtos,masc,nom.sg", "οὗτος", "this man, he"],
  ["*hemeis,nom", "ἡμεῖς", "we"],
  ["*hymeis,nom", "ὑμεῖς", "you (several)"],
  ["*houtos,masc,nom.pl", "οὗτοι", "these men, they"],
  ["*pater,nom.sg", "πατήρ", "father"],
  ["*pais,masc,nom.pl", "παῖδες", "children"],
  ["*paidion,dir.sg", "παιδίον", "baby (neuter)"],
] as const;
const HEADS = [
  ["eimi", "εἰμί, εἶ, ἐστί: εἰμί (to be)", "*eimi,pres,1sg"],
  ["lego", "λέγω, λέγεις, λέγει: a regular verb", "*lego,pres,1sg"],
  ["horao", "ὁρῶ, ὁρᾷς, ὁρᾷ: a contract verb", "*horao,pres,1sg"],
  ["impf", "ἔλεγον, ἔλεγες, ἔλεγε: the imperfect", "*lego,impf,1sg"],
] as const;

let out = `# grc phrases: agreement and government across words (generated)
Written by packages/core/scripts/grc-phrases.ts from lexicons/grc and profiles/grc-Grek.polytonic.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's \`head\` and \`rel\`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's \`on\` in language.yaml's
\`phrase\`. Every ruling here is REVIEW (drafted 2026-12-18, #59, from the Cambridge Grammar of Classical Greek, CGCG).

- A subject (\`nsubj\`) is nominative (\`as\`) and has its person and number marked on its verb (\`marks\`): the verb takes
  them, by \`mergeFor\`, in place of the ending it was given (CGCG 27.1). A noun or a name heads a third person's phrase
  (\`realises: {Person: '3'}\`); the personal pronouns store their person, the others the third. Word order is free, so
  no side is stated.
- A neuter plural subject takes a singular verb (τὰ ζῷα τρέχει, CGCG 27.2): the merge marks the plural, and the accept
  set takes the singular too (\`unmarked: leave Number\` where Gender=Neut, Number=Plur, while the subject stands).
- A first or second person's pronoun may be left out, since the ending says it (\`drop\`, where Person is 1 or 2: CGCG
  29.1); a third person's (αὐτός, οὗτος) says more than the ending, and stays.
- In a copular sentence the subject depends on the copula (εἰμί), whose ending says its person, where UD would hang it
  on the predicate: a departure, as fa's and bar's. The course hangs a predicate adjective on its subject (\`amod\`).
- The article (\`det\`), a possessive (ἐμός) and an adjective (\`amod\`) take their noun's gender, number and case
  (\`agrees\`, CGCG 26.1, 28.1); so does a demonstrative beside a noun (οὗτος ὁ ἀνήρ).
- A preposition (\`case\`) governs its noun's case: its own \`Case\` (UD's convention), which its noun's phrase must have
  (\`agrees\`). ἐπί and παρά store two (Acc,Gen: by meaning, CGCG 31.8); a word fits any of them. A preposition is
  of class \`preposition\`, which keeps the nominal stems' rules off it.
- An owner beside a noun (\`nmod:poss\`) is genitive (ἡ Κύρου μήτηρ: CGCG 30.28).
- A neuter's one form as subject and object (dir.sg, Acc,Nom,Voc) fits a subject's nominative: a value a lexeme brings
  may be several, as one a base stores (core's \`fitsGiven\`).

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: \`#/grc/grc-Grek/polytonic/phrases/w=*ego,nom>2:nsubj *lego,pres,1sg\` (words apart by spaces,
each its lexemes apart by commas, the base marked *, then \`>head:rel\`). Words are spelled alone, each with its own accent:
a grave before the next word is the course's, not the rules' (#226).
`;
for (const [key, title, head] of HEADS) {
  out += `\n## ${title}\n\n| subject | | the phrase | the verb |\n|---|---|---|---|\n`;
  for (const [s, word, gloss] of SUBJECTS) {
    const r = phrase(
      `${key}/${s
        .split(",")
        .map((x) => x.replace("*", ""))
        .join("-")}`,
      `${s}>2:nsubj ${head}`,
    );
    out += `| ${word} | ${gloss} | ${r.text} | ${how(r.words?.[1])} |\n`;
  }
}

out += `\n## The noun phrase: the article takes the noun's values\n\nEach article is given bare: the merge finds its gender, number and case.\n\n| noun | case | the phrase | the article |\n|---|---|---|---|\n`;
const NOUNS = [
  [
    "pater",
    "πατήρ, father (masculine)",
    ["nom.sg", "gen.sg", "dat.sg", "acc.sg", "nom.pl"],
  ],
  ["meter", "μήτηρ, mother (feminine)", ["nom.sg", "gen.sg", "acc.sg"]],
  ["hodos", "ὁδός, road (feminine in -ος)", ["nom.sg", "acc.sg"]],
  [
    "teknon",
    "τέκνον, child (neuter)",
    ["dir.sg", "gen.sg", "dat.sg", "dir.pl"],
  ],
  ["thalatta", "θάλαττα, sea (feminine)", ["nom.sg", "gen.sg", "acc.sg"]],
] as const;
for (const [noun, gloss, cells] of NOUNS) {
  for (const c of cells) {
    const r = phrase(`np/ho/${noun}/${c}`, `ho>2:det *${noun},${c}`);
    out += `| ${gloss} | ${c} | ${r.text} | ${how(r.words?.[0])} |\n`;
  }
}

out += `\n## The adjective and the possessive\n\nGiven bare, as the article.\n\n| phrase | the words |\n|---|---|\n`;
const ADJ = [
  ["sophos-aner", "ho>3:det sophos>3:amod *aner,nom.sg", "the wise man"],
  [
    "sophos-gyne",
    "ho>3:det sophos>3:amod *gyne,acc.sg",
    "the wise woman (object)",
  ],
  ["emos-pater", "ho>3:det emos>3:det *pater,nom.sg", "my father"],
  ["emos-meter", "ho>3:det emos>3:det *meter,gen.sg", "of my mother"],
  ["houtos-aner", "houtos>3:det ho>3:det *aner,nom.sg", "this man"],
] as const;
for (const [id, spec, gloss] of ADJ) {
  const r = phrase(`np/${id}`, spec);
  out += `| ${gloss} | ${r.text} |\n`;
}

out += `\n## Prepositions govern the case\n\n| preposition | governs | the phrase |\n|---|---|---|\n`;
const GOVERNED = [
  ["eis", "accusative", "acc.sg", "oikia"],
  ["pros", "accusative", "acc.sg", "thalatta"],
  ["ek", "genitive", "gen.sg", "oikia"],
  ["meta", "genitive", "gen.sg", "meter"],
  ["en", "dative", "dat.sg", "oikia"],
  ["epi", "accusative (onto)", "acc.sg", "hodos"],
  ["epi", "genitive (on)", "gen.sg", "hodos"],
  ["para", "genitive (from)", "gen.sg", "pater"],
  ["para", "accusative (to)", "acc.sg", "pater"],
] as const;
for (const [p, governs, c, noun] of GOVERNED) {
  const r = phrase(`case/${p}/${c}`, `${p}>3:case ho>3:det *${noun},${c}`);
  out += `| ${p} | ${governs} | ${r.text} |\n`;
}

out += `\n## The owner\n\n| phrase | the words |\n|---|---|\n`;
for (const [id, spec, gloss] of [
  [
    "kyros-meter",
    "ho>3:det *kyros,gen.sg>3:nmod:poss *meter,nom.sg",
    "Cyrus's mother",
  ],
  [
    "pais-pater",
    "ho>4:det ho>3:det *pais,masc,gen.sg>4:nmod:poss *pater,nom.sg",
    "the child's father",
  ],
] as const) {
  const r = phrase(`poss/${id}`, spec);
  out += `| ${gloss} | ${r.text} |\n`;
}

out += `\n## What the rules refuse\n\n| | |\n|---|---|\n`;
const refused = [
  [
    "en-acc",
    "en>3:case ho>3:det *oikia,acc.sg",
    "ἐν with an accusative: ἐν governs the dative.",
  ],
  [
    "eis-gen",
    "eis>3:case ho>3:det *oikia,gen.sg",
    "εἰς with a genitive: εἰς governs the accusative.",
  ],
  [
    "gender",
    "*ho,fem,nom.sg>2:det *pater,nom.sg",
    "A feminine article before a masculine noun: the article takes its noun's gender.",
  ],
  [
    "number",
    "*ho,masc,nom.sg>2:det *pater,nom.pl",
    "A singular article before a plural noun.",
  ],
  [
    "case",
    "*ho,masc,acc.sg>2:det *pater,nom.sg",
    "An accusative article before a nominative noun.",
  ],
  [
    "subject-case",
    "*pater,acc.sg>2:nsubj *lego,pres,3sg",
    "A subject in the accusative: a subject is nominative.",
  ],
  [
    "owner-case",
    "*kyros,acc.sg>2:nmod:poss *meter,nom.sg",
    "An owner in the accusative: an owner is genitive.",
  ],
  [
    "two-subjects",
    "*ego,nom>3:nsubj *sy,nom>3:nsubj *lego,pres,1sg",
    "Two subjects marking two persons on one verb.",
  ],
] as const;
for (const [key, spec, why] of refused)
  out += `| ${phrase(`refused/${key}`, spec).text} | ${why} |\n`;

out += `
## Heads found by the merge

A course's tokens may state no head: core \`findHeads\` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's \`on\` only where the two, merged, are what the sentence writes and the head marks a value
the word decides: its person and number. So a pronoun subject is found; an article, an adjective or a preposition is not
(agreement proves no head), and a sentence that needs one states it. A noun's case and number come in one lexeme
(nom.sg); a value no host marks onto a noun is its own, so a noun subject is found like a pronoun (#249). Of two
nominatives beside one verb neither is proven, and both stay unsettled, unless the verb marks more of one (a pronoun's
person beside a noun's number) or one's case is its alone (a neuter's dir.sg is Acc,Nom,Voc). Beside εἰμί the noun with
the article is described, the subject, and the other said of it (ὁ Ἀσκληπιὸς θεός ἐστιν), else a name beside a common
noun (Ξανθίππη μήτηρ ἐστίν), by the role each slot of εἰμί's frame plays (language.yaml \`roles\`, ADR 0190); where that is
wrong (Ξανθίππη ἡ Σωκράτους γυνή ἐστιν, a name and an article) the source states both. A subject two verbs would take (ἐγὼ δέ, ὥσπερ οὖν οὐκ οἶδα, οὐδὲ
οἴομαι) is stated on its token in the source (\`n\`, \`head\`, \`rel\`), to the main clause's verb. Each row is a course
sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
`;
const FOUND = [
  [
    "s.01.16",
    "tis,masc,nom.sg *eimi,pres,2sg *sy,nom",
    "the verb's ending marks its subject",
  ],
  ["s.01.22", "*ego,nom *eimi,pres,1sg", "a pronoun subject before its verb"],
  [
    "s.10.27",
    "*ego,nom de hosper oun ou *oida,perf,1sg oude *oiomai,pres,1sg",
    "a subject two verbs would take: unsettled",
  ],
  [
    "s.02.20",
    "ho,masc,nom.sg *pater,nom.sg *hyios,acc.sg *echo,pres,3sg",
    "a noun subject, its case and number in one lexeme",
  ],
  [
    "s.08.28",
    "ho,masc,nom.sg *asklepios,nom.sg *theos,nom.sg *eimi,pres,3sg",
    "two nominatives beside εἰμί: the one with the article is described",
  ],
  [
    "s.02.11",
    "*xanthippe,nom.sg *meter,nom.sg *eimi,pres,3sg",
    "two nominatives with no article: the name is described",
  ],
  [
    "s.01.44",
    "*hemera,nom.sg *eimi,pres,3sg e *nyx,nom.sg",
    "two joined by a conjunction: unsettled",
  ],
  [
    "s.10.285",
    "ho,neut,dir.pl *oikidion,dir.pl entautha *eimi,pres,3sg",
    "a neuter plural fits both slots of εἰμί and agrees in neither: no predicate",
  ],
  [
    "s.10.43",
    "ho,fem,nom.sg *meter,nom.sg ho,neut,dir.sg *paidion,dir.sg *thelazo,aor,3sg",
    "a nominative beside a neuter's Acc,Nom,Voc: the nominative alone is the subject",
  ],
] as const;
for (const [id, spec, why] of FOUND) {
  const words = parsePhrase(spec);
  const r = findHeads(lang.value, words, { spellings: false });
  vectors.push({
    id: `find-heads/grc/${id}`,
    op: "find-heads",
    args: { lang: "grc", words, spellings: false },
    expected: r.ok
      ? { ok: true, value: r.value }
      : { ok: false, error: r.error },
    note: `${id}: ${why}.`,
  });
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
  const found = r.value.found
    .map((x) => `${String(x.n)} → ${String(x.head)} ${x.rel}`)
    .join(", ");
  const unsettled = r.value.unsettled
    .map(
      (x) =>
        `${String(x.n)}: ${x.heads.map((h) => `${String(h.head)} ${h.rel}`).join(" or ")}`,
    )
    .join("; ");
  out += `| ${id}: ${why} | ${text} | ${found || "none"} | ${unsettled} |\n`;
}

out += `
## Left out, and left unmarked

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out or leave
unmarked (core \`phraseVariants\`, language.yaml \`drop\` and \`unmarked\`), and the one merge makes each variant. The course
keeps writing what it writes. A pronoun a postpositive leans on (ἐγὼ μέν, σὺ δέ: lexemes.yaml \`postpositive\`) is never
left out: the particle would stand first. \`nabu variants ../courses/grc --write\` adds the variants to the accept sets.

| phrase | the variants |
|---|---|
`;
const VARIANTS = [
  ["ego", "*ego,nom>2:nsubj *lego,pres,1sg", "ἐγώ: left out"],
  ["sy", "*sy,nom>2:nsubj *eimi,pres,2sg", "σύ: left out"],
  ["hemeis", "*hemeis,nom>2:nsubj *horao,pres,1pl", "ἡμεῖς: left out"],
  ["houtos", "*houtos,masc,nom.sg>2:nsubj *lego,pres,3sg", "οὗτος: stays"],
  [
    "ego-men",
    "*ego,nom>4:nsubj men ano *eimi,pres,1sg",
    "ἐγὼ μὲν: stays, since μέν leans on it (postpositive)",
  ],
  ["pater", "*pater,nom.sg>2:nsubj *lego,pres,3sg", "a noun: stays"],
  [
    "neuter-plural",
    "*ho,neut,dir.pl>2:det *oros,dir.pl>3:nsubj *eimi,pres,3pl",
    "a neuter plural: the singular verb too",
  ],
  [
    "masculine-plural",
    "*ho,masc,nom.pl>2:det *pais,masc,nom.pl>3:nsubj *lego,pres,3pl",
    "a masculine plural: plural only",
  ],
] as const;
for (const [id, spec, why] of VARIANTS) {
  const words = parsePhrase(spec);
  const r = phraseVariants(lang.value, words, { spellings: false });
  const shown = r.ok
    ? r.value.map((x) => ({
        dropped: x.dropped,
        left: x.left,
        alike: x.alike,
        words: x.words.map((w) => ({
          n: w.n,
          realisation: { form: w.realisation.form },
        })),
      }))
    : [];
  vectors.push({
    id: `phrase-variants/grc/${id}`,
    op: "phrase-variants",
    args: { lang: "grc", words, spellings: false },
    expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error },
    note: `${spec}: ${why}.`,
  });
  const made = realisePhrase(lang.value, words, { spellings: false });
  const self = made.ok ? spelled(made.value) : "✗";
  const text = !r.ok
    ? `✗ ${r.error.kind}`
    : r.value.length === 0
      ? "none"
      : r.value.map((x) => spelled(x.words)).join("<br>");
  out += `| ${self}: ${why} | ${text} |\n`;
}

writeFileSync(`${ROOT}/docs/rules/grc-phrases.md`, out);
writeFileSync(
  `${ROOT}/conformance/realise-grc-phrases.json`,
  `${JSON.stringify(
    {
      $comment:
        "Attic Greek subjects marking their person and number on their verb, the article, possessives and adjectives agreeing with their noun, prepositions governing its case, owners in the genitive (merging across words: `marks`, `agrees`, `as`), heads found by the merge (`find-heads`), and the first and second persons' pronouns left out and a neuter plural's verb left singular (`phrase-variants`, `drop`, `unmarked`); docs/rules/grc-phrases.md, written with these by packages/core/scripts/grc-phrases.ts. Every form is REVIEW.",
      vectors,
    },
    null,
    1,
  )}\n`,
);
console.log(`${String(vectors.length)} vectors`);
