/**
 * Writes src/data/frozen (#403): the courses the debug pages' stories render (Data, Data/Rules explorer), frozen,
 * so no change to a course or a language moves a visual baseline. The visual matrix checks layout (LTR, RTL,
 * vertical, themes, pseudo-locales), not what a course says; these stories rendered live bundles, and every
 * content PR moved their baselines, which only the pinned image can make.
 *
 * Each course keeps its main path's first unit and the first unit that writes each lexeme its stories open
 * (their nodes, sentences and stories), nothing of its other units or tracks, no gates or audio; its lexicon keeps the lexemes those units name (and the
 * lexemes those name, to a closure). Beside them, the lexicons' own files and the profiles the stories pass the
 * explorers, copied as they are. One script per direction stays among them: Arabic (fa, apc), Han (yue, for
 * vertical), Latin (uz, tok), and Greek (grc).
 *
 * Run from packages/ui after `pnpm bundles`, only when the frozen data must change (a bundle format the app no
 * longer reads: test/frozen.test.ts says so), then update the visual baselines in the pinned image and review
 * every changed PNG:
 *   node scripts/freeze-data.ts
 * Where the new format only adds what frozen units leave out (format 23: a composed sentence's `absurd`, and frozen
 * units keep no composed sentences), restamp instead: the manifests move to it as they are, and no baseline moves:
 *   node scripts/freeze-data.ts --restamp
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { BUNDLE_FORMAT } from "@nabu/core/lesson";
import type { BundleManifest } from "@nabu/schema";
import { parse } from "yaml";

const ROOT = resolve(import.meta.dirname, "../../..");
const BUNDLES = join(ROOT, "apps/web/public/bundles");
const OUT = resolve(import.meta.dirname, "../src/data/frozen");

/** A course to freeze: the lexemes its stories open (each brings the first unit that writes it) and the profiles they read. */
type Frozen = { readonly id: string; readonly opens: readonly string[]; readonly profiles: readonly string[] };

const FROZEN: readonly Frozen[] = [
  { id: "fa", opens: [], profiles: [] },
  { id: "yue", opens: [], profiles: [] },
  { id: "uz", opens: ["lexeme:dat"], profiles: [] },
  { id: "apc", opens: ["lexeme:shereb", "lexeme:la-1sg"], profiles: ["apc-Arab.standard", "apc-Latn.arabizi"] },
  { id: "grc", opens: ["lexeme:oida"], profiles: ["grc-Grek.polytonic"] },
  { id: "tok", opens: ["lexeme:moku"], profiles: ["tok-Latn.standard", "tok-Qaap.sitelen-pona"] },
];

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8")) as unknown;
const writeJson = (path: string, value: unknown): { bytes: number; sha256: string } => {
  const text = `${JSON.stringify(value)}\n`;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  return { bytes: Buffer.byteLength(text), sha256: createHash("sha256").update(text).digest("hex") };
};
/** Every lexeme id a JSON value names anywhere. */
const lexemesNamed = (text: string): Set<string> => new Set(text.match(/"lexeme:[^"|+]+"/gu)?.map((m) => m.slice(1, -1)) ?? []);

if (process.argv.includes("--restamp")) {
  for (const { id } of FROZEN) {
    const path = join(OUT, "bundles", id, "manifest.json");
    writeJson(path, { ...(readJson(path) as BundleManifest), formatVersion: BUNDLE_FORMAT });
    console.log(`${id}: format ${String(BUNDLE_FORMAT)}`);
  }
  process.exit(0);
}

rmSync(OUT, { recursive: true, force: true });
for (const { id, opens, profiles } of FROZEN) {
  const from = join(BUNDLES, id);
  const manifest = readJson(join(from, "manifest.json")) as BundleManifest & { tracks?: readonly { readonly units: readonly string[] }[]; units: readonly { id: string; file: string; assets?: readonly string[] }[] };
  const onTracks = new Set((manifest.tracks ?? []).flatMap((t) => t.units));
  const main = manifest.units.filter((u) => !onTracks.has(u.id));
  // A unit as frozen: its nodes, sentences and stories; no gate pool, composed sentences or scenarios, which
  // the debug pages' stories never show and which outweigh the rest (grc's u10: 1.7 MB of gates).
  const frozenUnit = (file: string): string => `${JSON.stringify({ ...(readJson(join(from, file)) as object), gates: [], composed: [], scenarios: [] })}\n`;
  const texts = new Map(main.map((u) => [u.id, frozenUnit(u.file)]));
  const kept = new Set([main[0]?.id ?? ""]);
  for (const lexeme of opens) {
    const unit = main.find((u) => texts.get(u.id)?.includes(`"${lexeme}"`));
    if (unit === undefined) throw new Error(`${id}: no unit of the main path writes ${lexeme}`);
    kept.add(unit.id);
  }
  const units = main.filter((u) => kept.has(u.id));

  // The lexicon: the lexemes the kept units name, then those they name, until nothing new.
  const lexiconFile = manifest.files.find((f) => f.role === "lexicon");
  if (lexiconFile === undefined) throw new Error(`${id}: no lexicon`);
  const lexicon = readJson(join(from, lexiconFile.path)) as { lexemes: readonly { id: string }[] } & Record<string, unknown>;
  const byId = new Map(lexicon.lexemes.map((l) => [l.id, l]));
  const named = new Set([...units.flatMap((u) => [...lexemesNamed(texts.get(u.id) ?? "")]), ...opens]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const lexeme of [...named])
      for (const other of lexemesNamed(JSON.stringify(byId.get(lexeme) ?? {})))
        if (!named.has(other)) {
          named.add(other);
          grew = true;
        }
  }

  const to = join(OUT, "bundles", id);
  const files: BundleManifest["files"][number][] = [];
  const assets = new Set(units.flatMap((u) => u.assets ?? []));
  for (const file of manifest.files) {
    if (file.role === "audio" || file.role === "audio-index") continue;
    if (file.role === "unit" && !units.some((u) => u.file === file.path)) continue;
    if (file.role === "image" && !assets.has(file.path)) continue;
    if (file.role === "unit") {
      const text = texts.get(units.find((u) => u.file === file.path)?.id ?? "") ?? "";
      mkdirSync(dirname(join(to, file.path)), { recursive: true });
      writeFileSync(join(to, file.path), text);
      files.push({ ...file, bytes: Buffer.byteLength(text), sha256: createHash("sha256").update(text).digest("hex") });
      continue;
    }
    if (file.role === "lexicon") {
      const written = writeJson(join(to, file.path), { ...lexicon, lexemes: lexicon.lexemes.filter((l) => named.has(l.id)) });
      files.push({ ...file, ...written });
      continue;
    }
    mkdirSync(dirname(join(to, file.path)), { recursive: true });
    copyFileSync(join(from, file.path), join(to, file.path));
    files.push(file);
  }
  writeJson(join(to, "manifest.json"), { ...manifest, units, tracks: [], files });

  const lang = manifest.lexicon;
  for (const name of ["lexemes.yaml", "language.yaml"]) {
    const source = join(ROOT, "packages/katantra/languages", lang, name);
    if (!existsSync(source)) continue;
    mkdirSync(join(OUT, "lexicons", lang), { recursive: true });
    copyFileSync(source, join(OUT, "lexicons", lang, name));
  }
  for (const profile of profiles) {
    mkdirSync(join(OUT, "profiles"), { recursive: true });
    parse(readFileSync(join(ROOT, "profiles", `${profile}.yaml`), "utf8"));
    copyFileSync(join(ROOT, "profiles", `${profile}.yaml`), join(OUT, "profiles", `${profile}.yaml`));
  }
  console.log(`${id}: units ${units.map((u) => u.id).join(", ")}; ${String(named.size)} of ${String(lexicon.lexemes.length)} lexemes`);
}
const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
writeFileSync(join(OUT, "FROZEN"), `Written by packages/ui/scripts/freeze-data.ts (#403) from the bundles of ${commit}; never edit by hand.\n`);
