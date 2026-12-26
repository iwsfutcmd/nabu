/** Reads an orthography profile from its two files (ADR 0193): Katantra's of the orthography, and Nabu's in profiles/. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { OrthographyProfile } from "@nabu/schema";
import { parse } from "yaml";
import { joinProfile } from "../src/profile/source.ts";

const REPO = resolve(import.meta.dirname, "../../..");
const yaml = (path: string): Readonly<Record<string, unknown>> => parse(readFileSync(path, "utf8")) as Readonly<Record<string, unknown>>;

/** An orthography's two files, from the repository's root: `yue-Hant-HK/standard` is a file of yue's in Katantra. */
export const profileFiles = (id: string): { readonly orthography: string; readonly own: string } => {
  const file = `${id.replace("/", ".")}.yaml`;
  return { orthography: `packages/katantra/languages/${id.split("-")[0] ?? ""}/orthographies/${file}`, own: `profiles/${file}` };
};

/** The id of every profile, sorted. */
export const profileIds = (root: string = REPO): readonly string[] =>
  readdirSync(join(root, "profiles"))
    .filter((f) => f.endsWith(".yaml"))
    .sort()
    .map((f) => f.slice(0, -".yaml".length).replace(".", "/"));

export const hasProfile = (id: string, root: string = REPO): boolean => Object.values(profileFiles(id)).every((f) => existsSync(join(root, f)));

/** A profile, joined and not checked against its schema (core-cli's `loadProfiles` does). Throws where its halves do not join. */
export const readProfile = (id: string, root: string = REPO): OrthographyProfile => {
  const files = profileFiles(id);
  const joined = joinProfile(yaml(join(root, files.orthography)), yaml(join(root, files.own)));
  if (!joined.ok) throw new Error(joined.error);
  return joined.value;
};
