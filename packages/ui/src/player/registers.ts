/**
 * A register's name (ADR 0175, 0177): a speech level a prompt names, or where a word is said in the gloss
 * dialog. A register no message names is shown by its id: a language's registers are data.
 */
import type { MessageId, Translator } from "@nabu/i18n";

const REGISTER: Readonly<Record<string, MessageId>> = {
  "ngoko-lugu": "player.register.ngoko-lugu",
  "ngoko-alus": "player.register.ngoko-alus",
  "krama-lugu": "player.register.krama-lugu",
  "krama-alus": "player.register.krama-alus",
};

export const registerName = (t: Translator, register: string): string => {
  const id = REGISTER[register];
  return id === undefined ? register : t.format(id);
};
