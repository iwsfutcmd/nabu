/**
 * The license check (gameplan §17): what ships carries no copyleft code. Run by `pnpm license-check`
 * in CI over three listings (scripts/licenses.ts):
 * - the production dependencies of the web app, the API and the mobile shell, and of the workspace
 *   packages they use (`pnpm licenses list --prod --json`);
 * - the Python packages of the optional speech image (deploy/speech.Dockerfile): the pipeline's
 *   dependencies and its `speech` group, as the uv lock resolves them, each license read from the
 *   package's metadata (PyPI's JSON for that version), else from `PYTHON_LISTED` below;
 * - the fonts that ship (ADR 0151): every font of the font manifest (packages/ui/src/fonts/manifest.json)
 *   by the license it declares, every font file under packages/ui/src/fonts (the built ones included)
 *   by the license text beside it, and font packages (`@fontsource/*`: fonts and CSS, no code) by their
 *   metadata.
 *
 * An SPDX expression passes when it can be satisfied with allowed licenses alone: one side of an
 * OR, both sides of an AND. Anything else fails, an unknown or missing license included, so a new
 * license is a decision (add it here, with why) rather than an accident.
 */

/** Permissive licenses: use, change and ship, keeping the notice. */
export const ALLOWED: ReadonlySet<string> = new Set([
  "MIT",
  "MIT-0",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "0BSD",
  "CC0-1.0",
  "Unlicense",
  "BlueOak-1.0.0",
  "Unicode-3.0",
  "Unicode-DFS-2016",
  "Python-2.0",
  "Zlib",
  // Python's own license as packages declare it (typing-extensions): permissive, like Python-2.0.
  "PSF-2.0",
  // The license of Python 1.6's code that regex keeps: permissive, notice only.
  "CNRI-Python",
  // Boost's license (parts of torch): permissive, and no notice needed in binaries.
  "BSL-1.0",
]);

/** Fonts may also be under the SIL Open Font License (ADR 0151): use, bundle and ship, never sold alone. */
export const FONT_ALLOWED: ReadonlySet<string> = new Set([...ALLOWED, "OFL-1.1"]);

/** SPDX operators, in either case the spec allows. */
const OPERATORS: Readonly<Record<string, "AND" | "OR" | "WITH">> = { AND: "AND", and: "AND", OR: "OR", or: "OR", WITH: "WITH", with: "WITH" };
const operator = (token: string | undefined): "AND" | "OR" | "WITH" | undefined => (token === undefined ? undefined : OPERATORS[token]);

type Expression = { readonly op: "license"; readonly id: string } | { readonly op: "and" | "or"; readonly left: Expression; readonly right: Expression };

/** A small SPDX expression parser: identifiers (with an optional "+"), AND, OR, parentheses. WITH exceptions keep their base license. */
export const parseSpdx = (text: string): Expression => {
  const tokens = text.replace(/[()]/gu, " $& ").trim().split(/\s+/u);
  let at = 0;
  const peek = (): string | undefined => tokens[at];
  const primary = (): Expression => {
    const t = tokens[at++];
    if (t === undefined) throw new Error(`incomplete license expression: ${text}`);
    if (t === "(") {
      const e = or();
      if (tokens[at++] !== ")") throw new Error(`unbalanced license expression: ${text}`);
      return e;
    }
    // "GPL-2.0 WITH Classpath-exception-2.0": the exception does not change the base license here.
    if (operator(peek()) === "WITH") at += 2;
    return { op: "license", id: t.replace(/\+$/u, "") };
  };
  const and = (): Expression => {
    let e = primary();
    while (operator(peek()) === "AND") {
      at++;
      e = { op: "and", left: e, right: primary() };
    }
    return e;
  };
  const or = (): Expression => {
    let e = and();
    while (operator(peek()) === "OR") {
      at++;
      e = { op: "or", left: e, right: and() };
    }
    return e;
  };
  const e = or();
  if (at !== tokens.length) throw new Error(`unexpected "${tokens[at]}" in license expression: ${text}`);
  return e;
};

const satisfiable = (e: Expression, allowed: ReadonlySet<string>): boolean =>
  e.op === "license" ? allowed.has(e.id) : e.op === "and" ? satisfiable(e.left, allowed) && satisfiable(e.right, allowed) : satisfiable(e.left, allowed) || satisfiable(e.right, allowed);

/** Whether a package's license (an SPDX expression, as npm metadata gives it) may ship. */
export const mayShip = (license: string | undefined, allowed: ReadonlySet<string> = ALLOWED): boolean => {
  if (license === undefined || license.trim() === "" || license === "Unknown" || license === "UNLICENSED") return false;
  try {
    return satisfiable(parseSpdx(license.replace(/^\((.*)\)$/u, "$1")), allowed);
  } catch {
    return false;
  }
};

export interface Shipped {
  readonly name: string;
  readonly version: string;
  readonly license: string;
}

const byName = (a: Shipped, b: Shipped): number => (a.name < b.name ? -1 : a.name > b.name ? 1 : a.version < b.version ? -1 : a.version > b.version ? 1 : 0);

export interface Listed {
  readonly name: string;
  readonly versions?: readonly string[];
  readonly version?: string;
  readonly paths?: readonly string[];
}

/**
 * What may not ship, from `pnpm licenses list --json` (licenses → packages). A font package (`isFont`,
 * by what it holds) may also be under a font license.
 */
export const refused = (listing: Readonly<Record<string, readonly Listed[]>>, isFont: (p: Listed) => boolean = () => false): Shipped[] =>
  Object.entries(listing)
    .flatMap(([license, packages]) => packages.filter((p) => !mayShip(license, isFont(p) ? FONT_ALLOWED : ALLOWED)).map((p) => ({ name: p.name, version: p.versions?.join(", ") ?? p.version ?? "", license })))
    .sort(byName);

/** A font package holds font files and no code a page could run (CSS, metadata and type declarations aside). */
export const FONT_FILE = /\.(?:woff2?|ttf|otf)$/u;
const CODE_FILE = /\.(?:[cm]?js|[cm]?ts|jsx|tsx|wasm|node)$/u;
/** Type declarations, index.d.ts and index.d.css.ts alike, run nothing. */
const DECLARATION = /\.d(?:\.[a-z]+)?\.[cm]?ts$/u;
export const holdsOnlyFonts = (files: readonly string[]): boolean => files.some((f) => FONT_FILE.test(f)) && !files.some((f) => CODE_FILE.test(f) && !DECLARATION.test(f));

// ---------------------------------------------------------------------------------------------------
// Python: the speech image's packages.

/**
 * Packages whose metadata gives no license, or one that names none exactly ("BSD", the classifier
 * "BSD License"), with the license their own license file states and where it is. A listed license is
 * used only where the metadata leaves it open: a package whose metadata names a license is read by it.
 */
export const PYTHON_LISTED: Readonly<Record<string, { readonly license: string; readonly source: string }>> = {
  colorama: { license: "BSD-3-Clause", source: "https://github.com/tartley/colorama/blob/master/LICENSE.txt" },
  jinja2: { license: "BSD-3-Clause", source: "https://github.com/pallets/jinja/blob/main/LICENSE.txt" },
  mpmath: { license: "BSD-3-Clause", source: "https://github.com/mpmath/mpmath/blob/master/LICENSE" },
  safetensors: { license: "Apache-2.0", source: "https://github.com/huggingface/safetensors/blob/main/LICENSE" },
  sympy: { license: "BSD-3-Clause", source: "https://github.com/sympy/sympy/blob/master/LICENSE" },
  tokenizers: { license: "Apache-2.0", source: "https://github.com/huggingface/tokenizers/blob/main/LICENSE" },
};

/**
 * Copyleft the owner has accepted in the speech image, by name and by the license its metadata gives:
 * another license on one of these still fails.
 */
export const PYTHON_ACCEPTED: Readonly<Record<string, { readonly license: string; readonly why: string }>> = {
  tqdm: {
    license: "MPL-2.0 AND MIT",
    why: "progress bars, pulled in by faster-whisper, huggingface-hub and transformers; MPL-2.0 is copyleft per file, and it ships unmodified (accepted by the owner, issue #109, 2026-12-15)",
  },
};

/**
 * Copyleft found in the speech image that awaits the owner's decision (move the package out of the
 * image, or accept it there): passed with a warning, by name and by the license its metadata gives. A
 * new copyleft package, or another license on one of these, still fails.
 */
export const PYTHON_PENDING: Readonly<Record<string, { readonly license: string; readonly why: string }>> = {};

/** License fields that are not SPDX but say exactly one license. */
const PYTHON_SPELLINGS: Readonly<Record<string, string>> = {
  "MIT License": "MIT",
  "Apache 2.0": "Apache-2.0",
  "Apache 2.0 License": "Apache-2.0",
  "Apache License 2.0": "Apache-2.0",
  "3-Clause BSD License": "BSD-3-Clause",
  "BSD 3-Clause License": "BSD-3-Clause",
  "ISC License": "ISC",
};

/** Trove classifiers that name exactly one license ("BSD License" and "Apache Software License" name no version). */
const CLASSIFIERS: Readonly<Record<string, string>> = {
  "License :: OSI Approved :: MIT License": "MIT",
  "License :: OSI Approved :: MIT No Attribution License (MIT-0)": "MIT-0",
  "License :: OSI Approved :: ISC License (ISCL)": "ISC",
  "License :: OSI Approved :: Apache Software License 2.0": "Apache-2.0",
  "License :: OSI Approved :: Zero-Clause BSD (0BSD)": "0BSD",
  "License :: CC0 1.0 Universal (CC0 1.0) Public Domain Dedication": "CC0-1.0",
  "License :: OSI Approved :: The Unlicense (Unlicense)": "Unlicense",
};

/** The metadata PyPI's JSON gives for a release (`info`). */
export interface PythonMetadata {
  readonly license_expression?: string | null;
  readonly license?: string | null;
  readonly classifiers?: readonly string[];
}

export type PythonLicense =
  | { readonly license: string; readonly from: "license_expression" | "license" | "classifier" | "listed" }
  | { readonly license: undefined; readonly unrecognized: string };

/** SPDX identifiers that carry no version number; every other identifier has one (MIT-0, GPL-3.0-only). */
const VERSIONLESS = new Set(["MIT", "ISC", "Zlib", "Unlicense", "0BSD", "BlueOak-1.0.0", "CNRI-Python"]);

/** Whether a license field reads as an SPDX expression ("GPL-3.0-or-later" does; "BSD" names no license exactly). */
const isSpdx = (text: string): boolean => {
  const ids = (e: Expression): boolean => (e.op === "license" ? VERSIONLESS.has(e.id) || /^[A-Za-z][A-Za-z0-9.+-]*\d[A-Za-z0-9.+-]*$/u.test(e.id) : ids(e.left) && ids(e.right));
  try {
    return ids(parseSpdx(text));
  } catch {
    return false;
  }
};

/**
 * A Python package's license from its metadata: its SPDX `License-Expression`, else a `License` field
 * that is SPDX or says one license exactly, else a classifier that does, else `PYTHON_LISTED`.
 */
export const pythonLicense = (name: string, meta: PythonMetadata, listed = PYTHON_LISTED): PythonLicense => {
  const expression = meta.license_expression?.trim();
  if (expression) return { license: expression, from: "license_expression" };
  const field = meta.license?.trim() ?? "";
  if (field !== "" && !field.includes("\n")) {
    const spelled = PYTHON_SPELLINGS[field];
    if (spelled !== undefined) return { license: spelled, from: "license" };
    if (isSpdx(field)) return { license: field, from: "license" };
  }
  const named = [...new Set((meta.classifiers ?? []).flatMap((c) => CLASSIFIERS[c] ?? []))];
  const own = listed[normalizeName(name)];
  if (named.length === 1 && named[0] !== undefined && own === undefined) return { license: named[0], from: "classifier" };
  if (own !== undefined) return { license: own.license, from: "listed" };
  const said = field !== "" ? field.split("\n")[0] ?? "" : (meta.classifiers ?? []).filter((c) => c.startsWith("License ::")).join("; ");
  return { license: undefined, unrecognized: said === "" ? "no license in its metadata" : said };
};

/** PEP 503's name normalization. */
export const normalizeName = (name: string): string => name.replace(/[-_.]+/gu, "-").replace(/[A-Z]/gu, (c) => c.toLocaleLowerCase("en"));

/** The packages `uv export --format requirements.txt --no-hashes` lists (name==version ; markers). */
export const exportedPackages = (text: string): { readonly name: string; readonly version: string }[] => {
  const seen = new Map<string, { name: string; version: string }>();
  for (const line of text.split("\n")) {
    const m = /^([A-Za-z0-9][A-Za-z0-9._-]*)==([^\s;]+)/u.exec(line.trim());
    if (m?.[1] === undefined || m[2] === undefined) continue;
    const p = { name: normalizeName(m[1]), version: m[2] };
    seen.set(`${p.name}==${p.version}`, p);
  }
  return [...seen.values()].sort((a, b) => byName({ ...a, license: "" }, { ...b, license: "" }));
};

export interface PythonVerdict {
  readonly refused: Shipped[];
  readonly pending: (Shipped & { readonly why: string })[];
}

/** What of the Python packages may not ship, and what passes only as pending. */
export const refusedPython = (packages: readonly { readonly name: string; readonly version: string; readonly metadata: PythonMetadata }[], listed = PYTHON_LISTED, pending = PYTHON_PENDING, accepted = PYTHON_ACCEPTED): PythonVerdict => {
  const out: Shipped[] = [];
  const held: (Shipped & { why: string })[] = [];
  for (const p of packages) {
    const found = pythonLicense(p.name, p.metadata, listed);
    if (found.license === undefined) {
      out.push({ name: p.name, version: p.version, license: `unrecognized (${found.unrecognized})` });
      continue;
    }
    if (mayShip(found.license)) continue;
    if (accepted[normalizeName(p.name)]?.license === found.license) continue;
    const waiting = pending[normalizeName(p.name)];
    if (waiting !== undefined && waiting.license === found.license) held.push({ name: p.name, version: p.version, license: found.license, why: waiting.why });
    else out.push({ name: p.name, version: p.version, license: found.license });
  }
  return { refused: out.sort(byName), pending: held.sort(byName) };
};

// ---------------------------------------------------------------------------------------------------
// Fonts: a font file ships under the license whose text stands beside it.

/** The license files a font's directory may hold, in the order they are read. */
export const LICENSE_FILES = ["OFL.txt", "OFL-1.1.txt", "LICENSE", "LICENSE.txt", "LICENSE.md", "COPYING"];

/** The license a license text states, from its own words; undefined when it is none of these. */
export const licenseOfText = (text: string): string | undefined => {
  const t = text.replace(/\s+/gu, " ");
  if (/GNU (?:LESSER |AFFERO )?GENERAL PUBLIC LICENSE/iu.test(t)) return /LESSER/iu.test(t) ? "LGPL" : /AFFERO/iu.test(t) ? "AGPL" : "GPL";
  if (/SIL OPEN FONT LICENSE,? Version 1\.1/iu.test(t)) return "OFL-1.1";
  if (/Apache License,? Version 2\.0/iu.test(t)) return "Apache-2.0";
  if (/Permission is hereby granted, free of charge, to any person obtaining a copy/u.test(t)) return "MIT";
  return undefined;
};

export interface ShippedFont {
  /** The font file, relative to the repository. */
  readonly path: string;
  /** The license file beside it and its text, if there is one. */
  readonly licenseFile?: string;
  readonly licenseText?: string;
  /** The license the font manifest declares for it, if it is a built font. */
  readonly declared?: string;
}

/** The font manifest's fonts whose declared license (an SPDX expression) is not a font license allowed. */
export const refusedManifest = (fonts: readonly { readonly id: string; readonly license: { readonly spdx?: string } }[]): Shipped[] =>
  fonts.filter((f) => !mayShip(f.license.spdx, FONT_ALLOWED)).map((f) => ({ name: f.id, version: "", license: f.license.spdx ?? "none declared" }));

/** Fonts that may not ship: no license text beside them, one that is not a font license allowed, or not the one the manifest declares. */
export const refusedFonts = (fonts: readonly ShippedFont[]): Shipped[] =>
  fonts
    .flatMap((f) => {
      if (f.licenseText === undefined) return [{ name: f.path, version: "", license: "no license file beside it" }];
      const license = licenseOfText(f.licenseText);
      if (license === undefined || !mayShip(license, FONT_ALLOWED)) return [{ name: f.path, version: "", license: license ?? `unrecognized (${f.licenseFile ?? "its license file"})` }];
      return f.declared === undefined || f.declared === license ? [] : [{ name: f.path, version: "", license: `${license} beside it, ${f.declared} in the font manifest` }];
    })
    .sort(byName);

/** What `fetchRetrying` needs: a fetch, and a wait between attempts (injected, so tests stub both). */
export interface RetryIo {
  readonly fetch: (url: string) => Promise<Response>;
  readonly sleep: (ms: number) => Promise<void>;
}

/**
 * A GET that survives a dropped connection (#321): a network error or a 5xx is tried again, up to
 * `attempts` in all, waiting `baseMs`, then twice as long each time. Any other answer, a 404 included
 * (PyPI's real "no such release"), is returned at once for the caller to judge.
 */
export const fetchRetrying = async (url: string, io: RetryIo, attempts = 4, baseMs = 1000): Promise<Response> => {
  for (let attempt = 1; ; attempt++) {
    const last = attempt >= attempts;
    try {
      const response = await io.fetch(url);
      if (response.status < 500 || last) return response;
    } catch (error) {
      if (last) throw error;
    }
    await io.sleep(baseMs * 2 ** (attempt - 1));
  }
};

/** `f` over `items`, at most `limit` at once, results in the items' order. */
export const mapLimited = async <T, R>(items: readonly T[], limit: number, f: (item: T) => Promise<R>): Promise<R[]> => {
  const results: R[] = new Array<R>(items.length);
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const i = next++;
      results[i] = await f(items[i] as T);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
};
