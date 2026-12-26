/**
 * The phrase explorer (debug mode; ADR 0158 carried to phrases, packages/katantra/languages/arb/notes/phrases.md): words joined by their
 * relations, each its base and the lexemes it is given, put through the language's one merge across words
 * (`realisePhrase`: a word merges onto its head's phrase by its part of speech's `on` in language.yaml's `phrase`), each
 * word then realised and spelled as the rules explorer realises a token (`explore`), and the phrase spelled whole.
 *
 * What the page shows is laid out here: the relations a word's part of speech merges by; each word with the lexemes it
 * is written with (those the merge added marked), the host it merged by, the values it has from its head (`agrees`,
 * `as`) and its phrase's values brought from outside its own word (`brings`, `realises`), and its realisation as the
 * rules explorer shows one (a request it opens in); or where the merge failed. A request is kept in an address
 * (`encodePhrase`). Pure, as the rules explorer is: the caller passes the files in. Nothing here is recorded.
 */
import type { TaggedText, Token } from "@nabu/schema";
import { realisePhrase, type Derived, type PhraseError, type PhraseWord, type WrittenLexeme } from "../lexicon/index.ts";
import { detailsOf, EXPLORE_DEFAULTS, explore, type Attached, type Explored, type ExploredError, type ExploredSpelling, type ExploreRequest, type ExplorerLexeme, type RulesExplorer } from "./rules-explorer.ts";

/** A word of a phrase asked for: its base, the lexemes it is given before and after it, and what it depends on. */
export interface PhraseRequestWord {
  readonly base: string;
  readonly before: readonly Attached[];
  readonly after: readonly Attached[];
  /** The number (from 1) of the word it depends on: none for the phrase's head. */
  readonly head?: number | undefined;
  /** Its Universal Dependencies relation to `head`. */
  readonly rel?: string | undefined;
}

/** A phrase asked for: its words in the order they are written, and how blocking runs. */
export interface PhraseRequest {
  readonly words: readonly PhraseRequestWord[];
  readonly blocking: boolean;
}

/** A value a word has by the merge (`Derived`): shared with its head's phrase, had on its host, or its phrase's from outside it. */
export type ExploredPhraseValue = Derived;

/** A word of a phrase realised: its lexemes, how it merged, and its realisation as the rules explorer shows one. */
export interface ExploredPhraseWord {
  readonly n: number;
  /** The word alone, as the rules explorer asks for it: its base and every lexeme it is written with. */
  readonly request: ExploreRequest;
  readonly result: Explored;
  /** The lexemes the merge added, which the word was not given. */
  readonly added: readonly string[];
  /** The lexemes it was given that the merge took away (a person ending its subject marks otherwise). */
  readonly removed: readonly string[];
  /** Which of its part of speech's hosts it merged by (0 its `on`, then each of `on.or`); none for the head. */
  readonly host?: number | undefined;
  /** The values it has from its head (`agrees`, `as`) and marks for its dependents (`marks`). */
  readonly agrees: readonly ExploredPhraseValue[];
  /** The values of the phrase it heads that are not its own word's (`brings`, `realises`). */
  readonly phrase: readonly ExploredPhraseValue[];
}

/** What went wrong: a word's merge or realisation (its kind as the rules explorer's), or the phrase's own. */
export interface ExploredPhraseError {
  readonly kind: ExploredError["kind"] | "head" | "cycle" | "incomplete" | "required" | "no-merge";
  /** The word it is about. */
  readonly n?: number | undefined;
  readonly details: ExploredError["details"];
}

export type ExploredPhrase =
  | {
      readonly ok: true;
      readonly words: readonly ExploredPhraseWord[];
      /** The phrase spelled whole in each orthography (and marked layer) every word spells in. */
      readonly spellings: readonly ExploredSpelling[];
    }
  | { readonly ok: false; readonly error: ExploredPhraseError };

/** Whether the language says how its words merge across words (language.yaml `phrase`). */
export const phraseDeclared = (explorer: RulesExplorer): boolean => Object.keys(explorer.compiled?.declared.phrase ?? {}).length > 0;

/** The relations a lexeme's part of speech merges onto a head by (its `on` and each of `on.or`), each once. */
export const phraseRelations = (explorer: RulesExplorer, lexeme: ExplorerLexeme | undefined): readonly string[] => {
  const on = lexeme?.pos === undefined ? undefined : explorer.compiled?.declared.phrase?.[lexeme.pos]?.on;
  if (on === undefined) return [];
  return [...new Set([on.rel, ...(on.or ?? []).map((c) => c.rel)].filter((r): r is string => r !== undefined))];
};

const spaced = (texts: readonly TaggedText[]): TaggedText | undefined => {
  const first = texts[0];
  if (first === undefined) return undefined;
  const tokens: Token[] = [];
  texts.forEach((t, i) => {
    if (i > 0) tokens.push({ surface: " ", kind: "space" });
    tokens.push(...t.tokens);
  });
  return { lang: first.lang, orthography: first.orthography, tokens };
};

const errorOf = (error: PhraseError): ExploredPhraseError => {
  switch (error.kind) {
    case "word":
      return { kind: error.error.kind, n: error.n, details: detailsOf(error.error) };
    case "head":
      return { kind: "head", n: error.n, details: [{ key: "head", value: String(error.head) }] };
    case "cycle":
      return { kind: "cycle", n: error.n, details: [] };
    case "incomplete":
      return { kind: "incomplete", n: error.n, details: [{ key: "missing", value: error.missing.join(" | ") || "-" }] };
    case "required":
      return { kind: "required", n: error.n, details: [{ key: "rel", value: error.rel }] };
    case "no-merge":
      return {
        kind: "no-merge",
        n: error.n,
        details: [
          {
            key: "cell",
            value:
              Object.keys(error.cell)
                .sort()
                .map((k) => `${k}=${error.cell[k] ?? ""}`)
                .join(";") || "-",
          },
        ],
      };
  }
};

const written = (word: PhraseRequestWord): readonly WrittenLexeme[] => {
  const side = (a: Attached): WrittenLexeme => (a.feats === undefined || Object.keys(a.feats).length === 0 ? { lexeme: a.lexeme } : { lexeme: a.lexeme, feats: a.feats });
  const all = [...word.before.map(side), { lexeme: word.base, base: true }, ...word.after.map(side)];
  return all.length === 1 ? [{ lexeme: word.base }] : all;
};

/** A phrase merged across words, each word then realised and spelled as the rules explorer realises a token. */
export const explorePhrase = (explorer: RulesExplorer, request: PhraseRequest): ExploredPhrase => {
  const lang = explorer.compiled;
  if (lang === undefined) return { ok: false, error: { kind: "not-ready", details: [] } };
  const words: PhraseWord[] = request.words.map((w, i) => ({
    n: i + 1,
    lexemes: written(w),
    ...(w.head !== undefined && { head: w.head }),
    ...(w.rel !== undefined && { rel: w.rel }),
  }));
  const options = { ...EXPLORE_DEFAULTS, blocking: request.blocking };
  const made = realisePhrase(lang, words, options);
  if (!made.ok) return { ok: false, error: errorOf(made.error) };
  const out = made.value.map((w, i): ExploredPhraseWord => {
    const at = w.lexemes.findIndex((l) => l.base === true);
    const k = at < 0 ? 0 : at;
    const attached = (l: WrittenLexeme): Attached => (l.feats === undefined || Object.keys(l.feats).length === 0 ? { lexeme: l.lexeme } : { lexeme: l.lexeme, feats: l.feats });
    const next = made.value[i + 1];
    const nextBase = next === undefined ? undefined : next.lexemes.length === 1 ? next.lexemes[0] : next.lexemes.find((l) => l.base === true);
    const asked: ExploreRequest = {
      base: (w.lexemes[k] as WrittenLexeme).lexeme,
      feats: {},
      before: w.lexemes.slice(0, k).map(attached),
      after: w.lexemes.slice(k + 1).map(attached),
      ...(nextBase !== undefined && { next: nextBase.lexeme }),
      ...options,
    };
    return {
      n: w.n,
      request: asked,
      result: explore(explorer, asked),
      added: w.added,
      removed: w.removed,
      ...(w.host !== undefined && { host: w.host }),
      agrees: w.agrees,
      phrase: w.phrase,
    };
  });
  const spellings = explorer.orthographies.map((o): ExploredSpelling => {
    const each = out.map((w) => (w.result.ok ? w.result.spellings.find((s) => s.orthography === o.orthography && s.layer === o.layer)?.spelling : undefined));
    const whole = each.every((s) => s !== undefined) ? spaced(each) : undefined;
    return { ...o, ...(whole !== undefined && { spelling: whole }), alternatives: [] };
  });
  return { ok: true, words: out, spellings };
};

const short = (id: string): string => (id.startsWith("lexeme:") ? id.slice("lexeme:".length) : id);
const long = (id: string): string => (id.includes(":") ? id : `lexeme:${id}`);

/**
 * A phrase as the page's address keeps it, and back: URL search parameters, w the words in shorthand (apart by
 * spaces, each its lexemes apart by commas in the order written, the base marked * where there are several, then
 * `>head:rel` where it depends on another: `al,*kitab,sing,nom,def jadid>1:amod`; ids without their `lexeme:`), o the
 * options turned off. The shorthand is packages/katantra/languages/arb/notes/phrases.md's script's.
 */
export const encodePhrase = (request: PhraseRequest): string => {
  const params = new URLSearchParams();
  const word = (w: PhraseRequestWord): string => {
    const lexemes = [...w.before.map((a) => short(a.lexeme)), `${w.before.length + w.after.length > 0 ? "*" : ""}${short(w.base)}`, ...w.after.map((a) => short(a.lexeme))];
    return `${lexemes.join(",")}${w.head === undefined ? "" : `>${String(w.head)}:${w.rel ?? ""}`}`;
  };
  if (request.words.length > 0) params.set("w", request.words.map(word).join(" "));
  if (!request.blocking) params.set("o", "blocking");
  return params.toString();
};

export const decodePhrase = (encoded: string): PhraseRequest => {
  const params = new URLSearchParams(encoded);
  const words = (params.get("w") ?? "")
    .split(" ")
    .filter((w) => w !== "")
    .flatMap((spec): PhraseRequestWord[] => {
      const [body = "", dep] = spec.split(">");
      const ids = body.split(",").filter((x) => x !== "");
      const at = ids.length === 1 ? 0 : ids.findIndex((x) => x.startsWith("*"));
      if (at < 0) return [];
      const colon = dep?.indexOf(":") ?? -1;
      const head = dep === undefined ? undefined : Number(colon < 0 ? dep : dep.slice(0, colon));
      const rel = dep === undefined || colon < 0 ? undefined : dep.slice(colon + 1);
      return [
        {
          base: long((ids[at] as string).replace(/^\*/u, "")),
          before: ids.slice(0, at).map((x) => ({ lexeme: long(x) })),
          after: ids.slice(at + 1).map((x) => ({ lexeme: long(x) })),
          ...(head !== undefined && Number.isInteger(head) && head > 0 && { head }),
          ...(rel !== undefined && rel !== "" && { rel }),
        },
      ];
    });
  return { words, blocking: params.get("o") !== "blocking" };
};
