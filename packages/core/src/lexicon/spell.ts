/** What Katantra's speller needs to know of a Nabu profile, and how the grader keys a spelling. */
import type { Notation, OrthographyProfile } from "@nabu/schema";
import * as katantra from "katantra";
import type { CompiledProfile } from "../profile/compile.ts";
import type { Result } from "../result.ts";
import { orthographyOf } from "../profile/orthography.ts";

/**
 * A profile's `spell` statement compiled (`layer`: an annotation's, such as the marked text the voices read), with the
 * language's notation it is written in; or why it cannot be.
 */
export const compileSpeller = (profile: OrthographyProfile, notation: Notation, layer?: string): Result<katantra.Speller, readonly string[]> =>
  katantra.compileSpeller(orthographyOf(profile), notation, layer);

/**
 * How a spelling is compared with what the course writes: in the orthography, as the profile keys
 * a typed answer (its normalization: Arabizi's article written onto its noun is detached; case
 * folded; its ignored marks left aside: Arabic's shadda is the writer's choice); in a layer (the
 * marked text), exactly.
 */
export const spellingKey = (profile: CompiledProfile, layer?: string): ((text: string) => string) => {
  if (layer !== undefined) return (text) => text.normalize("NFC");
  return (text) => {
    const folded = profile.fold(profile.normalize(text.normalize("NFC")));
    return profile.marks?.policy === "ignore" ? profile.marks.strip(folded) : folded.normalize("NFC");
  };
};
