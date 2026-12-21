// Fixture: invisible characters are escapes in source, never literal (CLAUDE.md, #499).
export const bad = [
  "کتاب‌ها", // expect: nabu/no-literal-invisibles
  `‏`, // expect: nabu/no-literal-invisibles
  "⁨x⁩", // expect: nabu/no-literal-invisibles, nabu/no-literal-invisibles
];
// a comment quoting می‌خواهم is no exception. expect: nabu/no-literal-invisibles
export const joiner = /‍/u; // expect: nabu/no-literal-invisibles

export const good = ["کتاب\u200cها", "\u200f", /\u200d/u];
