/**
 * Feedback tones (sound.ts): a phone may suspend the page's audio (a context made before the page
 * was touched, a call, the app in the background); the next tone wakes it, or none would sound again.
 * Once the tones are over the context is let go, so it holds no output stream beside the clips'.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

/** A stand-in AudioContext that starts suspended and records what is asked of it. */
const fakeAudio = (): { readonly resumed: () => number; readonly started: () => number; readonly state: () => string } => {
  let resumes = 0;
  let starts = 0;
  const made: { state: string }[] = [];
  const param = { value: 0, setValueAtTime: () => param, exponentialRampToValueAtTime: () => param };
  class FakeContext {
    state: "suspended" | "running" = "suspended";
    currentTime = 0;
    destination = {};
    constructor() {
      made.push(this);
    }
    resume(): Promise<void> {
      resumes += 1;
      this.state = "running";
      return Promise.resolve();
    }
    suspend(): Promise<void> {
      this.state = "suspended";
      return Promise.resolve();
    }
    createOscillator(): unknown {
      return { frequency: { value: 0 }, connect: (node: unknown) => node, start: () => (starts += 1), stop: () => undefined };
    }
    createGain(): unknown {
      return { gain: param, connect: (node: unknown) => node };
    }
  }
  vi.stubGlobal("AudioContext", FakeContext);
  return { resumed: () => resumes, started: () => starts, state: () => made.at(-1)?.state ?? "none" };
};

describe("feedback tones", () => {
  it("wake audio a phone has suspended, and sound", async () => {
    const audio = fakeAudio();
    const { playFeedbackSound } = await import("../src/player/sound.ts");
    playFeedbackSound("correct");
    expect(audio.resumed()).toBe(1);
    expect(audio.started()).toBe(2);
    await Promise.resolve();
    // Running now: nothing to wake.
    playFeedbackSound("wrong");
    expect(audio.resumed()).toBe(1);
    expect(audio.started()).toBe(4);
  });

  it("let the device go once they are over, and wake it for the next", async () => {
    vi.useFakeTimers();
    const audio = fakeAudio();
    const { FEEDBACK_SOUND_MS, playFeedbackSound } = await import("../src/player/sound.ts");
    playFeedbackSound("correct");
    await vi.advanceTimersByTimeAsync(0);
    expect(audio.state()).toBe("running");
    // A second answer while the first tones sound puts the letting go off until its own are over.
    await vi.advanceTimersByTimeAsync(FEEDBACK_SOUND_MS - 40);
    playFeedbackSound("wrong");
    await vi.advanceTimersByTimeAsync(FEEDBACK_SOUND_MS - 40);
    expect(audio.state()).toBe("running");
    await vi.advanceTimersByTimeAsync(200);
    expect(audio.state()).toBe("suspended");
    playFeedbackSound("correct");
    expect(audio.resumed()).toBe(2);
    expect(audio.started()).toBe(6);
  });
});
