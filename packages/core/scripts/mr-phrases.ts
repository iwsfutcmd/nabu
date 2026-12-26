/**
 * Marathi agreement across words (packages/katantra/languages/mr's `phrase`, one merge, ADR 0158 carried to phrases): a subject marks its
 * person and number on its verb, a noun subject its gender too; a past verb that takes an object agrees with the object
 * instead; an adjective or a possessive takes its noun's gender, number and case. Writes docs/rules/mr-phrases.md and
 * conformance/realise-mr-phrases.json. Run from packages/core after changing the rules (and
 * after a reviewer has checked the change):
 *   node scripts/mr-phrases.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexicon, OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import { compileLanguage, compileSpeller, findHeads, phraseVariants, realisePhrase, spell, type PhraseRealisedWord, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(readFileSync(`${ROOT}/packages/katantra/languages/mr/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/packages/katantra/languages/mr/lexemes.yaml`, "utf8")) as Lexicon;
const devaProfile = parse(readFileSync(`${ROOT}/profiles/mr-Deva.standard.yaml`, "utf8")) as OrthographyProfile;
const lang = compileLanguage(declared, lexicon);
const notation = declared.notation ?? { sets: {} };
const deva = compileSpeller(devaProfile, notation);
if (!lang.ok || !deva.ok) throw new Error(JSON.stringify([lang, deva].flatMap((r) => (r.ok ? [] : r.error))));

/**
 * A phrase in shorthand, as the phrase explorer's address writes it: words apart by spaces, each its lexemes apart by
 * commas (the base marked by a leading *, its chosen values after @), then `>head:rel` where it depends on another.
 */
const parsePhrase = (spec: string): PhraseWord[] =>
  spec.split(" ").map((word, k) => {
    const [body = "", dep] = word.split(">");
    // A base may choose values (`to@Gender=Fem&Number=Sing`), as a demonstrative's token does.
    const lexemes = body.split(",").map((id) => {
      const [bare = "", chosen] = id.split("@");
      const feats = chosen === undefined ? undefined : Object.fromEntries(chosen.split("&").map((kv) => kv.split("=") as [string, string]));
      return bare.startsWith("*") ? { lexeme: `lexeme:${bare.slice(1)}`, base: true, ...(feats !== undefined && { feats }) } : { lexeme: `lexeme:${bare}` };
    });
    const at = dep?.indexOf(":") ?? -1;
    return {
      n: k + 1,
      lexemes: lexemes.length === 1 ? [{ lexeme: (lexemes[0] as { lexeme: string }).lexeme }] : lexemes,
      ...(dep !== undefined && { head: Number(dep.slice(0, at)), rel: dep.slice(at + 1) }),
    };
  });

const vectors: unknown[] = [];
const short = (id: string): string => id.replace(/^lexeme:/u, "");
const spelled = (words: readonly PhraseRealisedWord[]): string =>
  `<bdi lang="mr-Deva">${words.map((w) => spell(deva.value, w.realisation.form).spelling).join(" ")}</bdi>`;

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (id: string, spec: string): { text: string; words?: readonly PhraseRealisedWord[] } => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "mr", words };
  if (!r.ok) {
    vectors.push({ id: `realise/mr/phrase/${id}`, op: "realise-phrase", args, expected: { ok: false, error: r.error }, note: `${spec}: ${r.error.kind}.` });
    const e = r.error.kind === "word" ? r.error.error : r.error;
    const what = [e.kind, "feature" in e ? e.feature : undefined, "lexemes" in e ? `(${e.lexemes.map(short).join(", ")})` : undefined, "lexeme" in e ? short(e.lexeme) : undefined, "at" in e ? `(at ${String(e.at)})` : undefined, "missing" in e ? e.missing.join(" ") : undefined];
    return { text: `✗ ${what.filter((x) => x !== undefined).join(" ")}` };
  }
  const text = spelled(r.value);
  vectors.push({
    id: `realise/mr/phrase/${id}`,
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
  ["*mi,dir", "I (a man)"],
  ["*tu,dir", "you (one, familiar; a man)"],
  ["*amhi,dir", "we (not you)"],
  ["*apan", "we (you and I)"],
  ["*tumhi,dir", "you (several, or polite)"],
  ["*mulga,dir.sg", "the boy"],
  ["*mulgi,dir.sg", "the girl"],
  ["*mul,dir.sg", "the child"],
  ["*mulga,dir.pl", "the boys"],
  ["*mulgi,dir.pl", "the girls"],
] as const;
const HEADS = [
  ["present", "jāto, I go: the present", "*ja,prs,m,1sg"],
  ["past", "gelo, I went: the past of a verb with no object", "*ja,pst,m,1sg"],
  ["future", "jāīn, I will go: the future", "*ja,fut,1sg"],
  ["copula", "āhe, is: the copula", "*as,prs,1sg"],
] as const;
const name = (s: string): string => s.replace(/^\*/u, "").replace(/,(dir|dir\.sg)$/u, "").replace(",dir.pl", " (pl)");

let out = `# mr phrases: agreement across words (generated)
Written by packages/core/scripts/mr-phrases.ts from packages/katantra/languages/mr and profiles/mr-Deva.standard.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's \`head\` and \`rel\`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's \`on\` in language.yaml's
\`phrase\`. A subject in the direct case (\`nsubj\`) stands before its verb and marks its person and number there; a noun
subject marks its gender too (मुलगा आला, मुलगी आली, मूल आले). A pronoun marks no gender: मी and तू have none of their
own (who speaks and who listens is the sentence's \`persons\` tag), and a demonstrative chooses its own on its token, so
the verb keeps the gender it is written with. A verb that takes an object (\`Subcat: Tran\`, stored on the verb) agrees
in the past with its object in the direct case (\`obj\`), whatever its subject (मी आंबा खाल्ला, मी पोळी खाल्ली; the
subject takes -ने, or none: मी, आम्ही); in the present and future it agrees with its subject as any verb does. Where the
object takes -ला (an animate or definite one, in the oblique) or is left unsaid, the past verb agrees with neither: it is
neutral, the neuter third person singular (त्याने मुलाला पाहिले, मी खाल्ले: Dhongade & Wali 2009, pp. 179-182), so a
-ला object (\`obj\` in the oblique) merges only onto a neutral verb.

Of the doers, तू alone is marked on such a past verb as well: after the agreement with the object, or the neutral ending,
stands -स (\`2sg.subj\`, UD's [subj] layer: तू आंबा खाल्लास, तू पोळी खाल्लीस, तू मुलाला पाहिलेस: Dhongade & Wali
2009, pp. 182-185, whose n. 2 finds it in every aspect and context; Masica 1991, p. 261; Pandharipande 2007, p. 775;
#458). The course writes it always; an answer may leave it out while तू itself stands (\`unmarked\`, \`beside\`: तू आंबा
खाल्ला, below), since nothing else then says who ate (never आंबा खाल्ला alone). REVIEW: that it may be left out in speech
is read from an adult's question in Dhongade & Wali's Appendix B (p. 305); Pandharipande's example (46), p. 781, has तू
with an unmarked verb, and Navalkar (1894, § 222) gives no -स with तूं's older form त्वां; no source states it as a
choice. A child's line there (p. 317) says little: the appendix finds her person endings not yet right (p. 323). In a negative
नाही carries it (केले नाहीस: Dhongade & Wali, p. 228). तुम्ही stands as it did: its -त there is not modelled yet (#577).

An adjective in -ā, a possessive or a determiner before its noun takes its gender, number and case (\`agrees\`: मोठा घोडा,
मोठ्या घरात, माझी बहीण). A noun or a name heads a third person's phrase. Dhongade & Wali (2009), pp. 91-93; Pandharipande
(2007). Every form is REVIEW.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: \`#/mr/mr-Deva/standard/phrases/w=*tumhi,dir>2:nsubj *ja,prs,m,1sg\` (words apart by spaces,
each its lexemes apart by commas, the base marked *, then \`>head:rel\`).
`;
for (const [key, title, head] of HEADS) {
  out += `\n## ${title}\n\n| subject | | the phrase | the head |\n|---|---|---|---|\n`;
  for (const [s, gloss] of SUBJECTS) {
    const r = phrase(`${key}/${name(s).replace(/ \(pl\)/u, "-pl")}`, `${s}>2:nsubj ${head}`);
    out += `| ${name(s)} | ${gloss} | ${r.text} | ${how(r.words?.[1])} |\n`;
  }
}

const TABLES = [
  [
    "obj",
    "khāllā, ate: the past of a verb with an object agrees with the object",
    [
      ["mango", "*mi,dir>3:nsubj *amba,dir.sg>3:obj *kha,pst,m,1sg", "I ate a mango (मी: no -ने)"],
      ["chapati", "*mi,dir>3:nsubj *poli,dir.sg>3:obj *kha,pst,m,1sg", "I ate a chapati"],
      ["banana", "*mi,dir>3:nsubj *kele,dir.sg>3:obj *kha,pst,m,1sg", "I ate a banana"],
      ["mangoes", "*mi,dir>3:nsubj *amba,dir.pl>3:obj *kha,pst,m,1sg", "I ate mangoes"],
      ["she-chapati", "*to@Gender=Fem&Number=Sing,obl,ne>3:nsubj *poli,dir.sg>3:obj *kha,pst,m,3sg", "she ate a chapati (तिने)"],
      ["rahul-book", "*rahul,obl.sg,ne>3:nsubj *pustak,dir.sg>3:obj *vac,pst,m,3sg", "Rahul read the book"],
    ],
  ],
  [
    "neutral",
    "pāhile, saw: a past verb whose object takes -ला agrees with neither (the neutral form, -e)",
    [
      ["he-boy", "*to@Gender=Masc&Number=Sing,obl,ne>3:nsubj *mulga,obl.sg,la>3:obj *pah,pst,n,3sg", "he saw the boy (त्याने मुलाला)"],
      ["i-rahul", "*mi,dir>3:nsubj *rahul,obl.sg,la>3:obj *pah,pst,n,3sg", "I saw Rahul (मी: no -ने)"],
      ["seema-me", "*sima,obl.sg,ne>3:nsubj *mi,obl,la>3:obj *pah,pst,n,3sg", "Seema saw me (मला)"],
      ["unsaid", "*mi,dir>2:nsubj *kha,pst,n,3sg", "I ate (its object unsaid: neutral too)"],
    ],
  ],
  [
    "you",
    "khāllās, you ate: तू takes -स after the ending that agrees with the object",
    [
      ["mango", "*tu,dir>3:nsubj *amba,dir.sg>3:obj *kha,pst,m,3sg,2sg.subj", "you ate a mango"],
      ["chapati", "*tu,dir>3:nsubj *poli,dir.sg>3:obj *kha,pst,m,3sg,2sg.subj", "you ate a chapati"],
      ["banana", "*tu,dir>3:nsubj *kele,dir.sg>3:obj *kha,pst,m,3sg,2sg.subj", "you ate a banana"],
      ["mangoes", "*tu,dir>3:nsubj *amba,dir.pl>3:obj *kha,pst,m,3sg,2sg.subj", "you ate mangoes"],
      ["chapatis", "*tu,dir>3:nsubj *poli,dir.pl>3:obj *kha,pst,m,3sg,2sg.subj", "you ate chapatis"],
      ["bananas", "*tu,dir>3:nsubj *kele,dir.pl>3:obj *kha,pst,m,3sg,2sg.subj", "you ate bananas"],
      ["neutral", "*tu,dir>3:nsubj *mulga,obl.sg,la>3:obj *pah,pst,n,3sg,2sg.subj", "you saw the boy (his -ला: neutral, then -स)"],
      ["unsaid", "*tu,dir>2:nsubj *kha,pst,n,3sg,2sg.subj", "you ate (its object unsaid)"],
      ["negative", "*tu,dir>3:nsubj *kha,pst,n,3sg *nahi,prs,2sg", "you did not eat (नाही says तू, the verb does not)"],
    ],
  ],
  [
    "trans-present",
    "khāto, eats: in the present a verb with an object agrees with its subject",
    [
      ["girl", "*mulgi,dir.sg>3:nsubj *amba,dir.sg *kha,prs,m,3sg", "the girl eats a mango"],
      ["boys", "*mulga,dir.pl>3:nsubj *poli,dir.sg *kha,prs,m,3sg", "the boys eat a chapati"],
    ],
  ],
  [
    "amod",
    "moṭhā, big: an adjective or a possessive takes its noun's gender, number and case",
    [
      ["house", "*motha,n,dir.sg>2:amod *ghar,dir.sg", "a big house"],
      ["school", "*motha,f,dir.sg>2:amod *shala,dir.sg", "a big school"],
      ["boy", "*motha,m,dir.sg>2:amod *mulga,dir.sg", "a big boy"],
      ["houses", "*motha,n,dir.pl>2:amod *ghar,dir.pl", "big houses"],
      ["in-the-house", "*motha,n,obl.sg>2:amod *ghar,obl.sg,ta", "in the big house (मोठ्या घरात)"],
      ["my-sister", "*maza,f,dir.sg>2:det *bahin,dir.sg", "my sister"],
    ],
  ],
] as const;
for (const [key, title, rows] of TABLES) {
  out += `\n## ${title}\n\n| | the phrase | the words |\n|---|---|---|\n`;
  for (const [id, spec, gloss] of rows) {
    const r = phrase(`${key}/${id}`, spec);
    out += `| ${gloss} | ${r.text} | ${r.words === undefined ? "" : r.words.map(how).join(" · ")} |\n`;
  }
}

out += `\n## What the rules refuse\n\n| | |\n|---|---|\n`;
const refused = [
  ["after", "*ja,prs,m,1sg *mi,dir>1:nsubj", "A subject after its verb: a subject stands before its head (`at: before`)."],
  ["oblique", "*mi,obl>2:nsubj *ja,prs,m,1sg", "A subject in the oblique (मला): a subject is in the direct case (`as`)."],
  ["two-subjects", "*mi,dir>3:nsubj *tu,dir>3:nsubj *ja,prs,m,1sg", "Two subjects marking two persons on one verb."],
  ["adjective-gender", "*motha,m,dir.sg>2:amod *ghar,dir.sg", "An adjective in another gender than its noun's (मोठा घर)."],
  ["object-la-agrees", "*mi,dir>3:nsubj *mulga,obl.sg,la>3:obj *pah,pst,m,3sg", "A past verb agreeing with an object that takes -ला (मी मुलाला पाहिला): the verb is neutral."],
  ["you-unmarked", "*tu,dir>3:nsubj *amba,dir.sg>3:obj *kha,pst,m,3sg", "तू with a past verb written without its -स (तू आंबा खाल्ला): a course line writes it; only an answer may leave it out (Left out, below)."],
  ["you-unmarked-neutral", "*tu,dir>3:nsubj *mulga,obl.sg,la>3:obj *pah,pst,n,3sg", "The same where the verb is neutral (तू मुलाला पाहिले)."],
  ["i-marked", "*mi,dir>3:nsubj *amba,dir.sg>3:obj *kha,pst,m,3sg,2sg.subj", "-स with another subject (मी आंबा खाल्लास)."],
  ["he-marked", "*to@Gender=Masc&Number=Sing,obl,ne>3:nsubj *amba,dir.sg>3:obj *kha,pst,m,3sg,2sg.subj", "-स with a doer in -ने (त्याने आंबा खाल्लास)."],
  ["rahul-marked", "*rahul,obl.sg,ne>3:nsubj *amba,dir.sg>3:obj *kha,pst,m,3sg,2sg.subj", "The same with a name (राहुलने आंबा खाल्लास)."],
  ["he-direct", "*to@Gender=Masc&Number=Sing,dir>3:nsubj *amba,dir.sg>3:obj *kha,pst,m,3sg", "A third person doer without -ने (तो आंबा खाल्ला)."],
] as const;
for (const [key, spec, why] of refused) out += `| ${phrase(`refused/${key}`, spec).text} | ${why} |\n`;

out += `
## Heads found by the merge

The course's tokens state few heads: core \`findHeads\` finds them by the same merge, where the head marks a value the
word decides (a subject's person and number). A subject before two verbs (मी चहा पिते आणि शाळेत जाते; two clauses: मी
आलो नाही कारण मी आजारी होतो) is stated on its token in the source (\`n\`, \`head\`, \`rel\`), to the first. Of a pronoun and a noun beside a present
verb (ती पोळी खाते), both in the direct case, the pronoun is the subject: the verb marks its person, which the noun has
only by its part of speech. Each row is a phrase as a course sentence writes it.

| sentence | the words | found | unsettled |
|---|---|---|---|
`;
const FOUND = [
  ["subject", "*mi,dir *ja,prs,m,1sg", "a pronoun's person on its verb"],
  ["noun", "*mulgi,dir.sg *ye,pst,f,3sg", "a noun subject: its case and number are its own, which its part of speech requires (#249)"],
  ["you-object", "*tu,dir *amba,dir.sg *kha,pst,m,3sg,2sg.subj", "तू by its -स, the object by the verb's agreement"],
  ["you-negative", "*tu,dir *kha,pst,n,3sg *nahi,prs,2sg", "तू by नाही's ending, never the past verb's"],
  ["two-verbs", "*mi,dir *caha,dir.sg *pi,prs,f,1sg ani *ja,prs,f,1sg", "a subject before two verbs: unsettled"],
] as const;
for (const [id, spec, why] of FOUND) {
  const words = parsePhrase(spec);
  const r = findHeads(lang.value, words, { spellings: false });
  vectors.push({ id: `find-heads/mr/${id}`, op: "find-heads", args: { lang: "mr", words, spellings: false }, expected: r.ok ? { ok: true, value: r.value } : { ok: false, error: r.error }, note: `${id}: ${why}.` });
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

What the prompt does not decide, the learner may choose (ADR 0085): a subject pronoun may be left out where the verb's
ending says its person and number (तू before a past verb with its -स too: आंबा खाल्लास): Marathi leaves a pronoun
subject out freely, its verb's agreement keeping who is meant (Dhongade & Wali 2009, pp. 202, 272): a personal pronoun,
or the distal तो, ती, ते, Marathi's third person pronoun (p. 49; \`drop: {where:
[{PronType: Prs}, {PronType: Dem, Deixis: Remt}]}\`: जातो for मी जातो, गेला for तो गेला). The proximal हा, ही, हे says this
one, which a prompt with *this* decides; a noun subject, and a subject with -ने, whose verb says only its object, never
are. तू beside a past verb may instead stand without the verb's -स (\`unmarked\`), never both left out.
\`nabu variants ../courses/mr --write\` adds them to the accept sets. Every row is REVIEW.

| phrase | the variants |
|---|---|
`;
const VARIANTS = [
  ["drop-mi", "*mi,dir>2:nsubj *ja,prs,m,1sg", "the ending says I"],
  ["drop-tumhi", "*tumhi,dir>2:nsubj *ja,pst,2pl", "the ending says you"],
  ["drop-to", "*to@Gender=Masc&Number=Sing,dir>2:nsubj *ja,pst,m,3sg", "the ending says he"],
  ["drop-transitive", "*mi,dir>3:nsubj *amba,dir.sg *kha,prs,m,1sg", "the ending says I, an object beside it"],
  ["drop-tu-object", "*tu,dir>3:nsubj *amba,dir.sg>3:obj *kha,pst,m,3sg,2sg.subj", "-स says you; beside तू it may be left out"],
  ["drop-tu-neutral", "*tu,dir>3:nsubj *mulga,obl.sg,la>3:obj *pah,pst,n,3sg,2sg.subj", "-स says you, the verb neutral"],
  ["keep-s-alone", "*amba,dir.sg>2:obj *kha,pst,m,3sg,2sg.subj", "without तू, only -स says you: it stays"],
  ["keep-i-object", "*mi,dir>3:nsubj *amba,dir.sg>3:obj *kha,pst,m,3sg", "the verb says the mango, not I"],
  ["keep-ha", "*ha@Gender=Masc&Number=Sing,dir>3:nsubj *rahul,dir.sg *as,prs,3sg", "this one: the proximal stays"],
  ["keep-ergative", "*to@Gender=Masc&Number=Sing,obl,ne>3:nsubj *pustak,dir.sg>3:obj *vac,pst,n,3sg", "the verb says the book, not who read it"],
  ["keep-noun", "*mulgi,dir.sg>2:nsubj *ye,pst,f,3sg", "a noun stays"],
] as const;
for (const [id, spec, why] of VARIANTS) {
  const words = parsePhrase(spec);
  const r = phraseVariants(lang.value, words, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ dropped: x.dropped, left: x.left, alike: x.alike, words: x.words.map((w) => ({ n: w.n, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-variants/mr/${id}`, op: "phrase-variants", args: { lang: "mr", words, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${spec}: ${why}.` });
  const made = realisePhrase(lang.value, words, { spellings: false });
  const self = made.ok ? spelled(made.value) : "✗";
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => spelled(x.words)).join("<br>");
  out += `| ${self}: ${why} | ${text} |\n`;
}

writeFileSync(`${ROOT}/docs/rules/mr-phrases.md`, out);
writeFileSync(
  `${ROOT}/conformance/realise-mr-phrases.json`,
  `${JSON.stringify(
    {
      $comment:
        "Marathi agreement across words: a subject marking its person and number (and a noun its gender) on its verb, a past transitive verb agreeing with its object, an adjective or possessive with its noun (`marks`, `agrees`), heads found by the merge (`find-heads`), and subjects left out (`phrase-variants`); docs/rules/mr-phrases.md, written with these by packages/core/scripts/mr-phrases.ts. Every form is REVIEW.",
      vectors,
    },
    null,
    1,
  )}\n`,
);
console.log(`${String(vectors.length)} vectors`);
