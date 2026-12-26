/**
 * Biblical Hebrew phrases (merging across words: packages/katantra/languages/hbo's `phrase`, one merge, ADR 0158 carried to phrases): a
 * subject marks its person, gender and number on its finite verb, its gender and number on a participle or adjective
 * predicate; an attributive adjective takes its noun's gender and number. Writes the tables a reviewer reads,
 * docs/rules/hbo-phrases.md, and the vectors that pin them, conformance/realise-hbo-phrases.json. Run from
 * packages/core after changing the rules (and after a reviewer has checked the change):
 *   node scripts/hbo-phrases.ts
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
  readFileSync(`${ROOT}/packages/katantra/languages/hbo/language.yaml`, "utf8"),
) as LanguageDeclaration;
const lexicon = parse(
  readFileSync(`${ROOT}/packages/katantra/languages/hbo/lexemes.yaml`, "utf8"),
) as Lexicon;
const profile = parse(
  readFileSync(`${ROOT}/profiles/hbo-Hebr.tiberian.yaml`, "utf8"),
) as OrthographyProfile;
const lang = compileLanguage(declared, lexicon);
const notation = declared.notation ?? { sets: {} };
const latn = compileSpeller(profile, notation, "vocalized");
if (!lang.ok || !latn.ok)
  throw new Error(
    JSON.stringify([lang, latn].flatMap((r) => (r.ok ? [] : r.error))),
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
  `<bdi lang="hbo" dir="rtl">${words.map((w) => spell(latn.value, w.realisation.form).spelling).join(" ")}</bdi>`;

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (
  id: string,
  spec: string,
): { text: string; words?: readonly PhraseRealisedWord[] } => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "hbo", words };
  if (!r.ok) {
    vectors.push({
      id: `realise/hbo/phrase/${id}`,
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
    id: `realise/hbo/phrase/${id}`,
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
  ["ani", "אֲנִי", "I"],
  ["atta", "אַתָּה", "you (a man)"],
  ["at", "אַתְּ", "you (a woman)"],
  ["hu", "הוּא", "he"],
  ["hi", "הִיא", "she"],
  ["anachnu", "אֲנַחְנוּ", "we"],
  ["attem", "אַתֶּם", "you (several)"],
  ["hem", "הֵם", "they"],
  ["*ish,sg", "אִישׁ", "a man"],
  ["*ishah,sg", "אִשָּׁה", "a woman"],
  ["*ish,pl", "אֲנָשִׁים", "men"],
] as const;
const HEADS = [
  ["qatal", "שָׁמַר: the perfect (qatal), JM § 42", "*shamar,qatal,perf-3ms"],
  [
    "yiqtol",
    "יִשְׁמֹר: the imperfect (yiqtol), JM § 44",
    "impf-3,*shamar,yiqtol,ms.verb",
  ],
  [
    "wayyiqtol",
    "וַיִּשְׁמֹר: the narrative past (wayyiqtol), JM § 47",
    "wayyiqtol,impf-3,*shamar,ms.verb",
  ],
] as const;
const sid = (s: string): string =>
  s.replace(/[*,]/gu, (c) => (c === "*" ? "" : "-"));

let out = `# hbo phrases: agreement across words (generated)
Written by packages/core/scripts/hbo-phrases.ts from packages/katantra/languages/hbo and profiles/hbo-Hebr.tiberian.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's \`head\` and \`rel\`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's \`on\` in language.yaml's
\`phrase\`. Every ruling here is REVIEW (drafted 2026-12-18, issue #64, for the owner's sign-off).

- A subject (\`nsubj\`) has its person, gender and number marked on its finite verb (\`marks\`): the verb takes them, by
  \`mergeFor\`, in place of the prefix or ending it was given (JM § 150). A noun or a name heads a third person's phrase
  (\`realises: {Person: '3'}\`). It stands before or after its verb (a wayyiqtol's after, JM § 155k), so its side is not
  stated. A value no lexeme of the verb brings is left unmarked: the first person and the third plural of the perfect
  have no gender (שָׁמַרְתִּי, שָׁמְרוּ).
- Onto a participle or an adjective as predicate (a nominal clause, JM § 154) the subject marks gender and number
  alone; onto a noun, a name or an adverb as predicate it marks nothing (הוּא אָחִי).
- A subject pronoun may be left out before a finite verb (\`drop\`), since the verb says who (JM § 146a); never before a
  participle or an adjective, whose clause would then have no subject. The course's accept sets take both
  (courses/hbo/CLAUDE.md, ADR 0085); \`nabu variants ../courses/hbo --write\` adds what they lacked.
- An attributive adjective (\`amod\`) stands after its noun and takes its gender and number (\`agrees\`); a dual noun
  takes a plural adjective (JM § 148a).
- A subordinating conjunction (כִּי, אֲשֶׁר) begins a clause of its own (\`clause\`).
- The construct (government of the next noun, JM § 129) is not stated as a phrase yet: the construct is a lexeme of its
  word (\`cons\`), and the noun after it agrees with nothing. ADR 0084's word-order variants stay listed by hand.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: \`#/hbo/hbo-Hebr/tiberian/phrases/w=hu>2:nsubj *shamar,qatal,perf-3ms\` (words apart by
spaces, each its lexemes apart by commas, the base marked *, then \`>head:rel\`).
`;
for (const [key, title, head] of HEADS) {
  out += `\n## ${title}\n\nThe verb is given as the third person masculine singular; the subject marks the rest.\n\n| subject | | the phrase | the verb |\n|---|---|---|---|\n`;
  for (const [s, word, gloss] of SUBJECTS) {
    const r =
      key === "wayyiqtol"
        ? phrase(`${key}/${sid(s)}`, `${head} ${s}>1:nsubj`)
        : phrase(`${key}/${sid(s)}`, `${s}>2:nsubj ${head}`);
    out += `| ${word} | ${gloss} | ${r.text} | ${how(r.words?.[key === "wayyiqtol" ? 0 : 1])} |\n`;
  }
}

out += `\n## A participle or adjective as predicate\n\nThe subject marks gender and number; a participle and an adjective have no person.\n\n| subject | | the phrase | the predicate |\n|---|---|---|---|\n`;
for (const [s, word, gloss] of SUBJECTS) {
  const r = phrase(`ptc/${sid(s)}`, `${s}>2:nsubj *yashav,ptc,ms`);
  out += `| ${word} | ${gloss} | ${r.text} | ${how(r.words?.[1])} |\n`;
}
for (const [s, word, gloss] of SUBJECTS.filter(([s]) => s.startsWith("*"))) {
  const r = phrase(`adj-pred/${sid(s)}`, `${s}>2:nsubj *tov,ms`);
  out += `| ${word} | ${gloss} | ${r.text} | ${how(r.words?.[1])} |\n`;
}

out += `\n## The adjective after its noun\n\nGiven bare: the merge gives it its noun's gender and number.\n\n| noun | the phrase | the adjective |\n|---|---|---|\n`;
const NOUNS = [
  ["*ish,sg", "אִישׁ, a man"],
  ["*ishah,sg", "אִשָּׁה, a woman"],
  ["*ish,pl", "אֲנָשִׁים, men"],
  ["*ayin.eye,du", "עֵינַיִם, eyes (a dual)"],
] as const;
for (const [noun, gloss] of NOUNS) {
  const r = phrase(`amod/${sid(noun)}`, `${noun} tov>1:amod`);
  out += `| ${gloss} | ${r.text} | ${how(r.words?.[1])} |\n`;
}

out += `\n## What the rules refuse\n\n| | |\n|---|---|\n`;
const refused = [
  [
    "two-subjects",
    "ani>3:nsubj atta>3:nsubj *shamar,qatal,perf-3ms",
    "Two subjects marking two persons on one verb.",
  ],
  [
    "adj-before",
    "tov>2:amod *ish,sg",
    "An attributive adjective before its noun: it stands after.",
  ],
] as const;
for (const [key, spec, why] of refused)
  out += `| ${phrase(`refused/${key}`, spec).text} | ${why} |\n`;

out += `
## Heads found by the merge

A course's tokens may state no head: core \`findHeads\` finds them by the same merge, where the head marks a value the
word decides. A subject pronoun or a name is found; a word two verbs would take is stated on its token in the source
(\`n\`, \`head\`, \`rel\`). A noun's number lexeme is its own (no host marks a value onto a noun, #249), so a noun subject
is found beside a participle or an adjective. Beside a finite verb, which may leave its subject out, agreement proves no
noun its subject (the person may be the unsaid pronoun's, the noun its object), and nothing is found. Each row is a
course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
`;
const FOUND = [
  [
    "s.cf05.4",
    "hi *halakh,qatal,perf-3fs el *ir,ha,sg",
    "a pronoun before its perfect",
  ],
  [
    "s.06.39",
    "wayyiqtol,impf-3,*halakh,ms.verb avram ke,*asher *dibber,qatal,perf-3ms *el,sfx-3ms yhwh",
    "two clauses, two subjects: stated in the source",
  ],
  ["s.02.32", "*ruach,sg,cons *elohim,sg *rachaf,ptc,fs", "a noun subject beside its participle"],
  ["s.01.17", "impf-3,*hayah,jus,ms.verb *or,sg", "a noun beside a finite verb: not proven"],
  [
    "s.03.20",
    "ha,*adam,sg>2:nsubj *hithallekh,ptc,ms be,ha,*gan,sg",
    "a participle whose subject is stated takes no other (#30)",
  ],
] as const;
for (const [id, spec, why] of FOUND) {
  const words = parsePhrase(spec);
  const r = findHeads(lang.value, words, { spellings: false });
  vectors.push({
    id: `find-heads/hbo/${id}`,
    op: "find-heads",
    args: { lang: "hbo", words, spellings: false },
    expected: r.ok
      ? { ok: true, value: r.value }
      : { ok: false, error: r.error },
    note: `${id}: ${why}.`,
  });
  if (!r.ok) {
    out += `| ${id} | \`${spec}\` | ✗ ${r.error.kind} | |\n`;
    continue;
  }
  const found = r.value.found
    .map((x) => `${String(x.n)} → ${String(x.head)} ${x.rel}`)
    .join(", ");
  const unsettled = r.value.unsettled
    .map(
      (x) =>
        `${String(x.n)}: ${x.heads.map((h) => `${String(h.head)} ${h.rel}`).join(" or ")}`,
    )
    .join("; ");
  out += `| ${id}: ${why} | \`${spec}\` | ${found || "none"} | ${unsettled} |\n`;
}

out += `
## Left out

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out (core
\`phraseVariants\`, language.yaml \`drop\`), and the one merge makes each variant.

| phrase | the variants |
|---|---|
`;
const VARIANTS = [
  [
    "atta-qatal",
    "atta>2:nsubj *shamar,qatal,perf-2ms",
    "a pronoun before its perfect: left out",
  ],
  [
    "hi-yiqtol",
    "hi>2:nsubj impf-3fs,*shamar,yiqtol",
    "a pronoun before its imperfect: left out",
  ],
  [
    "ani-ptc",
    "ani>2:nsubj *yashav,ptc,ms",
    "a pronoun before a participle: stays",
  ],
  [
    "ish-qatal",
    "ha,*ish,sg>2:nsubj *shamar,qatal,perf-3ms",
    "a noun subject: stays",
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
    id: `phrase-variants/hbo/${id}`,
    op: "phrase-variants",
    args: { lang: "hbo", words, spellings: false },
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

writeFileSync(`${ROOT}/docs/rules/hbo-phrases.md`, out);
writeFileSync(
  `${ROOT}/conformance/realise-hbo-phrases.json`,
  `${JSON.stringify(
    {
      $comment:
        "Biblical Hebrew subjects marking their person, gender and number on their verb, and gender and number on a participle or adjective predicate; adjectives agreeing with their noun (merging across words: `marks`, `agrees`, `as`), heads found by the merge (`find-heads`), and a subject pronoun left out before a finite verb (`phrase-variants`, `drop`); docs/rules/hbo-phrases.md, written with these by packages/core/scripts/hbo-phrases.ts. Every form is REVIEW.",
      vectors,
    },
    null,
    1,
  )}\n`,
);
console.log(`${String(vectors.length)} vectors`);
