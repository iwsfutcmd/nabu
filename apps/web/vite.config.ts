import react from "@vitejs/plugin-react";
import { draftCatalogs } from "@nabu/i18n/vite";
import { defineConfig } from "vite";
import { audioCheck } from "./audio-check.ts";
import { lexiconSource } from "./lexicon-source.ts";
import { catalogs } from "./vite-catalogs.ts";
import { eventSchema } from "./vite-event-schema.ts";
import { courses } from "./vite-courses.ts";
import { manifest } from "./vite-manifest.ts";
import { serviceWorker } from "./vite-sw.ts";

/**
 * This build of the app (`__NABU_BUILD__`): NABU_BUILD where the deployment names it, else when it
 * was built. After an update the app sends once more what the server rejected before (D10).
 */
const build = process.env["NABU_BUILD"] ?? new Date().toISOString();

/**
 * A Content-Security-Policy for `vite preview` to send with every file (NABU_CSP): the e2e suite sets
 * it to the deployment's (deploy/Caddyfile, tests/e2e/csp.ts), so the app is tested under it.
 */
const csp = process.env["NABU_CSP"];

export default defineConfig({ define: { __NABU_BUILD__: JSON.stringify(build) }, preview: { headers: csp === undefined || csp === "" ? {} : { "Content-Security-Policy": csp } }, plugins: [catalogs(), draftCatalogs(), eventSchema(), react(), manifest(), serviceWorker(), audioCheck(), lexiconSource(), courses()] });
