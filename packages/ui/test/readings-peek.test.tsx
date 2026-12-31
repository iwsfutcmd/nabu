/**
 * On-demand readings (peek mode): works across every course with a ruby reading layer (single
 * fading layers such as Marathi and Cantonese, multi-layer orthographies such as Classical Chinese,
 * and non-fading layers such as Cantonese Jyutping's character ruby).
 */
import { readProfile } from "@nabu/core/read-profile";
import type { OrthographyProfile, SchemeId } from "@nabu/schema";
import type { JSX } from "react";
import { describe, expect, it } from "vitest";
import { DEMO_ORTHOGRAPHIES } from "../src/demo/profiles.ts";
import { useDisplay, type DisplayChoice } from "../src/player/Display.tsx";
import { ReadingsControl, useReadings } from "../src/player/Readings.tsx";
import { HeaderToggles, ReadingsToggle, useToggles } from "../src/player/Shell.tsx";
import { render } from "./render.tsx";

const mr = readProfile("mr-Deva/standard");
const fa = readProfile("fa-Arab/standard");
const jv = readProfile("jv-Java/simplified");
const mnc = readProfile("mnc-Mong/standard");
const tok = readProfile("tok-Qaap/sitelen-pona");
const yue = DEMO_ORTHOGRAPHIES.get("yue-Hant-HK/standard");
const yueLatn = readProfile("yue-Latn/jyutping");
const lzh = DEMO_ORTHOGRAPHIES.get("lzh-Hant/standard");
const uz = DEMO_ORTHOGRAPHIES.get("uz-Latn/standard");

const MR_SCHEME = "marathi-transcription" as SchemeId;
const JYUTPING = "jyutping" as SchemeId;

const ControlFor = ({
  source,
  chosen,
  display,
}: {
  readonly source: OrthographyProfile | undefined;
  readonly chosen?: SchemeId | false;
  readonly display?: DisplayChoice;
}): JSX.Element => {
  const readings = useReadings(source, chosen);
  const disp = useDisplay(source, "wordbank", undefined, display, undefined);
  return <ReadingsControl readings={readings} words={{ shown: disp.readings, choose: disp.setReadings }} />;
};

describe("on-demand readings control across profiles", () => {
  it("offers On demand on every single-layer ruby course (Marathi, Persian, Javanese, Manchu, Toki Pona, Cantonese)", () => {
    for (const [p, scheme] of [
      [mr, MR_SCHEME],
      [fa, "persian-transcription" as SchemeId],
      [jv, "pujl" as SchemeId],
      [mnc, "mollendorff" as SchemeId],
      [tok, "lasina" as SchemeId],
      [yue, JYUTPING],
    ] as const) {
      const html = render(<ControlFor source={p} chosen={scheme} display={{ readings: "peek" }} />);
      expect(html).toContain('data-reading="peek"');
      expect(html).toContain("On demand");
      expect(html).toContain('data-readings-shown="peek"');
    }
  });

  it("offers On demand on multi-layer profiles (Classical Chinese) and non-fading ruby layers (Jyutping characters)", () => {
    const lzhHtml = render(<ControlFor source={lzh} chosen={"pinyin" as SchemeId} display={{ readings: "peek" }} />);
    expect([...lzhHtml.matchAll(/data-reading-words-choice="([^"]+)"/gu)].map((m) => m[1])).toEqual(["all", "new", "open", "peek"]);
    expect(lzhHtml).toContain('data-reading-words="peek"');

    const yueLatnHtml = render(<ControlFor source={yueLatn} chosen={"characters" as SchemeId} display={{ readings: "peek" }} />);
    expect([...yueLatnHtml.matchAll(/data-reading="([^"]+)"/gu)].map((m) => m[1])).toEqual(["all", "peek", "off"]);
    expect(yueLatnHtml).toContain('data-readings-shown="peek"');
  });
});

describe("header quick toggle and useToggles", () => {
  const Header = ({
    source,
    reading,
    display,
    stepKey = "0:card-1",
  }: {
    readonly source: OrthographyProfile | undefined;
    readonly reading?: SchemeId | false;
    readonly display?: DisplayChoice;
    readonly stepKey?: string;
  }): JSX.Element => {
    const toggles = useToggles(source, "wordbank", { reading, display });
    return (
      <div>
        <HeaderToggles profile={source} toggles={toggles} stepKey={stepKey} />
        <output
          data-peekable={String(toggles.peekable)}
          data-fade={String(toggles.fade)}
          data-open={String(toggles.open)}
          data-ruby={String(toggles.rubyAt(stepKey))}
          data-gloss={String(toggles.glossRuby)}
        />
      </div>
    );
  };

  it("renders the quick toggle in the header only when On demand is active, starting hidden", () => {
    const peek = render(<Header source={mr} reading={MR_SCHEME} display={{ readings: "peek" }} />);
    expect(peek).toContain('data-action="readings-peek"');
    expect(peek).toContain('data-readings-peek="off"');
    expect(peek).toContain('data-icon="readings-off"');
    expect(peek).toContain('aria-label="Show \u2068Transcription\u2069"');
    expect(peek).toContain('data-peekable="true"');
    expect(peek).toContain('data-fade="false"');
    expect(peek).toContain('data-open="false"');
    expect(peek).toContain('data-ruby="false"');
    expect(peek).toContain('data-gloss="marathi-transcription"');

    // Off or All words: no quick toggle button in the header.
    const off = render(<Header source={mr} reading={false} display={{ readings: "peek" }} />);
    expect(off).not.toContain('data-action="readings-peek"');
    expect(off).toContain('data-peekable="false"');

    const all = render(<Header source={mr} reading={MR_SCHEME} display={{ readings: "all" }} />);
    expect(all).not.toContain('data-action="readings-peek"');
    expect(all).toContain('data-ruby="marathi-transcription"');

    // Courses without ruby layers never show the quick toggle.
    const noRuby = render(<Header source={uz} display={{ readings: "peek" }} />);
    expect(noRuby).not.toContain('data-action="readings-peek"');
  });

  it("renders ReadingsToggle with its on/off state, icons, and scheme name", () => {
    const on = render(<ReadingsToggle on onChange={() => undefined} scheme={JYUTPING} />);
    expect(on).toContain('data-readings-peek="on"');
    expect(on).toContain('data-icon="readings-on"');
    expect(on).toContain('aria-label="Show \u2068Jyutping\u2069"');

    const off = render(<ReadingsToggle on={false} onChange={() => undefined} scheme={MR_SCHEME} />);
    expect(off).toContain('data-readings-peek="off"');
    expect(off).toContain('data-icon="readings-off"');
    expect(off).toContain('aria-label="Show \u2068Transcription\u2069"');
  });
});
