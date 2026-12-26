/**
 * Slovak phrases (merging across words: packages/katantra/languages/sk's `phrase`, one merge, ADR 0158 carried to phrases): a subject marks
 * its person and number on its verb, and in the past its gender and number; a demonstrative, a possessive, an adjective
 * and two, three, four take their noun's gender, animacy, number and case; a preposition governs its noun's case. Writes
 * the tables a reviewer reads, docs/rules/sk-phrases.md, and the vectors that pin them, conformance/realise-sk-phrases.json.
 * Run from packages/core after changing the rules (and after a reviewer has checked the change):
 *   node scripts/sk-phrases.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import type { LanguageDeclaration, Lexicon, OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import { compileLanguage, compileSpeller, findHeads, phraseVariants, realisePhrase, spell, swapsAt, type PhraseRealisedWord, type PhraseWord } from "../src/lexicon/index.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const declared = parse(readFileSync(`${ROOT}/packages/katantra/languages/sk/language.yaml`, "utf8")) as LanguageDeclaration;
const lexicon = parse(readFileSync(`${ROOT}/packages/katantra/languages/sk/lexemes.yaml`, "utf8")) as Lexicon;
const profile = parse(readFileSync(`${ROOT}/profiles/sk-Latn.standard.yaml`, "utf8")) as OrthographyProfile;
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
    // A lexeme's chosen values after @ (on@Number=Sing), as a token states them.
    const lexemes = body.split(",").map((part) => {
      const [id = "", chosen] = part.split("@");
      const feats = chosen === undefined ? undefined : Object.fromEntries(chosen.split(";").map((kv) => kv.split("=") as [string, string]));
      const lexeme = `lexeme:${id.replace(/^\*/u, "")}`;
      return { lexeme, ...(id.startsWith("*") && { base: true }), ...(feats !== undefined && { feats }) };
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
const spelled = (words: readonly PhraseRealisedWord[]): string => `<bdi lang="sk">${words.map((w) => spell(latn.value, w.realisation.form).spelling).join(" ")}</bdi>`;

/** A phrase realised and spelled, pinned as a vector under `id`; an error as ✗ and its kind. */
const phrase = (id: string, spec: string): { text: string; words?: readonly PhraseRealisedWord[] } => {
  const words = parsePhrase(spec);
  const r = realisePhrase(lang.value, words);
  const args = { lang: "sk", words };
  if (!r.ok) {
    vectors.push({ id: `realise/sk/phrase/${id}`, op: "realise-phrase", args, expected: { ok: false, error: r.error }, note: `${spec}: ${r.error.kind}.` });
    const e = r.error.kind === "word" ? r.error.error : r.error;
    const what = [e.kind, "feature" in e ? e.feature : undefined, "lexemes" in e ? `(${e.lexemes.map(short).join(", ")})` : undefined, "lexeme" in e ? short(e.lexeme) : undefined, "at" in e ? `(at ${String(e.at)})` : undefined, "missing" in e ? e.missing.join(" ") : undefined];
    return { text: `✗ ${what.filter((x) => x !== undefined).join(" ")}` };
  }
  const text = spelled(r.value);
  vectors.push({
    id: `realise/sk/phrase/${id}`,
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
  ["*ja,nom", "ja", "I"],
  ["*ty,nom", "ty", "you (one, familiar)"],
  ["*on@Number=Sing;Animacy=Anim,nom", "on", "he"],
  ["*ona@Number=Sing,nom", "ona", "she"],
  ["*ono,nom", "ono", "it"],
  ["*my,nom", "my", "we"],
  ["*vy,nom", "vy", "you (several, or polite)"],
  ["*ona@Number=Plur,nom", "ony", "they (women, or things)"],
  ["*on@Number=Plur;Animacy=Anim,nom", "oni", "they (men, or people)"],
  ["*brat,nom.sg", "brat", "the brother"],
  ["*sestra,nom.sg", "sestra", "the sister"],
  ["*mesto,nom.sg", "mesto", "the town"],
  ["*brat,nom.pl", "bratia", "the brothers"],
  ["*lucka,nom.sg", "Lucka", "Lucka"],
] as const;
const HEADS = [
  ["byt", "som, si, je: byť (to be)", "*byť,pres,1sg"],
  ["robit", "robím, robíš, robí: a regular verb", "*robiť,pres,1sg"],
  ["past", "robil, robila, robilo, robili: the past, by gender and number", "*robiť,pst.m"],
  ["past-f", "robila: the past written for a woman (ja and ty keep the gender the speaker gives)", "*robiť,pst.f"],
] as const;

/** The past auxiliary's ending for the persons that have one (ADR 0188). */
const AUX: Readonly<Record<string, string>> = { ja: "1sg", ty: "2sg", my: "1pl", vy: "2pl" };

let out = `# sk phrases: agreement and government across words (generated)
Written by packages/core/scripts/sk-phrases.ts from packages/katantra/languages/sk and profiles/sk-Latn.standard.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's \`head\` and \`rel\`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's \`on\` in language.yaml's
\`phrase\`. Every ruling here is REVIEW (drafted 2026-12-18, #85, from Mistrík 1988), for a native reviewer.

- A subject (\`nsubj\`) is nominative (\`as\`) and has its person and number marked on its verb (\`marks\`), and in the past
  (the -l form) its gender and number: the verb takes them, by \`mergeFor\`, in place of the ending it was given. A noun or
  a name heads a third person's phrase (\`realises: {Person: '3'}\`). It stands before or after its verb, so its side is
  not stated. The personal pronouns store their person (ja, my 1; ty, vy 2; on, ona, ono 3), as fa's do. In the past
  a first or second person has its auxiliary (som, si, sme, ste), a word of its own that agrees with it (below).
- In a copular sentence the subject depends on the copula (byť), whose ending says its person, where UD would hang it on
  the predicate: a departure, as fa's and bar's.
- A demonstrative or possessive (\`det\`), an adjective (\`amod\`) and dva, tri, štyri (\`nummod\`) before their noun take
  its gender, number and case, and a masculine's animacy (\`agrees\`). From five on, a numeral governs the genitive plural
  and does not change: no agreement is stated for it.
- A preposition (\`case\`) governs its noun's case: its own \`Case\` (UD's convention for a preposition), which its noun's
  phrase must have (\`agrees\`). v, na, o, po and medzi, nad, pod, pred, za store two (where, and where to or when); a word
  fits any value its base stores.
- A focus particle (aj, ani, i: \`advmod\`) stands before the word it is about. It marks nothing, so its tokens state it.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: \`#/sk/sk-Latn/standard/phrases/w=*ja,nom>2:nsubj *robiť,pres,1sg\` (words apart by spaces, each
its lexemes apart by commas, the base marked *, then \`>head:rel\`).
`;
for (const [key, title, head] of HEADS) {
  out += `\n## ${title}\n\n| subject | | the phrase | the verb |\n|---|---|---|---|\n`;
  for (const [s, word, gloss] of SUBJECTS) {
    const aux = key.startsWith("past") ? AUX[word] : undefined;
    const r = phrase(`${key}/${word}`, aux === undefined ? `${s}>2:nsubj ${head}` : `${s}>3:nsubj *byť,pres,${aux}>3:aux ${head}`);
    out += `| ${word} | ${gloss} | ${r.text} | ${how(r.words?.at(-1))} |\n`;
  }
}

out += `\n## The noun phrase: the demonstrative and the adjective take the noun's values\n\nEach is given bare: the merge finds its gender, animacy, number and case.\n\n| noun | case | the phrase | the demonstrative | the adjective |\n|---|---|---|---|---|\n`;
const NOUNS = [
  ["brat", "sg", "brat, brother (masculine, animate)"],
  ["dom", "sg", "dom, house (masculine, inanimate)"],
  ["izba", "sg", "izba, room (feminine)"],
  ["mesto", "sg", "mesto, town (neuter)"],
  ["brat", "pl", "bratia, brothers"],
  ["dom", "pl", "domy, houses"],
  ["izba", "pl", "izby, rooms"],
] as const;
for (const [noun, number, gloss] of NOUNS) {
  for (const c of ["nom", "gen", "dat", "acc", "loc", "ins"] as const) {
    const r = phrase(`np/${noun}/${number}/${c}`, `ten>3:det nový>3:amod *${noun},${c}.${number}`);
    out += `| ${gloss} | ${c} | ${r.text} | ${how(r.words?.[0])} | ${how(r.words?.[1])} |\n`;
  }
}

out += `\n## Possessives and numerals\n\n| | the phrase | the first word |\n|---|---|---|\n`;
const OTHERS = [
  ["moj-brat-pl", "môj>2:det *brat,nom.pl", "môj before men: moji"],
  ["moj-dom-loc", "môj>2:det *dom,loc.sg", "môj in the locative"],
  ["nas-izba-ins", "náš>2:det *izba,ins.sg", "náš before a feminine, instrumental"],
  ["dva-dom", "dva>2:nummod *dom,nom.pl", "dva before things"],
  ["dva-brat", "dva>2:nummod *brat,nom.pl", "dva before men: dvaja"],
  ["dva-izba", "dva>2:nummod *izba,nom.pl", "dva before a feminine: dve"],
  ["dva-tyzden-ins", "dva>2:nummod *týždeň,ins.pl", "dva in the instrumental (pred dvoma týždňami)"],
] as const;
for (const [key, spec, why] of OTHERS) {
  const r = phrase(`np/${key}`, spec);
  out += `| ${why} | ${r.text} | ${how(r.words?.[0])} |\n`;
}

out += `\n## Prepositions govern the case\n\n| preposition | governs | the phrase |\n|---|---|---|\n`;
const GOVERNED = [
  ["bez", "genitive", "gen", "cukor"],
  ["do", "genitive", "gen", "mesto"],
  ["k", "dative", "dat", "brat"],
  ["pre", "accusative", "acc", "brat"],
  ["o", "locative", "loc", "dom"],
  ["s", "instrumental", "ins", "brat"],
  ["v", "locative (where)", "loc", "izba"],
  ["v", "accusative (when)", "acc", "sobota"],
  ["na", "locative (where)", "loc", "námestie"],
  ["na", "accusative (where to)", "acc", "námestie"],
  ["pred", "instrumental (where)", "ins", "dom"],
] as const;
for (const [p, governs, c, noun] of GOVERNED) {
  const r = phrase(`case/${p}/${c}`, `${p}>2:case *${noun},${c}.sg`);
  out += `| ${p} | ${governs} | ${r.text} |\n`;
}

out += `\n## What the rules refuse\n\n| | |\n|---|---|\n`;
const refused = [
  ["s-gen", "s>2:case *brat,gen.sg", "s with a genitive: s governs the instrumental."],
  ["do-acc", "do>2:case *mesto,acc.sg", "do with an accusative: do governs the genitive."],
  ["gender", "*ten,fem,nom.sg>2:det *dom,nom.sg", "A feminine demonstrative before a masculine noun: it takes its noun's gender."],
  ["animacy", "*nový,masc,anim,nom.pl>2:amod *dom,nom.pl", "An animate adjective before a thing: it takes its noun's animacy."],
  ["number", "*ten,masc,inan,nom.sg>2:det *dom,nom.pl", "A singular demonstrative before a plural noun."],
  ["subject-case", "*ja,acc>2:nsubj *robiť,pres,1sg", "A subject in the accusative: a subject is nominative."],
  ["two-subjects", "*ja,nom>3:nsubj *ty,nom>3:nsubj *robiť,pres,1sg", "Two subjects marking two persons on one verb: the person is marked twice."],
] as const;
for (const [key, spec, why] of refused) out += `| ${phrase(`refused/${key}`, spec).text} | ${why} |\n`;

out += `
## A noun said of the subject, and a subject swapped

A noun said of the subject after byť is stated on its token (\`xcomp\` of byť) and takes its subject's number
(\`agrees: [Number]\`): *my sme bratia*. A group noun (language.yaml's semantic class \`group\`: rodina, tím) keeps its own number
(\`notSemantic: group\` on the agreeing host; another host for the class agrees in nothing): *my sme rodina*. The owner's
ruling on #453 (2026-12-20). Written so, a singular after a plural subject is refused, so the compiler catches the slip.
The number is read off the subject itself (\`controller: nsubj\`, ADR 0187), never off byť: a vy addressing one person
politely (\`Polite: Form\`, chosen on its token) takes a plural verb and a singular or plural noun (*vy ste brat*; Naughton
2012 pp. 7, 133, 150), a plain vy a plural one. With no subject, byť stands for it (*ste bratia*).
A subject swapped (core \`swapsAt\`, ADR 0171) remakes its verb and what agrees with the phrase that changed: the noun's
number is taken away and found again (#318), but a group noun's is its own.

| | the phrase |
|---|---|
`;
const PREDICATES = [
  ["my-bratia", "*my,nom>2:nsubj *byť,pres,1pl *brat,nom.pl>2:xcomp", "a plural subject, a plural noun"],
  ["my-rodina", "*my,nom>2:nsubj *byť,pres,1pl *rodina,nom.sg>2:xcomp", "a group noun keeps its own number"],
  ["my-tim", "*my,nom>2:nsubj *byť,pres,1pl *tím,nom.sg>2:xcomp", "tím, a group noun"],
  ["refused/my-brat", "*my,nom>2:nsubj *byť,pres,1pl *brat,nom.sg>2:xcomp", "refused: a singular noun said of a plural subject"],
  ["vy-polite-brat", "*vy@Polite=Form,nom>2:nsubj *byť,pres,2pl *brat,nom.sg>2:xcomp", "a polite vy (one person): a singular noun"],
  ["vy-polite-bratia", "*vy@Polite=Form,nom>2:nsubj *byť,pres,2pl *brat,nom.pl>2:xcomp", "a polite vy: a plural noun too"],
  ["vy-bratia", "*vy,nom>2:nsubj *byť,pres,2pl *brat,nom.pl>2:xcomp", "a plain vy (several people): a plural noun"],
  ["refused/vy-brat", "*vy,nom>2:nsubj *byť,pres,2pl *brat,nom.sg>2:xcomp", "refused: a plain vy with a singular noun"],
  ["ste-bratia", "*byť,pres,2pl *brat,nom.pl>1:xcomp", "no subject: the noun reads byť's number"],
  ["refused/ste-brat", "*byť,pres,2pl *brat,nom.sg>1:xcomp", "refused: no subject, byť's plural, a singular noun"],
] as const;
for (const [key, spec, why] of PREDICATES) out += `| ${why} | ${phrase(`predicate/${key}`, spec).text} |\n`;
out += `\n| sentence | the swaps |\n|---|---|\n`;
const SWAPPED = [
  ["ja-brat", "*ja,nom>2:nsubj *byť,pres,1sg *brat,nom.sg>2:xcomp", "ja som brat: the noun takes the new subject's number"],
  ["ja-rodina", "*ja,nom>2:nsubj *byť,pres,1sg *rodina,nom.sg>2:xcomp", "ja som rodina: a group noun keeps its own"],
  ["ty-brat", "*ty,nom>2:nsubj *byť,pres,2sg *brat,nom.sg>2:xcomp", "ty si brat: vy remakes bratia, a polite vy keeps brat"],
  ["on-tu", "*on@Number=Sing;Animacy=Anim,nom>2:nsubj *byť,pres,3sg", "on je: ja, ty, my and vy choose no number or animacy, so on's stay behind (#509)"],
  ["oni-tu", "*on@Number=Plur;Animacy=Anim,nom>2:nsubj *byť,pres,3pl", "oni sú: ona chooses its number too, so it is ony"],
] as const;
const swaps = (id: string, spec: string, why: string): string => {
  const words = parsePhrase(spec);
  const r = swapsAt(lang.value, words, 1, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ lexeme: x.lexeme, ...(x.chosen !== undefined && { chosen: x.chosen }), words: x.words.map((w) => ({ n: w.n, added: w.added, removed: w.removed, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-swaps/sk/${id}`, op: "phrase-swaps", args: { lang: "sk", words, n: 1, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${spec}: ${why}.` });
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.map((x) => `${spelled(x.words)}${x.chosen === undefined ? "" : ` (${Object.entries(x.chosen).map(([f, v]) => `${f}=${v}`).join(", ")})`}`).join("<br>");
  return `| ${why} | ${text} |\n`;
};
for (const [id, spec, why] of SWAPPED) out += swaps(id, spec, why);

out += `
## The past auxiliary

A first or second person's past has its auxiliary (som, si, sme, ste), a third person's none (*ja som bola*, *ona bola*):
the auxiliary's role reads its verb's tense and the subject's person (\`controller: nsubj\`), agrees with the subject, and is
\`required\` there (ADR 0188, REVIEW). With no subject written it stands as its ending says (*bola som*).

| what | the phrase |
|---|---|
`;
const AUXILIARY = [
  ["ja-som-bola", "*ja,nom>3:nsubj *byť,pres,1sg>3:aux *byť,pst.f", "the first person with its auxiliary"],
  ["bola-som", "*byť,pst.f *byť,pres,1sg>1:aux", "no subject written: the auxiliary says it"],
  ["ona-bola", "*ona,nom>2:nsubj *byť,pst.f", "a third person, none"],
  ["lucka-citala", "*lucka,nom.sg>2:nsubj *čítať,pst.f", "a name, none"],
  ["vocative", "*lucka,nom.sg>3:vocative *byť,pres,2sg>3:aux *byť,pst.f", "someone addressed is no subject"],
  ["refused/ja-bola", "*ja,nom>2:nsubj *byť,pst.f", "refused: a first person without it"],
  ["refused/ona-som-bola", "*ona,nom>3:nsubj *byť,pres,1sg>3:aux *byť,pst.f", "refused: a third person with one"],
  ["refused/ja-si-bola", "*ja,nom>3:nsubj *byť,pres,2sg>3:aux *byť,pst.f", "refused: another person's"],
] as const;
for (const [key, spec, why] of AUXILIARY) out += `| ${why} | ${phrase(`auxiliary/${key}`, spec).text} |\n`;
out += `\n| sentence | the swaps |\n|---|---|\n${swaps("ja-som-bola", "*ja,nom>3:nsubj *byť,pres,1sg>3:aux *byť,pst.f", "ja som bola: the auxiliary is the new subject's; never a third person's")}${swaps("ona-bola", "*ona,nom>2:nsubj *byť,pst.f", "ona bola: only a third person, which has none")}`;

out += `
## Heads found by the merge

A course's tokens may state no head: core \`findHeads\` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's \`on\` only where the two, merged, are what the sentence writes and the head marks a value
the word decides: its person and number, never one its part of speech brings of itself (a noun's third person). So a
pronoun subject is found; a demonstrative, an adjective or a preposition is not (agreement proves no head), and a sentence
that needs one states it. A subject two verbs would take (*My ideme na vandrovku; poď, budeme traja*) is stated on its
token in the source (\`n\`, \`head\`, \`rel\`), to the first verb; so is a particle's word (*ani ja*). Of two nominatives
on either side of byť a name is described, the subject, else the first, and the other is said of it (*Marta je Poľka*;
language.yaml \`predication\`, ADR 0190); two joined (\`joined\`: neither is the subject alone) or compared stay unsettled. A word two verbs would take is the
subject of its own clause's (language.yaml \`clause\`: what ale or a subordinator ends), and the search tells the other
(\`across\`, #472). Each row is a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
`;
const FOUND = [
  ["s.u01.15", "*ja,nom *sa,acc *volať-sa,pres,1sg *dominik,nom.sg", "the verb's ending marks its subject"],
  ["s.cf04.1", "*ja,nom *čítať,pres,1sg", "a regular verb"],
  ["s.u02.11", "*rozumieť,pres,1sg *ja,nom neg,*hovoriť,pres,1sg", "a subject two verbs could take: unsettled"],
  ["s.u02.9", "*marta,nom.sg *byť,pres,3sg *poľka,nom.sg", "two nominatives beside byť: the name is described"],
  ["name-after-byť", "*brat,nom.sg *byť,pres,3sg *rudo,nom.sg", "the name after the verb (Brat je Rudo): still the one described"],
  ["s.u18.3", "*liam,nom.sg *byť,pres,3sg než *samko,nom.sg", "one compared, after než: unsettled"],
  ["s.cv04.73", "*mama,nom.sg *piť,pres,3sg *víno,acc.sg ale *otec,nom.sg *piť,pres,3sg *mlieko,acc.sg", "ale between two clauses: each verb its own subject (#472)"],
  ["s.cv08.64", "*lucka,nom.sg *byť,pres,3sg doma lebo *pršať,pres,3sg", "lebo ends the first clause: Lucka is je's (#472)"],
] as const;
for (const [id, spec, why] of FOUND) {
  const words = parsePhrase(spec);
  const r = findHeads(lang.value, words, { spellings: false });
  vectors.push({ id: `find-heads/sk/${id}`, op: "find-heads", args: { lang: "sk", words, spellings: false }, expected: r.ok ? { ok: true, value: r.value } : { ok: false, error: r.error }, note: `${id}: ${why}.` });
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
\`phraseVariants\`, language.yaml \`drop\`), and the one merge makes each variant. A Slovak subject pronoun is usually left
out, the verb's ending saying who (Mistrík p. 54): \`drop\`, in every person (an English "he" or "she" is what the
ending and the context say; the past's ending keeps the gender). Two exceptions, both general mechanisms:
- \`notBefore: [{Reflex: 'Yes'}, {Mood: Cnd}, {Variant: Short}, {rel: aux}]\`: never where the reflexive sa or si, the
  conditional's by, a short pronoun (mi, ti, ma, ťa, mu, ho, ju: \`Variant: Short\`, UD's, #484) or the past auxiliary
  som, si, sme, ste comes next. Clitics stand second; left first, they would open the clause (*Ja sa volám Dominik* takes
  *Volám sa Dominik*, written by its author, never *Sa volám Dominik*; *On by chcel ísť*, never *By chcel ísť*; *Ja ti
  dám*, never *Ti dám*). The past auxiliary has the copula's values, and the copula may open a clause (*Som doma*), so
  the entry names its relation instead: its token states \`rel: aux\` (UD's) on the -l form (*Ja som robil*, never *Som
  robil*; the subject left out, the author writes *Robil som*), #251.
- A word another word depends on is never left out (core, every language): *ani ja*, *i ja* (me neither, me too) keep
  their pronoun; *ani nechcem* means "I don't even want".
A noun subject is never left out. \`nabu variants ../courses/sk --write\` adds the variants to the accept sets.

| phrase | the variants |
|---|---|
`;
const VARIANTS = [
  ["ja", "*ja,nom>2:nsubj *byť,pres,1sg", "ja: left out"],
  ["on", "*on@Number=Sing;Animacy=Anim,nom>2:nsubj *robiť,pres,3sg", "on: left out"],
  ["ona-past", "*ona@Number=Sing,nom>2:nsubj *robiť,pst.f", "ona in the past: left out, the -la keeps her gender"],
  ["ja-sa", "*ja,nom>3:nsubj *sa,acc *volať-sa,pres,1sg", "ja before sa: stays"],
  ["on-by", "*on@Number=Sing;Animacy=Anim,nom>3:nsubj *by,cnd *chcieť,pst.m", "on before by: stays"],
  ["ja-ti", "*ja,nom>3:nsubj *ty@Variant=Short,dat *dať,pres,1sg", "ja before a short pronoun: stays"],
  ["ja-som-past", "*ja,nom>3:nsubj *byť,pres,1sg>3:aux *robiť,pst.m", "ja before the past auxiliary: stays"],
  ["my-sme-past", "*my,nom>3:nsubj *byť,pres,1pl>3:aux *robiť,pst.pl", "my before the past auxiliary: stays"],
  ["ja-som-cop", "*ja,nom>2:nsubj *byť,pres,1sg doma", "ja before the copula: left out"],
  ["ani-ja", "ani>2:advmod *ja,nom>3:nsubj neg,*chcieť,pres,1sg", "ani ja: stays"],
  ["noun", "*brat,nom.sg>2:nsubj *robiť,pres,3sg", "a noun: stays"],
  ["vy-polite-brat", "*vy@Polite=Form,nom>2:nsubj *byť,pres,2pl *brat,nom.sg>2:xcomp", "a polite vy with a singular noun: left out, the noun kept (ADR 0187)"],
  ["vy-bratia", "*vy,nom>2:nsubj *byť,pres,2pl *brat,nom.pl>2:xcomp", "a plain vy with a plural noun: left out"],
] as const;
for (const [id, spec, why] of VARIANTS) {
  const words = parsePhrase(spec);
  const r = phraseVariants(lang.value, words, { spellings: false });
  const shown = r.ok ? r.value.map((x) => ({ dropped: x.dropped, left: x.left, alike: x.alike, words: x.words.map((w) => ({ n: w.n, realisation: { form: w.realisation.form } })) })) : [];
  vectors.push({ id: `phrase-variants/sk/${id}`, op: "phrase-variants", args: { lang: "sk", words, spellings: false }, expected: r.ok ? { ok: true, value: shown } : { ok: false, error: r.error }, note: `${spec}: ${why}.` });
  const made = realisePhrase(lang.value, words, { spellings: false });
  const self = made.ok ? spelled(made.value) : "✗";
  const text = !r.ok ? `✗ ${r.error.kind}` : r.value.length === 0 ? "none" : r.value.map((x) => spelled(x.words)).join("<br>");
  out += `| ${self}: ${why} | ${text} |\n`;
}

writeFileSync(`${ROOT}/docs/rules/sk-phrases.md`, out);
writeFileSync(
  `${ROOT}/conformance/realise-sk-phrases.json`,
  `${JSON.stringify(
    {
      $comment:
        "Slovak subjects marking their person and number (and in the past their gender) on their verb, demonstratives, possessives, adjectives and dva agreeing with their noun, prepositions governing its case (merging across words: `marks`, `agrees`, `as`), a noun said of the subject taking its number unless it is a group noun (`notSemantic`), a subject swapped remaking it (`phrase-swaps`), heads found by the merge (`find-heads`), and the subject pronoun left out but before sa, si, by, a short pronoun or the past auxiliary (`rel: aux`) or where a particle is about it (`phrase-variants`, `drop` with `notBefore`); docs/rules/sk-phrases.md, written with these by packages/core/scripts/sk-phrases.ts. Every form is REVIEW.",
      vectors,
    },
    null,
    1,
  )}\n`,
);
console.log(`${String(vectors.length)} vectors`);
