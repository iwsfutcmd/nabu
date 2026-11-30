/**
 * Audio in the player (gameplan §10, §11.5): play a clip at normal or slow speed and follow
 * along. While a clip plays, the token being said is highlighted (karaoke): each animation
 * frame reads the audio element's own clock and looks the time up in the clip's token
 * timings, so the highlight is never more than a frame behind the sound.
 *
 * Slow (ADR 0062): a clip's own slow recording when it has one; otherwise the same clip played
 * at SLOW_RATE with its pitch kept. The element's clock is media time, so karaoke follows either.
 *
 * A clip is played only once it can play through (or after READY_WAIT_MS): a clip started while it
 * is still loading plays in fits over Bluetooth (Firefox on Android).
 *
 * Synthesized clips are labelled as synthetic (responsible-use marking of generated speech).
 */
import type { AudioRef } from "@nabu/core/lesson";
import type { BundleClip } from "@nabu/schema";
import { useCallback, useEffect, useRef, useState, type JSX } from "react";
import { Button } from "react-aria-components";
import { useTranslator } from "../context.tsx";
import { PlayIcon, SlowIcon } from "../icons.tsx";
import styles from "./Player.module.css";

export type Speed = "normal" | "slow";

/** How fast "slow" plays a clip with no slow recording of its own: time-stretched, pitch kept. */
export const SLOW_RATE = 0.75;

/**
 * How long a clip that has not loaded yet is waited for before it is played anyway (a card that says
 * its clip as it opens, a clip not in the cache).
 */
export const READY_WAIT_MS = 1500;

/** The token a clip is saying at `ms`, if any. */
export const tokenAt = (clip: BundleClip, ms: number): number | undefined =>
  clip.timings?.find((t) => t.startMs <= ms && ms < t.endMs)?.token;

export interface ClipPlayer {
  readonly play: (speed?: Speed) => void;
  readonly stop: () => void;
  readonly playing: Speed | undefined;
  /** The token being said right now (karaoke). */
  readonly token: number | undefined;
}

/**
 * Audio elements kept per clip, loaded ahead: `play()` on an element that already holds its clip
 * starts at once, where a new element would fetch and decode first and can start choppy (Firefox
 * on Android). `release` lets go of them all.
 */
export const useClipElements = (): { readonly element: (clip: BundleClip, src: string) => HTMLAudioElement; readonly release: () => void } => {
  const elements = useRef(new Map<string, HTMLAudioElement>());
  const element = useCallback((clip: BundleClip, src: string): HTMLAudioElement => {
    const known = elements.current.get(src);
    if (known !== undefined) return known;
    const el = new Audio(src);
    el.preload = "auto";
    el.dataset["clip"] = clip.path;
    elements.current.set(src, el);
    return el;
  }, []);
  const release = useCallback((): void => {
    for (const el of elements.current.values()) {
      // Let go of the media player now, not when garbage is collected: browsers cap how many exist.
      el.pause();
      el.removeAttribute("src");
      el.load();
    }
    elements.current.clear();
  }, []);
  return { element, release };
};

export interface ClipPlayerOptions {
  /**
   * Load the clip as soon as the player mounts (a lesson card, which says it once answered).
   * Off for long lists (the audio check, the review workspace, a story's lines): browsers cap how
   * many media players a page may hold, so there the element is made on the first play.
   */
  readonly preload?: boolean;
}

/** One audio element per clip, reused for every play; `url` maps a bundle path to a URL. */
export const useClipPlayer = (audio: AudioRef | undefined, url: (path: string) => string, options: ClipPlayerOptions = {}): ClipPlayer => {
  const preload = options.preload === true;
  const element = useRef<HTMLAudioElement | null>(null);
  const frame = useRef(0);
  const [playing, setPlaying] = useState<Speed | undefined>(undefined);
  const [token, setToken] = useState<number | undefined>(undefined);
  const clips = useClipElements();
  // A play waiting for its clip to load, to be called off.
  const waiting = useRef<(() => void) | undefined>(undefined);

  const stop = useCallback((): void => {
    waiting.current?.();
    waiting.current = undefined;
    cancelAnimationFrame(frame.current);
    element.current?.pause();
    setPlaying(undefined);
    setToken(undefined);
  }, []);

  useEffect(() => stop, [stop, audio]);
  // Load the clip now, so it is ready when it is played (on a tap, or once the card is answered).
  const { element: elementFor, release } = clips;
  useEffect(() => {
    if (preload && audio !== undefined) elementFor(audio.normal, url(audio.normal.path));
  }, [audio, elementFor, preload, url]);
  useEffect(() => release, [audio, release]);

  const play = useCallback(
    (speed: Speed = "normal"): void => {
      const own = speed === "slow" ? audio?.slow : undefined;
      const clip = own ?? audio?.normal;
      if (clip === undefined) return;
      stop();
      const el = elementFor(clip, url(clip.path));
      // The same element plays again from the start, at the speed asked for.
      el.currentTime = 0;
      el.preservesPitch = true;
      el.playbackRate = speed === "slow" && own === undefined ? SLOW_RATE : 1;
      element.current = el;
      const tick = (): void => {
        setToken(tokenAt(clip, el.currentTime * 1000));
        if (!el.paused && !el.ended) frame.current = requestAnimationFrame(tick);
      };
      el.onplaying = () => {
        frame.current = requestAnimationFrame(tick);
      };
      el.onended = () => {
        cancelAnimationFrame(frame.current);
        setPlaying(undefined);
        setToken(undefined);
      };
      setPlaying(speed);
      const start = (): void => {
        void el.play().catch(() => setPlaying(undefined));
      };
      if (el.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
        start();
        return;
      }
      // Not loaded yet (a card saying its clip as it opens, a clip not cached): started while it is
      // still being fetched, it plays in fits (over Bluetooth, Firefox on Android). Play it once the
      // browser can play it through, or after READY_WAIT_MS whatever it has.
      const ready = (): void => {
        clearTimeout(timer);
        el.removeEventListener("canplaythrough", ready);
        waiting.current = undefined;
        start();
      };
      const timer = setTimeout(ready, READY_WAIT_MS);
      el.addEventListener("canplaythrough", ready);
      waiting.current = () => {
        clearTimeout(timer);
        el.removeEventListener("canplaythrough", ready);
      };
    },
    [audio, elementFor, stop, url],
  );

  return { play, stop, playing, token };
};

export interface AudioButtonsProps {
  readonly player: ClipPlayer;
  readonly audio: AudioRef;
  /** The big button of a listening exercise, or the small one beside a prompt. */
  readonly size?: "large" | "small";
  /** Say "Synthetic voice" here (default); a story says it once instead of on every line. */
  readonly label?: boolean;
}

/** Play and play-slowly buttons, with the synthetic-voice label when the clip is synthesized. */
export const AudioButtons = ({ player, audio, size = "small", label = true }: AudioButtonsProps): JSX.Element => {
  const t = useTranslator();
  return (
    <div className={styles.audio} data-audio-buttons="" data-size={size}>
      <Button
        className={size === "large" ? styles.playLarge : styles.play}
        aria-label={t.format("player.audio.play")}
        onPress={() => player.play("normal")}
        data-action="play"
        data-playing={player.playing === "normal" || undefined}
      >
        <PlayIcon size={size === "large" ? 36 : 20} />
      </Button>
      <Button className={styles.play} aria-label={t.format("player.audio.slow")} onPress={() => player.play("slow")} data-action="play-slow" data-playing={player.playing === "slow" || undefined}>
        <SlowIcon size={20} />
      </Button>
      {label && audio.normal.synthetic && <span className={styles.synthetic}>{t.format("player.audio.synthetic")}</span>}
    </div>
  );
};
