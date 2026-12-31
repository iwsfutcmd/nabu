/**
 * The words for who speaks and who is spoken to (a sentence's `persons` tag, ADR 0056): one list for the tags under a
 * prompt and for what the judge is told of the sentence, so that both say the same.
 */
import type { Persons } from "@nabu/schema";
import type { MessageId } from "./catalog.ts";

type Messages<K extends keyof Persons> = Readonly<Record<NonNullable<Persons[K]>, MessageId>>;

const SPEAKER: Messages<"speaker"> = {
  m: "player.persons.speaker.m",
  f: "player.persons.speaker.f",
};
const ADDRESSEE: Messages<"addressee"> = {
  m: "player.persons.addressee.m",
  f: "player.persons.addressee.f",
  sg: "player.persons.addressee.sg",
  du: "player.persons.addressee.du",
  pl: "player.persons.addressee.pl",
};
const ADDRESS: Messages<"address"> = {
  familiar: "player.persons.address.familiar",
  polite: "player.persons.address.polite",
};

/** The messages that say a persons tag, in the order they are shown: the speaker, who is spoken to, how. */
export const personsMessages = (persons: Persons | undefined): readonly { readonly key: keyof Persons; readonly id: MessageId }[] => [
  ...(persons?.speaker === undefined ? [] : [{ key: "speaker" as const, id: SPEAKER[persons.speaker] }]),
  ...(persons?.addressee === undefined ? [] : [{ key: "addressee" as const, id: ADDRESSEE[persons.addressee] }]),
  ...(persons?.address === undefined ? [] : [{ key: "address" as const, id: ADDRESS[persons.address] }]),
];
