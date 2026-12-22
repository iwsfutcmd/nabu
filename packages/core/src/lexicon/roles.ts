/**
 * The part each argument plays in what its head says (theta roles, ADR 0190): worked out from the head's frame (ADR 0186)
 * by its language's `roles`, the first rule that fits, unless the slot states its own (an override). Pure: data given.
 */
import type { LanguageDeclaration, Lexeme, UdFeatures } from "@nabu/schema";
import { hasValues } from "./realise.ts";

export type RoleRule = NonNullable<LanguageDeclaration["roles"]>[number];
export type ThetaRole = RoleRule["role"];

/** A slot's role: `role`, the one it plays; `derived`, the one the language's rules give, where that is another or the slot states the same. */
export interface SlotRole {
  readonly rel: string;
  readonly role?: ThetaRole;
  readonly derived?: ThetaRole;
  /** The slot states the role the rules give: store nothing they give (`frame.role-redundant`). */
  readonly redundant?: true;
}

type Slot = NonNullable<Lexeme["frame"]>[string];

const fits = (rule: RoleRule, head: Lexeme, rel: string, slot: Slot, written: UdFeatures | undefined): boolean =>
  rule.rel === rel &&
  (rule.pos === undefined || rule.pos.some((p) => p === head.pos)) &&
  (rule.with ?? []).every((r) => r !== rel && head.frame?.[r] !== undefined) &&
  hasValues(slot.as ?? {}, rule.as ?? {}) &&
  // Values of the head as written: a rule that reads them says nothing of the lexeme alone.
  (rule.has === undefined || (written !== undefined && hasValues(written, rule.has)));

/** Every slot of a head's frame with its role, in the frame's order. `written`: the values the head has as written, where there is a word (its voice). */
export const frameRoles = (declared: Pick<LanguageDeclaration, "roles">, head: Lexeme, written?: UdFeatures): readonly SlotRole[] =>
  Object.entries(head.frame ?? {}).map(([rel, slot]) => {
    const derived = (declared.roles ?? []).find((rule) => fits(rule, head, rel, slot, written))?.role;
    const role = slot.role ?? derived;
    return { rel, ...(role !== undefined && { role }), ...(slot.role !== undefined && derived !== undefined && { derived }), ...(slot.role !== undefined && slot.role === derived && { redundant: true as const }) };
  });

/** Which of several words that could each stand in slot `rel` plays its role: the `prefer` of the first rule that fits and gives the slot the role it has. */
export const rolePreference = (declared: Pick<LanguageDeclaration, "roles">, head: Lexeme, rel: string, written?: UdFeatures): NonNullable<RoleRule["prefer"]> => {
  const slot = head.frame?.[rel];
  if (slot === undefined) return [];
  const role = frameRoles(declared, head, written).find((s) => s.rel === rel)?.role;
  return (declared.roles ?? []).find((rule) => rule.role === role && fits(rule, head, rel, slot, written))?.prefer ?? [];
};
