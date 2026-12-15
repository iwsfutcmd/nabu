/**
 * The deployment's Content-Security-Policy (deploy/Caddyfile), for the e2e suite to run under
 * (issue #24): playwright.config.ts has `vite preview` send it with every file. One policy, read from
 * the Caddyfile, so the suite tests what an instance sends. Here the API is another origin (its own
 * port, `?api=`), where an instance serves it on the app's: it is added to connect-src.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CADDYFILE = fileURLToPath(new URL("../../../../deploy/Caddyfile", import.meta.url));

/** The policy as the Caddyfile sends it: its one Content-Security-Policy line. */
export const deploymentCsp = (caddyfile = readFileSync(CADDYFILE, "utf8")): string => {
  const found = [...caddyfile.matchAll(/^\s*Content-Security-Policy\s+"([^"]+)"\s*$/gmu)];
  if (found.length !== 1 || found[0]?.[1] === undefined) throw new Error(`deploy/Caddyfile: expected one Content-Security-Policy line, found ${found.length}`);
  return found[0][1];
};

/** The policy with `origins` added to connect-src (the e2e API's), every other directive as it is. */
export const withConnect = (policy: string, origins: readonly string[]): string =>
  policy
    .split(";")
    .map((d) => d.trim())
    .filter((d) => d !== "")
    .map((d) => (d.split(/\s+/u)[0] === "connect-src" ? [d, ...origins].join(" ") : d))
    .join("; ");
