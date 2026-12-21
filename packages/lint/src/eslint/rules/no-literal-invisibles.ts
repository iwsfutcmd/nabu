/**
 * Invisible characters are written as escapes in source, never literally
 * (CLAUDE.md, #499): a literal ZWNJ, ZWJ, bidi control or soft hyphen is
 * invisible in review and diffs, so it is easy to add, lose or misplace. It
 * applies to the whole file: strings, templates, regular expressions and
 * comments alike. Write `\u200c` in a string and in a comment.
 *
 * Variation selectors are left alone: they belong to the character before.
 */
import { createRule } from "../create-rule.ts";

/** Format and bidi controls (the combining grapheme joiner outside the class: it combines), joiners and other default-ignorable characters that render as nothing. */
const INVISIBLE = /\u034F|[\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/gu;

const hex = (ch: string): string => (ch.codePointAt(0) ?? 0).toString(16).padStart(4, "0");

export default createRule<[], "invisible">({
  name: "no-literal-invisibles",
  meta: {
    type: "problem",
    docs: { description: "Disallow literal invisible characters in source; write them as escapes." },
    schema: [],
    messages: {
      invisible: "Literal U+{{code}} (invisible). Write it as `\\u{{lower}}` (CLAUDE.md: invisibles are escapes in source).",
    },
  },
  defaultOptions: [],
  create(context) {
    return {
      Program() {
        const { text } = context.sourceCode;
        for (const match of text.matchAll(INVISIBLE)) {
          const code = hex(match[0]);
          const start = context.sourceCode.getLocFromIndex(match.index);
          const end = context.sourceCode.getLocFromIndex(match.index + match[0].length);
          context.report({ loc: { start, end }, messageId: "invisible", data: { code: code.toLocaleUpperCase("en"), lower: code } });
        }
      },
    };
  },
});
