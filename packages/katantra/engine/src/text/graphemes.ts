/**
 * Extended grapheme clusters (UAX #29), from data the engine carries: `Intl.Segmenter` is missing in a bare JavaScript
 * runtime, and its answers follow the host's version of Unicode. Text is never indexed, cut or counted by code unit. No locale tailors
 * them, so one that is named changes nothing.
 */
import { splitGraphemes } from "../generated/segmenter.js";

export const graphemes = (text: string, _locale?: string): readonly string[] => [...splitGraphemes(text)];

export const graphemeCount = (text: string, _locale?: string): number => graphemes(text).length;
