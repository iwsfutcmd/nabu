/**
 * Case mapping by a locale's own rules with no `Intl`: an engine that runs in a bare JavaScript runtime (QuickJS) has no
 * locale data, and one that has it may differ by version. The default mappings are the runtime's `toLowerCase` and
 * `toUpperCase` (Unicode's); the tailorings are SpecialCasing.txt's: Turkish and Azerbaijani i, Lithuanian's kept dot.
 */
const languageOf = (locale: string | undefined): string | undefined => locale?.split(/[-_]/u)[0]?.toLowerCase();

export const lowerCase = (text: string, locale?: string): string => {
  const language = languageOf(locale);
  if (language === "tr" || language === "az") {
    return text.replace(/I\u0307/gu, "i").replace(/\u0130/gu, "i").replace(/I/gu, "\u0131").toLowerCase();
  }
  if (language === "lt") {
    return text
      .replace(/\u00CC/gu, "i\u0307\u0300")
      .replace(/\u00CD/gu, "i\u0307\u0301")
      .replace(/\u0128/gu, "i\u0307\u0303")
      .replace(/([IJ\u012E])(?=\p{M}*[\u0300\u0301\u0303])/gu, (c) => `${c.toLowerCase()}\u0307`)
      .toLowerCase();
  }
  return text.toLowerCase();
};

/** Upper case, as a word's first letter takes it: a Greek capital keeps its accent (it loses it only in a word all in capitals). */
export const upperCase = (text: string, locale?: string): string => {
  const language = languageOf(locale);
  if (language === "tr" || language === "az") return text.replace(/i/gu, "\u0130").toUpperCase();
  if (language === "lt") return text.replace(/([ij\u012F])\u0307/gu, "$1").toUpperCase();
  return text.toUpperCase();
};

/** What lowercasing alone leaves apart: Greek's final sigma, the capital sharp s. */
const FOLDS: readonly (readonly [RegExp, string])[] = [
  [/\u03C2/gu, "\u03C3"],
  [/\u1E9E/gu, "\u00DF"],
];
/** Anything case mapping or the folds could change. Han, Arabic, Hebrew... text has none. */
const FOLDABLE = /[\p{Lu}\p{Lt}\u03C2\u1E9E]/u;

/** Text folded for comparison, NFC. */
export const caseFold = (text: string, locale: string): string => {
  if (!FOLDABLE.test(text)) return text.normalize("NFC");
  let out = lowerCase(text.normalize("NFC"), locale);
  for (const [from, to] of FOLDS) out = out.replace(from, to);
  return out.normalize("NFC");
};
