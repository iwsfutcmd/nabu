/**
 * The periodic jobs (main.ts runs them every five minutes; NABU_TEST_HOOKS's /test/jobs at a
 * chosen time): the sweep of expired sessions, always; the league rollover, where leagues are on;
 * reminders, where the instance sends any.
 */
import type { GameConfig, LeagueConfig } from "@nabu/core/game";
import { sweepSessions } from "./accounts.ts";
import type { Db } from "./db/index.ts";
import { rollover } from "./leagues.ts";
import type { NativeSenders } from "./nativepush.ts";
import { sendReminders, type Notification } from "./reminders.ts";
import { sendPush, type Fetch, type Subscription, type Vapid } from "./webpush.ts";

export interface JobDeps {
  readonly db: Db;
  readonly game: GameConfig;
  /** Leagues, when this instance opts in (§12.4). */
  readonly leagues?: LeagueConfig | undefined;
  /** VAPID keys, when this instance sends Web Push reminders (§12.6). */
  readonly vapid?: (() => Promise<Vapid>) | undefined;
  /** Reminders to the Android and iOS apps: the platforms this instance has credentials for. */
  readonly native?: NativeSenders | undefined;
  /** How push messages reach the push services (default fetch). */
  readonly transport?: Fetch | undefined;
}

export interface JobsRun {
  /** Leagues rolled over. */
  readonly rolled: readonly string[];
  readonly sent: number;
  readonly failed: number;
  /** Expired sessions deleted. */
  readonly swept: number;
}

export const createJobs = ({ db, game, leagues, vapid, native = {}, transport = (url, init) => fetch(url, init) }: JobDeps): ((now: number) => Promise<JobsRun>) => {
  return async (now) => {
    const swept = await sweepSessions(db, new Date(now));
    const rolled = leagues === undefined ? [] : await rollover(db, now, leagues, game);
    let sent = 0;
    let failed = 0;
    if (vapid !== undefined || Object.keys(native).length > 0) {
      const v = vapid === undefined ? undefined : await vapid();
      const send = v === undefined ? undefined : (sub: Subscription, payload: Notification) => sendPush(sub, payload, v, now, transport);
      ({ sent, failed } = await sendReminders(db, now, { send, native, game }));
      if (failed > 0) console.error("reminders", { sent, failed });
    }
    return { rolled, sent, failed, swept };
  };
};
