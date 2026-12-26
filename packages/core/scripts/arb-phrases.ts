/**
 * Modern Standard Arabic's noun phrases realised (a test run of merging across words): a noun and its adjective, a
 * construct and its owner, each word merged onto its head's phrase by its part of speech's `on` (packages/katantra/languages/arb's `phrase`:
 * one merge, ADR 0158 carried to phrases), its lexemes found by `mergeFor`. Writes the tables a reviewer reads, docs/rules/arb-phrases.md, and the vectors that pin
 * them, conformance/realise-arb-phrases.json. Run from packages/core after changing the rules (and after a reviewer
 * has checked the change):
 *   node scripts/arb-phrases.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexicon, OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import { compileLanguage, compileSpeller, realisePhrase, spell, type PhraseRealisedWord, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(readFileSync(`${ROOT}/packages/katantra/languages/arb/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/packages/katantra/languages/arb/lexemes.yaml`, "utf8")) as Lexicon;
const profile = parse(readFileSync(`${ROOT}/profiles/arb-Arab.standard.yaml`, "utf8")) as OrthographyProfile;
const lang = compileLanguage(declared, lexicon);
const voc = compileSpeller(profile, declared.notation ?? { sets: {} }, "vocalized");
if (!lang.ok || !voc.ok) throw new Error(JSON.stringify([lang, voc].flatMap((r) => (r.ok ? [] : r.error))));

/**
 * A phrase in shorthand: words apart by spaces, each its lexemes apart by commas (the base marked by a leading *
 * where there are several), then `>head:rel` where it depends on another (`>1:amod`, `>1:nmod:poss`).
 */
const parsePhrase = (spec: string): PhraseWord[] =>
  spec.split(" ").map((word, k) => {
    const [body = "", dep] = word.split(">");
    const ids = body.split(",");
    const lexemes = ids.map((id) => (id.startsWith("*") ? { lexeme: `lexeme:${id.slice(1)}`, base: true } : { lexeme: `lexeme:${id}` }));
    const at = dep?.indexOf(":") ?? -1;
    return {
      n: k + 1,
      lexemes: lexemes.length === 1 ? [{ lexeme: (lexemes[0] as { lexeme: string }).lexeme }] : lexemes,
      ...(dep !== undefined && { head: Number(dep.slice(0, at)), rel: dep.slice(at + 1) }),
    };
  });

const vectors: unknown[] = [];
const spelled = (words: readonly PhraseRealisedWord[]): string => words.map((w) => spell(voc.value, w.realisation.form).spelling).join(" ");
const short = (id: string): string => id.replace(/^lexeme:/u, "");

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (id: string, spec: string, pin = true): { text: string; words?: readonly PhraseRealisedWord[] } => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "arb", words };
  if (!r.ok) {
    if (pin) vectors.push({ id: `realise/arb/phrase/${id}`, op: "realise-phrase", args, expected: { ok: false, error: r.error }, note: `${spec}: ${r.error.kind}.` });
    const e = r.error.kind === "word" ? r.error.error : r.error;
    const what = [
      e.kind,
      "feature" in e ? e.feature : undefined,
      "lexemes" in e ? `(${e.lexemes.map(short).join(", ")})` : undefined,
      "lexeme" in e ? short(e.lexeme) : undefined,
      "has" in e && e.has !== undefined ? `(has ${Object.entries(e.has).map(([f, v]) => `${f}=${v}`).join(" ")})` : undefined,
      "stored" in e ? "(stored)" : undefined,
      "missing" in e ? e.missing.join(" ") : undefined,
    ];
    return { text: `✗ ${what.filter((x) => x !== undefined).join(" ")}` };
  }
  const text = spelled(r.value);
  if (pin)
    vectors.push({
      id: `realise/arb/phrase/${id}`,
      op: "realise-phrase",
      args,
      expected: { ok: true, value: r.value.map((w) => ({ n: w.n, added: w.added, realisation: { form: w.realisation.form } })) },
      note: `${text} (${spec}).`,
    });
  return { text, words: r.value };
};

/** How a dependent took its values: the lexemes it was written with, and the values its host gave it (`as`), where it gave any. */
const how = (w: PhraseRealisedWord | undefined): string => {
  if (w === undefined) return "";
  const given = w.agrees.filter((d) => d.by === "as").map((d) => `${d.feature}=${d.value}`);
  const lexemes = w.lexemes.map((l) => (l.base === true ? `**${short(l.lexeme)}**` : short(l.lexeme))).join(" + ");
  return `${lexemes}${given.length > 0 ? ` (as ${given.join(" ")})` : ""}`;
};

const CASES = [
  ["nom", "nominative"],
  ["acc", "accusative"],
  ["gen", "genitive"],
] as const;
const glossOf = (id: string): string => lexicon.lexemes.find((l) => l.id === `lexeme:${id}`)?.gloss?.["en"] ?? "";
const pluralOf = (noun: string, gender: string | undefined): string => {
  const e = lexicon.lexemes.find((l) => l.id === `lexeme:${noun}`);
  const own = e?.feats?.["Gender"] ?? (gender === "fem" ? "Fem" : "Masc");
  const listed = (e?.forms ?? []).some((f) => f.feats?.["Number"] === "Plur" && (f.feats["Gender"] === undefined || f.feats["Gender"] === own));
  return listed ? "pl" : own === "Fem" ? "fpl-sound" : "mpl-sound";
};

let out = `# arb noun phrases: agreement across words (generated)

Written by packages/core/scripts/arb-phrases.ts from packages/katantra/languages/arb and profiles/arb-Arab.standard.yaml: never by hand. A test run of
merging across words: each phrase is its words joined by their relations (a token's \`head\` and \`rel\`), the head given its own
lexemes, every dependent only its base. One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its
part of speech's \`on\` in language.yaml's \`phrase\`, read with the word merge's own host check off the head's phrase. On that
host it shares the phrase's values (\`agrees\`: an adjective takes its noun's gender, number, case and definiteness) and has
others (\`as\`: an owner is genitive), and the lexemes that bring them are found as for any word (\`mergeFor\`). What an owner,
word or pronoun suffix, \`brings\` onto its construct's phrase (its definiteness), and what a name \`realises\` onto the phrase
it heads (definite), stand outside the head word's own values. Vocalized. Every form is REVIEW.

To try a phrase, open the phrase explorer (debug mode: Home lists it under the lexicons no course uses), or write the
phrase in this page's shorthand into its address: \`#/lexicon/arb/phrases/w=al,*kitab,sing,nom jadid>1:amod\` (words apart
by spaces, each its lexemes apart by commas, the base marked * where there are several, then \`>head:rel\`).

The last column names the adjective's lexemes in the nominative, its base in bold, and the values its host gave it where it gave
any (\`as Gender=Fem Number=Sing\`: the adjective's first host, a plural that names no person, deflected agreement). Whether a
noun names a person is its entry's \`Animacy: Hum\`; every other noun is \`Nhum\` by language.yaml's default.
`;

// 1. A noun and its adjective.
const PAIRS: readonly (readonly [string, string, string | undefined])[] = [
  ["kitab", "jadid", undefined],
  ["sayyara", "ahmar", undefined],
  ["madrasa", "kabir", undefined],
  ["shams", "saghir", undefined],
  ["rajul", "kabir", undefined],
  ["bint", "jamil", undefined],
  ["talib", "jadid", "masc"],
  ["muallim", "mashghul", "fem"],
];
const PINNED_PAIRS = new Set(["kitab-jadid", "sayyara-ahmar", "rajul-kabir", "bint-jamil"]);
out += "\n## A noun and its adjective\n";
for (const [noun, adj, gender] of PAIRS) {
  const key = `${noun}${gender === undefined ? "" : `-${gender}`}-${adj}`;
  out += `\n### ${noun}${gender === undefined ? "" : ` (${gender})`} + ${adj}: ${glossOf(noun)}, ${glossOf(adj)}\n\n| | | nominative | accusative | genitive | the adjective |\n|---|---|---|---|---|---|\n`;
  for (const [number, label] of [
    ["sing", "one"],
    ["dual", "two"],
    [pluralOf(noun, gender), "several"],
  ] as const) {
    for (const [state, stateLabel] of [
      ["indef", "indefinite"],
      ["al", "definite"],
    ] as const) {
      let last: PhraseRealisedWord | undefined;
      const cells = CASES.map(([c]) => {
        const head = [...(state === "al" ? ["al"] : []), `*${noun}`, ...(gender === undefined ? [] : [gender]), number, c, ...(state === "al" ? [] : [state])].join(",");
        const r = phrase(`${key}/${label}/${stateLabel}/${c}`, `${head} ${adj}>1:amod`, PINNED_PAIRS.has(`${noun}-${adj}`));
        if (c === "nom") last = r.words?.[1];
        return r.text;
      });
      out += `| ${label} | ${stateLabel} | ${cells.join(" | ")} | ${how(last)} |\n`;
    }
  }
}

// 2. A construct, its owner and an adjective on the construct.
const OWNERS: readonly (readonly [string, string, string])[] = [
  ["the-boy", "the boy's", "al,*walad,sing"],
  ["a-boy", "a boy's", "*walad,sing,indef"],
  ["the-boys", "the boys'", "al,*walad,pl"],
  ["muhammad", "Muhammad's", "*muhammad,indef"],
  ["fatima", "Fatima's", "*fatima,indef"],
  ["his", "his", ""],
];
out += `
## A construct, its owner and an adjective

The noun stands in the construct state (\`cons\`, or a pronoun suffix that brings it); its owner depends on it as \`nmod:poss\`
and is genitive, and brings its definiteness onto the noun's phrase; the adjective depends on the noun as \`amod\` and shares
that definiteness. A pronoun suffix brings its own (definite) as an owner word does.
`;
for (const [noun, adj] of [
  ["kitab", "jadid"],
  ["sayyara", "ahmar"],
  ["bint", "jamil"],
] as const) {
  out += `\n### ${noun} + owner + ${adj}\n\n| | owner | nominative | accusative | genitive | the adjective |\n|---|---|---|---|---|---|\n`;
  for (const [number, label] of [
    ["sing", "one"],
    ["dual", "two"],
    [pluralOf(noun, undefined), "several"],
  ] as const) {
    for (const [ownerKey, ownerLabel, owner] of OWNERS) {
      let last: PhraseRealisedWord | undefined;
      const cells = CASES.map(([c]) => {
        const spec = owner === "" ? `*${noun},${number},${c},poss-3ms ${adj}>1:amod` : `*${noun},${number},${c},cons ${owner}>1:nmod:poss ${adj}>1:amod`;
        const r = phrase(`construct/${noun}-${adj}/${label}/${ownerKey}/${c}`, spec, noun === "kitab");
        if (c === "nom") last = r.words?.[r.words.length - 1];
        return r.text;
      });
      out += `| ${label} | ${ownerLabel} | ${cells.join(" | ")} | ${how(last)} |\n`;
    }
  }
}

// 3. Harder cases, and what the rules refuse.
const HARD: readonly (readonly [string, string, string])[] = [
  ["chain", "*kitab,sing,nom,cons *bint,sing,cons>1:nmod:poss al,*muallim,masc,sing>2:nmod:poss jadid>1:amod", "A chain: the teacher's daughter's new book. The adjective agrees with kitāb, nominative, definite through two owners."],
  ["chain-middle", "*kitab,sing,nom,cons *bint,sing,cons>1:nmod:poss al,*muallim,masc,sing>2:nmod:poss jamil>2:amod", "The same chain, the adjective on the daughter: genitive, feminine. Only the relation tells the two apart."],
  ["owner-adjective", "*kitab,sing,acc,cons al,*walad,sing>1:nmod:poss saghir>2:amod jadid>1:amod", "Two adjectives: the small boy's new book. The owner's comes first, after it; the construct's last."],
  ["owner-plural-thing", "*kitab,sing,nom,cons al,*bayt,pl>1:nmod:poss kabir>2:amod", "An owner that is a plural thing: its adjective deflects."],
  ["human-dual", "al,*rajul,dual,gen kabir>1:amod", "A dual agrees as it is, a person or not."],
  ["thing-dual", "*sayyara,dual,acc,indef ahmar>1:amod", "A colour in the dual: its regular stem, not ḥamrāʾ."],
];
const REFUSED: readonly (readonly [string, string, string])[] = [
  ["disagrees", "*kitab,sing,nom,indef al,*jadid>1:amod", "An adjective given the article after an indefinite noun: its host gives it another definiteness (`twice`)."],
  ["no-owner", "*kitab,sing,nom,cons jadid>1:amod", "A construct with no owner: its phrase's definiteness is still Cons, which no host of the adjective takes (`attach`)."],
  ["stored-plural", "*talib,fem,pl,nom,indef jadid>1:amod", "ṭullāb is the masculine plural: the broken plural's zero is refused for a woman student (`stored`), who takes -āt."],
];
out += "\n## Harder cases\n\n| | | the adjective |\n|---|---|---|\n";
for (const [id, spec, note] of HARD) {
  const r = phrase(id, spec);
  out += `| ${r.text} | ${note} | ${how(r.words?.[r.words.length - 1])} |\n`;
}
out += "\n## What the rules refuse\n\n| | |\n|---|---|\n";
for (const [id, spec, note] of REFUSED) out += `| ${phrase(id, spec).text} | ${note} |\n`;
out += `
## Not done yet

- Spelling where words meet: each word is spelled alone, so fully vocalized text inside a phrase differs in two places. The
  article after a word writes its alif without a fatha (ٱلْ, or ال with a sukun on the lām: كِتَابُ ٱلْوَلَدِ), where this shows
  اَلْ; and a word ending in a sukun before it writes a helping vowel (كِتَابَيِ ٱلْوَلَدِ, مِنَ ٱلْبَيْتِ). Neither bears on agreement or
  on which lexemes merge: they are a spelling step over the phrase, wanted once whole phrases are shown vocalized.
- An adjective of a person in the plural takes the plural its entry lists (kibār, judud: ṭullābun judud, the owner, 2026-12-07).
- The elative (akbar) is left out of this run, as are numbers, demonstratives and verbs agreeing with their subjects.
`;

writeFileSync(resolve(ROOT, "docs/rules/arb-phrases.md"), out);
writeFileSync(
  resolve(ROOT, "conformance/realise-arb-phrases.json"),
  `${JSON.stringify({ $comment: "Modern Standard Arabic's noun phrases (a test run of merging across words; docs/rules/arb-phrases.md, written with these by packages/core/scripts/arb-phrases.ts): each dependent's values from its head by packages/katantra/languages/arb's agreement and phrase rules, its lexemes found by mergeFor. Every form is REVIEW.", vectors }, null, 1)}\n`,
);
console.log(`wrote docs/rules/arb-phrases.md and ${vectors.length} vectors`);
