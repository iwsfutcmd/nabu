/**
 * The rules explorer (debug mode), on fixed courses whatever the toolbar's target, frozen (src/data/frozen,
 * #403: no content change may move these baselines), with the lexicon's own files and the course's profiles as
 * they were frozen (read at build time: the app gets the live files from lexicon-source/ beside it): apc's shereb merged with the 2fs present's lexemes and the
 * 1sg object suffix (what they bring, the rewrites, three spellings with Arabizi's free alternatives, how
 * the course writes it, its paradigm); a word with a listed form (grc οἶδα's participle εἰδώς); nothing picked
 * yet; and tok, whose sitelen pona states no spelling. Each story keeps its own request, as the page
 * keeps it in its address.
 */
import { isLexiconSource, type ExploreRequest, type LexiconSource } from "@nabu/core/lesson";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type JSX } from "react";
import { parse } from "yaml";
import apcLanguage from "./frozen/lexicons/apc/language.yaml?raw";
import apcLexemes from "./frozen/lexicons/apc/lexemes.yaml?raw";
import grcLanguage from "./frozen/lexicons/grc/language.yaml?raw";
import grcLexemes from "./frozen/lexicons/grc/lexemes.yaml?raw";
import tokLanguage from "./frozen/lexicons/tok/language.yaml?raw";
import tokLexemes from "./frozen/lexicons/tok/lexemes.yaml?raw";
import apcArab from "./frozen/profiles/apc-Arab.standard.yaml?raw";
import apcLatn from "./frozen/profiles/apc-Latn.arabizi.yaml?raw";
import grcGrek from "./frozen/profiles/grc-Grek.polytonic.yaml?raw";
import tokLatn from "./frozen/profiles/tok-Latn.standard.yaml?raw";
import tokQaap from "./frozen/profiles/tok-Qaap.sitelen-pona.yaml?raw";
import { CourseUiProvider } from "../context.tsx";
import { fetchCourse, type LoadedCourse } from "../player/load.ts";
import { FROZEN } from "./frozen.ts";
import { RulesExplorer } from "./RulesExplorer.tsx";

const meta = {
  title: "Data/Rules explorer",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** A course's lexicon source, as lexicon-source.ts serves it: its two files and its profiles, parsed. */
const sourceOf = (lexemes: string, language: string, profiles: Readonly<Record<string, string>>): LexiconSource => {
  const source: unknown = { lexemes: parse(lexemes) as unknown, language: parse(language) as unknown, profiles: Object.fromEntries(Object.entries(profiles).map(([id, text]) => [id, parse(text) as unknown])) };
  if (!isLexiconSource(source)) throw new Error("not a lexicon");
  return source;
};

const SOURCES: Readonly<Record<string, () => LexiconSource>> = {
  apc: () => sourceOf(apcLexemes, apcLanguage, { "apc-Arab/standard": apcArab, "apc-Latn/arabizi": apcLatn }),
  grc: () => sourceOf(grcLexemes, grcLanguage, { "grc-Grek/polytonic": grcGrek }),
  tok: () => sourceOf(tokLexemes, tokLanguage, { "tok-Latn/standard": tokLatn, "tok-Qaap/sitelen-pona": tokQaap }),
};

const Explorer = ({ loaded, source, start }: { loaded: LoadedCourse; source: LexiconSource; start: ExploreRequest | undefined }): JSX.Element => {
  const [request, setRequest] = useState(start);
  return (
    <CourseUiProvider course={loaded.course}>
      <RulesExplorer course={loaded.course} source={source} request={request} onRequest={setRequest} />
    </CourseUiProvider>
  );
};

const explorerStory = (id: string, orthography: string, start: ExploreRequest | undefined): Story => ({
  loaders: [async () => ({ rulesCourse: await fetchCourse(FROZEN, id, orthography) })],
  render: (_args, { loaded }) => <Explorer loaded={loaded["rulesCourse"] as LoadedCourse} source={(SOURCES[id] ?? (() => ({ lexemes: { lexemes: [] } })))()} start={start} />,
});

const DEFAULTS = { blocking: true, pinned: true, spellings: false } as const;

/**
 * apc's shereb merged with the present's lexemes (b-, t-, -i: you, a woman) and -ni written after them (ADR 0158):
 * what they bring, the rewrites taken, three spellings, Arabizi's free alternatives.
 */
export const Realised: Story = explorerStory("apc", "apc-Arab/standard", {
  base: "lexeme:shereb",
  feats: {},
  before: [{ lexeme: "lexeme:ind" }, { lexeme: "lexeme:impf-2" }],
  after: [{ lexeme: "lexeme:fs.verb" }, { lexeme: "lexeme:obj-1sg" }],
  ...DEFAULTS,
});

/** grc's οἶδα "know" as a participle: a listed form (εἰδώς) stands for the merged word, not what the lexemes give. */
export const Listed: Story = explorerStory("grc", "grc-Grek/polytonic", { base: "lexeme:oida", feats: {}, before: [], after: [{ lexeme: "lexeme:ptcp" }, { lexeme: "lexeme:masc" }, { lexeme: "lexeme:nom.sg" }], ...DEFAULTS });

/** Nothing picked yet: the search for a base. */
export const Empty: Story = explorerStory("apc", "apc-Arab/standard", undefined);

/** tok's moku: no rules, a form given as it is; sitelen pona states no spelling (a logograph is lexical). */
export const Unspelled: Story = explorerStory("tok", "tok-Latn/standard", { base: "lexeme:moku", feats: {}, before: [], after: [], ...DEFAULTS });
