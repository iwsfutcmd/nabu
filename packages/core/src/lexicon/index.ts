/**
 * Rules in a lexicon (docs/rules-design.md): how an orthography spells a lexical form (stage 1) and realisation
 * (stage 2). Katantra runs them (packages/katantra, ADR 0191); what reads a Nabu profile is in ./spell.ts.
 */
export { spell, spelledAs, type Spelled, type SpelledAlternative, type Speller } from "katantra";
export { compileSpeller, spellingKey } from "./spell.ts";
export { allomorphAtom, allomorphPattern, atomInventory, compileLanguage, type Composite, type CompositeField, type CompositeFinding, mergeable, mergeFor, mergeOrder, paradigm, paradigmMerges, type ParadigmMerge, realise, realiseToken, stressFromEnd, tokenHosts, type CompiledLanguage, type Realisation, type RealiseError, type RealiseOptions, type Realised, type Step, type WrittenLexeme, type Morph } from "katantra";
export { clausesOf, findHeads, frameFindings, phraseVariants, putsAt, realisePhrase, swapsAt, type Derived, type FoundHead, type FrameFinding, type FrameSlot, type HeadSearch, type PhraseError, type PhraseRealisedWord, type PhraseSwap, type PhraseVariant, type PhraseWord, type UnsettledHead } from "katantra";
export { glossLabel, type Labelled, type UnlabelledValue } from "katantra";
export { segmentSpelling } from "katantra";
export { frameRoles, type RoleRule, type SlotRole, type ThetaRole } from "katantra";
