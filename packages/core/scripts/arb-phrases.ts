/**
 * Modern Standard Arabic's noun phrases realised (a test run of merging across words): a noun and its adjective, a
 * construct and its owner, each dependent's values from its head by lexicons/arb's `agreement` and `phrase`, its
 * lexemes found by `mergeFor`. Writes the tables a reviewer reads, docs/rules/arb-phrases.md, and the vectors that pin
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
const declared = parse(readFileSync(`${ROOT}/lexicons/arb/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/lexicons/arb/lexemes.yaml`, "utf8")) as Lexicon;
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
    const what = [e.kind, "feature" in e ? e.feature : undefined, "lexeme" in e ? short(e.lexeme) : undefined, "given" in e ? `(${short(e.given)})` : undefined, "stored" in e ? "(stored)" : undefined];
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

/** How a dependent took its values: the agreement branch (or none) and the lexemes it was written with. */
const how = (w: PhraseRealisedWord | undefined): string => {
  if (w === undefined) return "";
  const branch = [...new Set(w.agrees.flatMap((d) => (d.branch === undefined ? [] : [d.branch])))];
  const lexemes = w.lexemes.map((l) => (l.base === true ? `**${short(l.lexeme)}**` : short(l.lexeme))).join(" + ");
  return `${lexemes}${branch.length > 0 ? ` (${branch.join(", ")})` : ""}`;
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

Written by packages/core/scripts/arb-phrases.ts from lexicons/arb and profiles/arb-Arab.standard.yaml: never by hand. A test run of
merging across words: each phrase is its words joined by their relations (a token's \`head\` and \`rel\`), the head given its own
lexemes, every dependent only its base. The dependent's values come from its head by language.yaml's \`agreement\` (an adjective
takes its noun's gender, number, case and definiteness; an owner is genitive) and \`phrase\` (a construct is as definite as its
owner; a name is definite), and the lexemes that bring them are found as for any word (\`mergeFor\`). Vocalized. Every form is
REVIEW.

The last column names the adjective's lexemes in the nominative, its base in bold, and the agreement branch where one was taken
(\`deflected\`: a plural that names no person takes a feminine singular). Whether a noun names a person is its entry's
\`Animacy: Hum\`; every other noun is \`Nhum\` by language.yaml's default.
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
and is genitive; the adjective depends on the noun as \`amod\` and takes its definiteness from the owner (\`construct\`), or is
definite after a pronoun suffix (\`pronoun-owner\`).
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
  ["disagrees", "*kitab,sing,nom,indef al,*jadid>1:amod", "An adjective given the article after an indefinite noun: it disagrees."],
  ["no-owner", "*kitab,sing,nom,cons jadid>1:amod", "A construct with no owner: its phrase has no definiteness for the adjective to take."],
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

- Hamzat al-waṣl: after a word the article's alif is not said (kitābu l-waladi), and the vocalized layer would write it ٱلْ. Each
  word is spelled alone here, so it shows اَلْ. A phrase-level rewrite is wanted.
- Other sounds where words meet: a long vowel before the article is said short (fī l-bayti), and a word ending in a consonant
  takes a helping vowel before it (the dual's construct, kitābayi l-waladi; min-a l-bayti). Each word is realised alone here.
- An adjective of a person in the plural takes the plural its entry lists (kibār, judud). Whether judud is said of people (ṭullābun
  judud, or jadīdūn) is a question for the owner: \`stored\` lets only one plural stand.
- The elative (akbar) is left out of this run, as are numbers, demonstratives and verbs agreeing with their subjects.
`;

writeFileSync(resolve(ROOT, "docs/rules/arb-phrases.md"), out);
writeFileSync(
  resolve(ROOT, "conformance/realise-arb-phrases.json"),
  `${JSON.stringify({ $comment: "Modern Standard Arabic's noun phrases (a test run of merging across words; docs/rules/arb-phrases.md, written with these by packages/core/scripts/arb-phrases.ts): each dependent's values from its head by lexicons/arb's agreement and phrase rules, its lexemes found by mergeFor. Every form is REVIEW.", vectors }, null, 1)}\n`,
);
console.log(`wrote docs/rules/arb-phrases.md and ${vectors.length} vectors`);
