import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { markCarrier } from "../src/player/AnswerInput.tsx";
import { onPlayerKey } from "../src/player/Shell.tsx";
import { digitIndex, tileKeys } from "../src/player/shared.ts";

describe("number-key shortcuts", () => {
  it("pick options 1 to 9 in any script's digits", () => {
    expect(digitIndex("1")).toBe(0);
    expect(digitIndex("9")).toBe(8);
    // Persian, Arabic-Indic, Devanagari and fullwidth digits, as those keyboards type them.
    expect(["۳", "٣", "३", "３"].map(digitIndex)).toEqual([2, 2, 2, 2]);
  });

  it("ignore 0, numbers and other keys", () => {
    expect(["0", "۰", "10", "a", "Enter", " "].map(digitIndex)).toEqual([undefined, undefined, undefined, undefined, undefined, undefined]);
  });
});

describe("a word bank's number keys", () => {
  it("stay with their tiles as others are placed and taken back", () => {
    expect(tileKeys(4, new Set())).toEqual([0, 1, 2, 3]);
    expect(tileKeys(4, new Set([0, 2]))).toEqual([undefined, 1, undefined, 3]);
  });

  it("are lent to tiles past the ninth while their own tiles are placed", () => {
    const eleven = Array.from({ length: 11 }, (_, i) => (i < 9 ? i : undefined));
    expect(tileKeys(11, new Set())).toEqual(eleven);
    expect(tileKeys(11, new Set([3]))).toEqual([0, 1, 2, undefined, 4, 5, 6, 7, 8, 3, undefined]);
    expect(tileKeys(11, new Set([3, 9]))).toEqual([0, 1, 2, undefined, 4, 5, 6, 7, 8, undefined, 3]);
  });
});

describe("a lone mark's carrier", () => {
  it("is the tatweel in the scripts it joins, a dotted circle elsewhere", () => {
    expect(markCarrier("apc-Arab-LB")).toBe("ـ");
    expect(markCarrier("fa-Arab-IR")).toBe("ـ");
    expect(markCarrier("hbo-Hebr")).toBe("◌");
    expect(markCarrier("grc-Grek")).toBe("◌");
    // From the script subtag, explicit or likely: Arabic is written in Arabic script.
    expect(markCarrier("ar")).toBe("ـ");
    // A script Unicode does not encode (sitelen pona's private-use subtag).
    expect(markCarrier("tok-Qaap")).toBe("◌");
  });
});

describe("on-demand readings keyboard shortcut", () => {
  class FakeElement {
    readonly tagName: string;
    readonly isContentEditable = false;
    readonly dialog: boolean;
    constructor(tagName = "DIV", dialog = false) {
      this.tagName = tagName;
      this.dialog = dialog;
    }
    closest(selector: string): FakeElement | null {
      return this.dialog && selector.includes("dialog") ? this : null;
    }
  }
  class FakeHtmlElement extends FakeElement {}
  class FakeInputElement extends FakeHtmlElement {
    readonly type: string;
    constructor(type = "text") {
      super("INPUT");
      this.type = type;
    }
  }

  beforeEach(() => {
    vi.stubGlobal("Element", FakeElement);
    vi.stubGlobal("HTMLElement", FakeHtmlElement);
    vi.stubGlobal("HTMLInputElement", FakeInputElement);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const keyEvent = (overrides: Partial<globalThis.KeyboardEvent> = {}): { readonly event: globalThis.KeyboardEvent; readonly prevented: ReturnType<typeof vi.fn>; readonly stopped: ReturnType<typeof vi.fn> } => {
    const prevented = vi.fn();
    const stopped = vi.fn();
    return {
      prevented,
      stopped,
      event: {
        key: "Enter",
        shiftKey: true,
        repeat: false,
        isComposing: false,
        keyCode: 13,
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        target: null,
        preventDefault: prevented,
        stopPropagation: stopped,
        ...overrides,
      } as unknown as globalThis.KeyboardEvent,
    };
  };

  it("toggles on Shift+Enter, from a text field or a button too, and never checks the answer", () => {
    const toggleReadings = vi.fn();
    const enter = vi.fn();
    const targets = [null, new FakeInputElement("text"), new FakeHtmlElement("BUTTON")] as unknown as readonly (EventTarget | null)[];
    for (const target of targets) {
      const { event, prevented, stopped } = keyEvent({ target });
      onPlayerKey(event, { enter, shortcuts: undefined, toggleReadings });
      expect(prevented).toHaveBeenCalledTimes(1);
      expect(stopped).toHaveBeenCalledTimes(1);
    }
    expect(toggleReadings).toHaveBeenCalledTimes(3);
    expect(enter).not.toHaveBeenCalled();
  });

  it("toggles once while the keys are held", () => {
    const toggleReadings = vi.fn();
    const { event, prevented } = keyEvent({ repeat: true });
    onPlayerKey(event, { enter: undefined, shortcuts: undefined, toggleReadings });
    expect(prevented).toHaveBeenCalledTimes(1);
    expect(toggleReadings).not.toHaveBeenCalled();
  });

  it("leaves Enter alone to check, and Shift+Enter too where readings are not on demand", () => {
    const toggleReadings = vi.fn();
    const enter = vi.fn();
    onPlayerKey(keyEvent({ shiftKey: false }).event, { enter, shortcuts: undefined, toggleReadings });
    onPlayerKey(keyEvent().event, { enter, shortcuts: undefined });
    expect(enter).toHaveBeenCalledTimes(2);
    expect(toggleReadings).not.toHaveBeenCalled();
  });

  it("ignores other modifiers, other keys, IME composition and dialogs", () => {
    const toggleReadings = vi.fn();
    const dialogNode = new FakeHtmlElement("DIV", true) as unknown as EventTarget;
    for (const overrides of [
      { ctrlKey: true },
      { metaKey: true },
      { altKey: true },
      { isComposing: true },
      { keyCode: 229 },
      { key: "r", keyCode: 82 },
      { target: dialogNode },
    ]) {
      const { event, prevented } = keyEvent(overrides);
      onPlayerKey(event, { enter: undefined, shortcuts: undefined, toggleReadings });
      expect(prevented).not.toHaveBeenCalled();
    }
    expect(toggleReadings).not.toHaveBeenCalled();
  });
});
