import { afterEach, describe, expect, it } from "vitest";
import { storeDisplay, storedDisplay } from "../../src/display.ts";

describe("display preferences persistence", () => {
  const storage = new Map<string, string>();
  const original = globalThis.localStorage;

  const mockStorage = (): void => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => {
          storage.set(key, value);
        },
        removeItem: (key: string) => {
          storage.delete(key);
        },
      },
    });
  };

  afterEach(() => {
    storage.clear();
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: original });
  });

  it("round-trips On demand (peek) readings alongside other display choices", () => {
    mockStorage();
    storeDisplay("mr", "mr-Deva/standard", { marks: "show", vertical: false, readings: "peek" });
    expect(storedDisplay("mr", "mr-Deva/standard")).toEqual({ marks: "show", vertical: false, readings: "peek" });
  });

  it("ignores unknown readings values in storage", () => {
    mockStorage();
    storage.set("nabu.display.mr:mr-Deva/standard", JSON.stringify({ readings: "bogus" }));
    expect(storedDisplay("mr", "mr-Deva/standard")).toBeUndefined();
  });
});
