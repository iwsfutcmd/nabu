/** The engine: opens a grammar file and runs it. No dependencies, no I/O, no clock, no locale data of the host's. */
export * from "./grammar.ts";
export { createHost, type Host, type Request } from "./host.ts";
export * from "./lexicon/accent.ts";
export * from "./lexicon/gloss-label.ts";
export * from "./lexicon/phrase.ts";
export * from "./lexicon/realise.ts";
export * from "./lexicon/roles.ts";
export * from "./lexicon/segment.ts";
export * from "./lexicon/spell.ts";
export * from "./project/reading.ts";
export { compileProjection, type Projection, type ReadingSoundProjection, type SoundComparison, type SoundPlace, type SoundReading, type SoundSite, type SpellingProjection } from "./project/sound.ts";
export { inForm, type WordForm } from "./form.ts";
export { err, ok, type Result } from "./result.ts";
export { caseFold, lowerCase, upperCase } from "./text/case.ts";
export { graphemeCount, graphemes } from "./text/graphemes.ts";
export { parseExemplarSet } from "./text/unicode-set.ts";
/** Every type of the schemas, and the ones a program names most. */
export type * as Schema from "./generated/schema.ts";
export type { GlossLabels, LanguageDeclaration, Lexeme, Lexicon, Notation, Orthography, ReadingScheme, UdFeatures } from "./generated/schema.ts";
