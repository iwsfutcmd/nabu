import type { OrthographyProfile, SchemeId, TaggedText } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { demoExercise } from "../src/demo/fixtures.ts";
import { AnswerInput } from "../src/player/AnswerInput.tsx";
import { T } from "../src/T.tsx";
import { NabuUiProvider } from "../src/context.tsx";
import { DEMO_ORTHOGRAPHIES } from "../src/demo/profiles.ts";
import { render, translator } from "./render.tsx";
import { parse } from "yaml";
import chgArab from "../../../profiles/chg-Arab.standard.yaml?raw";
import styles from "../src/T.module.css";

/** A reading boxed over its word (an ink-lifted script's), as the stylesheet names its class. */
const READING = styles.reading;

const attr = (html: string, name: string): string | undefined => new RegExp(`${name}="([^"]*)"`).exec(html)?.[1];

describe("<T>", () => {
  it("sets lang from the tag and dir from the script", () => {
    const fa = render(<T text={demoExercise("fa").answer} />);
    expect(attr(fa, "lang")).toBe("fa-Arab-IR");
    expect(attr(fa, "dir")).toBe("rtl");
    expect(attr(fa, "data-script")).toBe("Arab");
    const uz = render(<T text={demoExercise("uz-Latn").answer} />);
    expect(attr(uz, "dir")).toBe("ltr");
    const apc = render(<T text={demoExercise("apc-Arab").answer} />);
    expect(attr(apc, "dir")).toBe("rtl");
  });

  it("keeps a script without italics upright inside italic surroundings, and lets one with them inherit", () => {
    for (const target of ["fa", "apc-Arab", "yue-Hant-HK"] as const) expect(render(<T text={demoExercise(target).answer} />)).toContain('data-upright=""');
    expect(render(<T text={demoExercise("uz-Latn").answer} />)).not.toContain("data-upright");
  });

  it("uses the orthography profile's fonts and line height", () => {
    const fa = render(<T text={demoExercise("fa").answer} />);
    expect(fa).toContain("--nabu-text-font:&quot;Vazirmatn&quot;, &quot;Noto Naskh Arabic&quot;, sans-serif");
    expect(fa).toContain("--nabu-text-line-height:1.9");
  });

  it("keeps an orthography's faces for text in its script: a Latin reading of Persian takes the Latin stack", () => {
    const fa = demoExercise("fa").answer;
    const reading = { lang: "fa-Latn", orthography: fa.orthography, tokens: [{ surface: "\u02bfali", kind: "lexical" }] } as unknown as TaggedText;
    const html = render(<T text={reading} />);
    expect(html).toContain("--nabu-text-font:&quot;Noto Sans&quot;, sans-serif");
    expect(attr(html, "dir")).toBe("ltr");
  });

  it("sets a run of the language taught that a text quotes apart: its tag, its direction, its face (ADR 0161)", () => {
    const quote = { lang: "fa-Arab-IR", orthography: "fa-Arab/standard" };
    // A form's name in English citing Persian: was (بود-): we.
    const label = {
      lang: "en-Latn",
      orthography: "en-Latn/standard",
      tokens: [
        { surface: "was", kind: "lexical" },
        { surface: " ", kind: "space" },
        { surface: "(", kind: "punct" },
        { surface: "\u0628\u0648\u062f", kind: "lexical", quote },
        { surface: "-", kind: "punct", quote },
        { surface: ")", kind: "punct" },
        { surface: ":", kind: "punct" },
        { surface: " ", kind: "space" },
        { surface: "we", kind: "lexical" },
      ],
    } as unknown as TaggedText;
    const html = render(<T text={label} highlight={[3]} />);
    const run = /<span lang="fa-Arab-IR" dir="rtl"[^>]*data-quote="fa-Arab\/standard"[^>]*>(.*?)<\/span><\/span>/u.exec(html);
    expect(run).not.toBeNull();
    // The cited stem and its hyphen, and nothing of the English around them; each token keeps its index.
    expect(run?.[0]).toContain('data-index="3"');
    expect(run?.[0]).toContain(">-<");
    expect(run?.[0]).not.toContain("(");
    expect(run?.[0]).toContain("--nabu-text-font:&quot;Vazirmatn&quot;, &quot;Noto Naskh Arabic&quot;, sans-serif");
    expect(run?.[0]).toContain('data-upright=""');
    // The text around it stays English, in its own face.
    expect(attr(html, "lang")).toBe("en-Latn");
    expect(html).toContain("--nabu-text-font:&quot;Noto Sans&quot;, sans-serif");
  });

  it("falls back to the script's stack without a profile", () => {
    expect(render(<T text={demoExercise("uz-Latn").prompt} />)).toContain("--nabu-text-font:&quot;Noto Sans&quot;, sans-serif");
  });

  it("wraps whole tokens, never single letters of a cursive word", () => {
    const html = render(<T text={demoExercise("fa").answer} />);
    // ک\u200Cتاب\u200Cها is one span whose only content is the whole word, ZWNJ included.
    expect(html).toContain('data-kind="lexical" data-index="0">کتاب\u200Cها</span>');
    expect(html.match(/data-kind="lexical"/g)).toHaveLength(4);
  });

  it("renders ruby only when a layer is chosen", () => {
    const yue = demoExercise("yue-Hant-HK").answer;
    expect(render(<T text={yue} />)).not.toContain("<ruby");
    const html = render(<T text={yue} ruby={"jyutping" as SchemeId} />);
    expect(html).toContain("<ruby");
    expect(html).toContain("我<rt>ngo5</rt>哋<rt>dei6</rt>");
  });

  it("tags each ruby layer with its own language (ADR 0071)", () => {
    const text = {
      lang: "lzh-Hant",
      orthography: "lzh-Hant/standard",
      tokens: [
        {
          surface: "君子",
          kind: "lexical",
          ruby: {
            pinyin: [
              { base: "君", text: "jūn" },
              { base: "子", text: "zǐ" },
            ],
            baxter: [
              { base: "君", text: "kjun" },
              { base: "子", text: "tsiX" },
            ],
          },
        },
      ],
    } as unknown as TaggedText;
    expect(render(<T text={text} ruby={"pinyin" as SchemeId} />)).toContain('君<rt lang="zh-Latn-pinyin" dir="ltr" data-script="Latn">jūn</rt>子<rt lang="zh-Latn-pinyin" dir="ltr" data-script="Latn">zǐ</rt>');
    expect(render(<T text={text} ruby={"baxter" as SchemeId} />)).toContain('君<rt lang="ltc-Latn-x-baxter" dir="ltr" data-script="Latn">kjun</rt>子<rt lang="ltc-Latn-x-baxter" dir="ltr" data-script="Latn">tsiX</rt>');
    // Latin readings are set in the Latin face, whose tone letters (ū, ǖ) the CJK face lacks.
    expect(render(<T text={text} ruby={"pinyin" as SchemeId} />)).toContain("--nabu-ruby-font:&quot;Noto Sans&quot;, sans-serif");
    expect(render(<T text={text} />)).not.toContain("--nabu-ruby-font");
  });

  it("sets a word-level reading over the whole word, right to left (Chaghatay, ADR 0129)", () => {
    const chg = parse(chgArab) as OrthographyProfile;
    const zwnj = String.fromCodePoint(0x200c);
    const word = `میوه${zwnj}سی`;
    const text = {
      lang: "chg-Arab",
      orthography: "chg-Arab/standard",
      tokens: [{ surface: word, kind: "lexical", ruby: { schluessel: [{ base: word, text: "mewäsi" }] } }],
    } as unknown as TaggedText;
    const html = render(
      <NabuUiProvider translator={translator()} orthographies={new Map([[chg.id, chg]])}>
        <T text={text} ruby={"schluessel" as SchemeId} />
      </NabuUiProvider>,
    );
    // One base, the cursive word with its half-space, under one Latin reading tagged as the profile says.
    expect(html.match(/<ruby/gu)).toHaveLength(1);
    // The reading reads left to right inside the right-to-left word: its own direction, isolated.
    expect(html).toContain(`${word}<rt lang="chg-Latn" dir="ltr" data-script="Latn"><span class="${READING}" data-reading="">mewäsi</span></rt>`);
    expect(attr(html, "dir")).toBe("rtl");
  });

  it("keeps a reading's neutral marks in place: the dot for a written letter stays first (ADR 0141)", () => {
    const chg = parse(chgArab) as OrthographyProfile;
    // تاغ read with only its open letters: t is written, so "·aǧ", never "aǧ ·" (the RTL word's direction).
    const text = {
      lang: "chg-Arab",
      orthography: "chg-Arab/standard",
      tokens: [{ surface: "تاغ", kind: "lexical", ruby: { schluessel: [{ base: "تاغ", text: "\u00B7aǧ" }] } }],
    } as unknown as TaggedText;
    const html = render(
      <NabuUiProvider translator={translator()} orthographies={new Map([[chg.id, chg]])}>
        <T text={text} ruby={"schluessel" as SchemeId} />
      </NabuUiProvider>,
    );
    expect(html).toContain(`<rt lang="chg-Latn" dir="ltr" data-script="Latn"><span class="${READING}" data-reading="">\u00B7aǧ</span></rt>`);
  });

  it("sets a typed answer in the orthography's own face, not the chrome's (ADR 0129)", () => {
    const field = (base: { lang: string; orthography: string }): string =>
      render(<AnswerInput value="" base={base as unknown as Pick<TaggedText, "lang" | "orthography">} dir="rtl" label="Answer" disabled={false} extraKeys={[]} onInput={() => undefined} onCompositionStart={() => undefined} onCompositionEnd={() => undefined} onSubmit={() => undefined} />);
    expect(field({ lang: "fa-Arab-IR", orthography: "fa-Arab/standard" })).toContain("--nabu-input-font:&quot;Vazirmatn&quot;, &quot;Noto Naskh Arabic&quot;, sans-serif");
    // lzh is typed in its Ming face, a quarter larger, as its text is set.
    const lzh = field({ lang: "lzh-Hant", orthography: "lzh-Hant/standard" });
    expect(lzh).toContain("--nabu-input-font:&quot;Noto Serif TC&quot;");
    expect(lzh).toContain("--nabu-input-scale:1.25");
    // The profile's line height too, so that tall letters (Nastaliq's) are not clipped by the field.
    expect(lzh).toContain("--nabu-input-line-height:1.7");
    expect(field({ lang: "uz-Latn", orthography: "uz-Latn/standard" })).not.toContain("--nabu-input-line-height");
  });

  it("sets an orthography's text larger where its profile says so (Classical Chinese, ADR 0071)", () => {
    const lzh = { lang: "lzh-Hant", orthography: "lzh-Hant/standard", tokens: [{ surface: "善", kind: "lexical" }] } as unknown as TaggedText;
    const html = render(<T text={lzh} />);
    expect(html).toContain("data-scaled");
    expect(html).toContain("--nabu-text-scale:1.25");
    // Other courses are set at the size around them, as before.
    const yue = render(<T text={demoExercise("yue-Hant-HK").answer} />);
    expect(yue).not.toContain("data-scaled");
    expect(yue).not.toContain("--nabu-text-scale");
  });

  it("marks only the language being learned for the learner's text size (ADR 0071)", () => {
    const lzh = { lang: "lzh-Hant", orthography: "lzh-Hant/standard", tokens: [{ surface: "善", kind: "lexical" }] } as unknown as TaggedText;
    const en = { lang: "en-Latn", orthography: "en-Latn/standard", tokens: [{ surface: "good", kind: "lexical" }] } as unknown as TaggedText;
    const inCourse = (text: TaggedText): string =>
      render(
        <NabuUiProvider translator={translator()} orthographies={DEMO_ORTHOGRAPHIES} targets={new Set(["lzh-Hant/standard"])}>
          <T text={text} />
        </NabuUiProvider>,
      );
    expect(inCourse(lzh)).toContain("data-target");
    expect(inCourse(en)).not.toContain("data-target");
    // Outside a course nothing is a target.
    expect(render(<T text={lzh} />)).not.toContain("data-target");
  });

  it("sets sitelen pona in its own face, a word a box, with each logograph's word as ruby (ADR 0086)", () => {
    const sp = {
      lang: "tok-Qaap",
      orthography: "tok-Qaap/sitelen-pona",
      tokens: [
        { surface: "\u{F1934}", kind: "lexical", lexemes: [{ lexeme: "lexeme:mi" }], ruby: { lasina: [{ base: "\u{F1934}", text: "mi" }] } },
        { surface: "\u{F1936}", kind: "lexical", lexemes: [{ lexeme: "lexeme:moku" }], ruby: { lasina: [{ base: "\u{F1936}", text: "moku" }] } },
      ],
    } as unknown as TaggedText;
    const html = render(
      <NabuUiProvider translator={translator()} orthographies={DEMO_ORTHOGRAPHIES}>
        <T text={sp} ruby={"lasina" as SchemeId} />
      </NabuUiProvider>,
    );
    expect(attr(html, "lang")).toBe("tok-Qaap");
    expect(attr(html, "dir")).toBe("ltr");
    expect(attr(html, "data-script")).toBe("Qaap");
    expect(html).toContain("--nabu-text-font:&quot;sitelen seli kiwen juniko&quot;, sans-serif");
    expect(html).toContain("<rt");
    expect(html).toContain(">moku</rt>");
  });

  it("marks short numbers for tate-chū-yoko", () => {
    const text = {
      lang: "yue-Hant-HK",
      orthography: "yue-Hant-HK/standard",
      tokens: [
        { surface: "12", kind: "number" },
        { surface: "點", kind: "lexical" },
        { surface: "2026", kind: "number" },
      ],
    } as unknown as TaggedText;
    const html = render(<T text={text} />);
    expect(html.match(/data-tcy="true"/g)).toHaveLength(1);
  });

  it("marks the word a clip is saying apart from a wrong one (P7)", () => {
    const fa = demoExercise("fa").answer;
    const spoken = render(<T text={fa} current={1} />);
    expect(spoken.match(/data-current="true"/g)).toHaveLength(1);
    expect(spoken).toContain('data-index="1" data-current="true"');
    expect(spoken).not.toContain("data-highlight");
    // A tappable word (a story line) says so too.
    const tappable = render(<T text={fa} current={0} onTokenPress={() => undefined} />);
    expect(tappable).toMatch(/<button[^>]*data-index="0"[^>]*data-current="true"/u);
    // Nothing is said: nothing is marked.
    expect(render(<T text={fa} />)).not.toContain("data-current");
  });
});
