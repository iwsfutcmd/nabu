/**
 * Rules in a lexicon (docs/rules-design.md): how an orthography spells a lexical form (stage 1) and realisation
 * (stage 2). Katantra runs them (packages/katantra, ADR 0191); what reads a Nabu profile is in ./spell.ts.
 */
export { spell, spelledAs, type Spelled, type SpelledAlternative, type Speller } from "katantra";
export { compileSpeller, spellingKey } from "./spell.ts";
export { allomorphAtom, allomorphPattern, atomInventory, compileLanguage, type Composite, type CompositeField, type CompositeFinding, mergeable, mergeFor, mergeOrder, paradigm, paradigmMerges, type ParadigmMerge, realise, realiseToken, registersOf, stressFromEnd, tokenHosts, type CompiledLanguage, type Realisation, type RealiseError, type RealiseOptions, type Realised, type Step, type WrittenLexeme, type Morph } from "katantra";
export { clausesOf, disagreements, findHeads, frameFindings, phraseVariants, putsAt, realisePhrase, swapsAt, type Derived, type Disagreement, type FoundHead, type FrameFinding, type FrameSlot, type HeadSearch, type PhraseError, type PhraseRealisedWord, type PhraseSwap, type PhraseVariant, type PhraseWord, type Said, type UnsettledHead } from "katantra";
export { phraseAtoms, type PhraseAtom, placeHeads, type OpenHead, type PlacedHead, type PlacedHeads } from "katantra";
export { glossLabel, type Labelled, type UnlabelledValue } from "katantra";
export { segmentSpelling } from "katantra";
export { FORMAT, openGrammar, type CompleteWord, type Grammar, type GrammarFile } from "katantra";
export { openBody, type Body, type Scribe, type Sentence, type SentenceToken, type SentenceVariant, type SwapAsk, type SwappedSentence, type Swaps, type Unwritten } from "katantra";
export { compileRewrite, compileSchemeRewrite, type Rewrite, type Rewriter, type RewriteTo } from "katantra";
export { compileWriting, leaning, type BesideWord, type BesideWritten, type SentenceWord, type Writer, type WrittenSentence } from "katantra";
export { frameRoles, type RoleRule, type SlotRole, type ThetaRole } from "katantra";
