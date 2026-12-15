/**
 * The learner event validators as the app ships them: Ajv's standalone code of src/event-schema.ts's
 * setup, in place of that module. Ajv compiles a schema into a function built from a string (`new
 * Function`), which the deployment's Content-Security-Policy refuses (deploy/Caddyfile: no
 * 'unsafe-eval'); its standalone code is the same functions, written out as a module at build time.
 * Unit tests import the source and compile at run time, as the API does.
 */
import standaloneCode from "ajv/dist/standalone/index.js";
import type { Plugin } from "vite";
import { eventSchemas } from "./src/event-schema.ts";

const SOURCE = /[\\/]apps[\\/]web[\\/]src[\\/]event-schema\.ts$/u;
/** What standalone code still loads with require(): Ajv's runtime helpers (ucs2length, equal). */
const REQUIRE = /require\("(ajv\/dist\/runtime\/[a-z0-9]+)"\)/giu;

/** The module: `validEvent` and `validOldEvent`, as src/event-schema.ts exports them. */
export const eventSchemaModule = (): string => {
  const { ajv, ids } = eventSchemas({ code: { source: true, esm: true } });
  const code = standaloneCode(ajv, { validEvent: ids.validEvent, validOldEvent: ids.validOldEvent });
  const helpers = new Map<string, string>();
  const body = code.replace(REQUIRE, (_all, path: string) => {
    const name = helpers.get(path) ?? `__ajvRuntime${helpers.size}`;
    helpers.set(path, name);
    // A CommonJS module's default import is its exports, whose `default` is the helper.
    return `{ default: ${name}.default ?? ${name} }`;
  });
  const imports = [...helpers].map(([path, name]) => `import ${name} from "${path}.js";`).join("\n");
  return `${imports}\n${body.replace(/^"use strict";/u, "")}\n`;
};

export const eventSchema = (): Plugin => {
  let module: string | undefined;
  return {
    name: "nabu-event-schema",
    enforce: "pre",
    load(id) {
      if (!SOURCE.test(id.split("?")[0] ?? "")) return undefined;
      module ??= eventSchemaModule();
      return { code: module, map: null };
    },
  };
};
