/**
 * Where the debug pages' stories load their frozen courses (src/data/frozen, #403; scripts/freeze-data.ts),
 * ending in "/": .storybook/main.ts serves src/data/frozen/bundles there, beside Storybook's own files (on
 * Pages too).
 */
export const FROZEN = "frozen/";
