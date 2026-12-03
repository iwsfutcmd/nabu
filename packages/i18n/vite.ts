/**
 * A Vite plugin for the draft UI catalogs (src/catalog.ts, ADR 0070). They are imported dynamically with
 * `{ with: { type: "json" } }`, as Node needs; Vite's dev server serves the JSON as a JavaScript module but leaves the
 * attribute on the import, so the browser refuses the module ("Expected a JSON module script") and `?ui=ar&drafts=1`
 * never loads. The plugin takes the attribute off those imports in catalog.ts; Vite then imports the module it serves
 * (the build bundles them either way). The web app and Storybook use it.
 */
import type { Plugin } from "vite";

const CATALOG_SOURCE = /[\\/]packages[\\/]i18n[\\/]src[\\/]catalog\.ts$/u;
const ATTRIBUTE = /(import\(\s*"[^"]+\.json")\s*,\s*\{\s*with:\s*\{\s*type:\s*"json"\s*\}\s*\}\s*\)/gu;

export const draftCatalogs = (): Plugin => ({
  name: "nabu-draft-catalogs",
  enforce: "pre",
  transform(code, id) {
    if (!CATALOG_SOURCE.test(id.split("?")[0] ?? "")) return undefined;
    return { code: code.replace(ATTRIBUTE, "$1)"), map: null };
  },
});
