/** Rules in a lexicon (docs/rules-design.md): how an orthography spells a lexical form (stage 1) and realisation (stage 2). */
export { compileSpeller, spell, spelledAs, spellingKey, type Spelled, type SpelledAlternative, type Speller } from "./spell.ts";
export { allomorphAtom, allomorphPattern, atomInventory, compileLanguage, type Composite, type CompositeField, type CompositeFinding, mergeable, mergeFor, mergeOrder, paradigm, paradigmMerges, type ParadigmMerge, realise, realiseToken, stressFromEnd, tokenHosts, type CompiledLanguage, type Realisation, type RealiseError, type RealiseOptions, type Realised, type Step, type WrittenLexeme, type Morph } from "./realise.ts";
export { clausesOf, findHeads, frameFindings, phraseVariants, putsAt, realisePhrase, swapsAt, type Derived, type FoundHead, type FrameFinding, type FrameSlot, type HeadSearch, type PhraseError, type PhraseRealisedWord, type PhraseSwap, type PhraseVariant, type PhraseWord, type UnsettledHead } from "./phrase.ts";
export { glossLabel, type Labelled, type UnlabelledValue } from "./gloss-label.ts";
export { segmentSpelling } from "./segment.ts";
export { frameRoles, type RoleRule, type SlotRole, type ThetaRole } from "./roles.ts";
