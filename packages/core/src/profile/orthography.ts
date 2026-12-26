/**
 * A profile as Katantra reads it (ADR 0191): what the orthography writes, with the texts over it as `layers`. The rest
 * of a profile (matching, input, fonts, layout) is Nabu's, and the engine passes over it.
 */
import type { OrthographyProfile } from "@nabu/schema";
import type { Orthography } from "katantra";

export const orthographyOf = (profile: OrthographyProfile): Orthography => {
  const { annotations, ...rest } = profile;
  return { ...rest, ...(annotations !== undefined && { layers: annotations }) };
};
