/**
 * An orthography profile, of its two halves (ADR 0193): what is so of the orthography, which is Katantra's
 * (packages/katantra/languages/<lang>/orthographies/), and what Nabu makes of it (profiles/). Nabu's names what it uses by
 * id (`{fold: kashida}`, a variant with its policy, a contrast set with its note) and never says again what Katantra says.
 * The pipeline joins them alike (nabu/profiles.py); conformance/join-profile.json holds both to it.
 */
import type { Orthography, OrthographyProfile } from "@nabu/schema";
import { err, ok, type Result } from "../result.ts";

type Fields = Readonly<Record<string, unknown>>;
const isFields = (v: unknown): v is Fields => typeof v === "object" && v !== null && !Array.isArray(v);
const fields = (v: unknown): Fields => (isFields(v) ? v : {});
const list = (v: unknown): readonly unknown[] => (Array.isArray(v) ? v : []);

/** The keys of an orthography that a profile has as they are. */
const SAME = ["exemplars", "exemplarsExtra", "letters", "correspondences", "sound", "stress", "spell", "writing", "shapes"];
const pick = (from: Fields, keys: readonly string[]): Fields => Object.fromEntries(Object.entries(from).filter(([k]) => keys.includes(k)));
/** `value` under `key`, where there is one. */
const where = (key: string, value: unknown): Fields => (value === undefined ? {} : { [key]: value });

const joined = (o: Fields, own: Fields, wrong: (message: string) => void): Fields => {
  /** Two halves of one thing. A key both have is stated twice, and one of them is wrong. */
  const together = (theirs: Fields, mine: Fields, place: string): Fields => {
    for (const k of Object.keys(mine)) if (k !== "id" && k in theirs) wrong(`${place}: ${k} is Katantra's to say`);
    return { ...theirs, ...mine };
  };
  const named = (theirs: unknown, id: unknown, what: string): Fields => {
    const found = list(theirs).filter(isFields).find((x) => x["id"] === id);
    if (found === undefined) wrong(`the orthography has no ${what} ${String(id)}`);
    return found ?? {};
  };
  /** Nabu's entries, each with what the orthography says under its id. */
  const each = (theirs: unknown, mine: unknown, what: string): readonly Fields[] =>
    list(mine).map((entry) => together(named(theirs, fields(entry)["id"], what), fields(entry), `${what} ${String(fields(entry)["id"])}`));
  const step = (mine: unknown): unknown => {
    if (!isFields(mine) || !("fold" in mine)) return mine;
    const { id: _id, ...fold } = named(o["folds"], mine["fold"], "fold");
    return fold;
  };
  const matched = (mine: Fields): Fields => {
    const { marks, zwnj, equivalences, joins, typo, ...rest } = mine;
    const contrasts = fields(typo)["contrasts"];
    return {
      ...together(where("case", o["case"]), rest, "match"),
      ...(marks !== undefined && { marks: together(fields(o["marks"]), fields(marks), "marks") }),
      ...(zwnj !== undefined && { zwnj: together(where("equivalents", o["zwnj"]), fields(zwnj), "zwnj") }),
      ...(equivalences !== undefined && { equivalences: each(o["variants"], equivalences, "variant") }),
      ...(joins !== undefined && { joins: each(o["joins"], joins, "joined word") }),
      ...(typo !== undefined && { typo: { ...fields(typo), ...(contrasts !== undefined && { contrasts: each(o["contrasts"], contrasts, "contrast") }) } }),
    };
  };
  if (o["id"] !== own["id"]) wrong(`the orthography is ${String(o["id"])}`);
  const { normalize, match, annotations, scriptTrack, ...rest } = own;
  return {
    ...together({ lang: o["lang"], ...pick(o, SAME) }, rest, "profile"),
    normalize: list(normalize).map(step),
    match: matched(fields(match)),
    ...(annotations !== undefined && { annotations: each(o["layers"], annotations, "layer") }),
    ...(scriptTrack !== undefined && { scriptTrack: together({ ...where("marks", o["signs"]), ...where("subjoins", o["subjoins"]) }, fields(scriptTrack), "scriptTrack") }),
  };
};

/** The two halves of a profile as one, or why they do not join. Its shape is for the profile's schema to check. */
export const joinProfile = (orthography: Orthography | Fields, own: Fields): Result<OrthographyProfile, string> => {
  const problems: string[] = [];
  const profile = joined(orthography as Fields, own, (m) => problems.push(m));
  return problems.length > 0 ? err(`${String(own["id"])}: ${problems.join("; ")}`) : ok(profile as unknown as OrthographyProfile);
};
