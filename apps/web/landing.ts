/**
 * The site's landing page (the root of the GitHub Pages site, beside the demo and Storybook). It is
 * written when the site is built, from the bundles the demo serves and the UI catalog, so it shows
 * every course as the demo has it: its scripts, lessons and stories, and how much of it no native
 * speaker has checked yet. Nothing on it is written by hand; a course added to the bundles appears
 * at the next deploy.
 *
 * - Its text comes from the catalog (landing.*), in the default UI locale, and the courses' and
 *   orthographies' names from the courses (ADR 0109); the page takes that locale's lang and dir.
 * - Each script shows a sentence of the course's first lessons, tagged with its own language and
 *   direction and set in its profile's fonts.
 * - It uses the demo's stylesheet (the design tokens, light and dark, and the web fonts the samples
 *   need) and the theme chosen in the app, which keeps it on the same origin (`nabu.theme`).
 *
 * - The texts the stories quote (issue #16) are credited course by course: each work with the passages read
 *   from it, the edition they were taken from, its licence and a link to it, from the bundles' `source` and
 *   `license` (a story's, or a quoted line's).
 *
 * - When the Android preview is published (ci.yml's android-preview release), a link downloads it,
 *   with its size.
 *
 *   node landing.ts <site> [<repository URL>] [--apk <URL> --apk-bytes <size>]   # after the demo is built into <site>/demo
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { draftCount } from "@nabu/core/corrections";
import { pathNodes } from "@nabu/core/learner";
import { lessonNodes, readCourse, type CourseView } from "@nabu/core/lesson";
import { allStories } from "@nabu/core/story";
import { surfaceOf } from "@nabu/core/text";
import { courseName, DEFAULT_UI_LOCALE, directionOf, fontStackFor, loadTranslator, orthographyName, uiFontStack, type MessageId, type Translator } from "@nabu/i18n";
import type { CourseNames, Fonts, TaggedText, TextSource } from "@nabu/schema";
import { coursesWithAudio } from "./audio-check.ts";

const ROOT = resolve(import.meta.dirname, "../..");
const REPOSITORY = "https://github.com/iwsfutcmd/nabu";
const numberingSystems = JSON.parse(readFileSync(join(ROOT, "packages/i18n/src/generated/numbering-systems.json"), "utf8")) as Record<string, string>;

export interface LandingOptions {
  /** The bundles directory the demo serves (index.json and a directory per course). */
  readonly bundles: string;
  /** The demo's URL from the page, ending in "/" ("demo/" on the site). */
  readonly demo: string;
  /** The demo's stylesheets, as URLs from the page. */
  readonly stylesheets: readonly string[];
  /** Storybook's URL from the page, ending in "/". */
  readonly storybook?: string;
  readonly repository?: string;
  readonly locale?: string;
  /** Courses whose clips the audio check lists (default: every course with audio in courses/). */
  readonly audioCourses?: readonly string[];
  /** The Android preview APK: its URL and size in bytes. No link without it. */
  readonly android?: { readonly href: string; readonly bytes: number };
}

interface IndexEntry {
  readonly id: string;
  readonly manifest: string;
  readonly orthographies: readonly string[];
}

/** One course as the page shows it. */
export interface LandingCourse {
  readonly id: string;
  /** Its target language and what it is called (ADR 0109): the page names it from course data. */
  readonly target: string | undefined;
  readonly names: CourseNames | undefined;
  readonly lessons: number;
  readonly stories: number;
  readonly drafts: number;
  readonly total: number;
  /** Each orthography, with a sample sentence in it and its profile's fonts. */
  readonly scripts: readonly { readonly orthography: string; readonly sample: TaggedText | undefined; readonly fonts: Fonts | undefined }[];
  /** The texts its stories quote (issue #16), in course order. */
  readonly texts: readonly QuotedText[];
}

/** A text a course's stories quote: a work from one edition under one licence, and the passages read from it. */
export interface QuotedText {
  readonly work: string;
  readonly edition: string | undefined;
  readonly url: string | undefined;
  readonly license: string;
  readonly passages: readonly string[];
}

/**
 * The texts a course's stories quote, from each story's `source` and each quoted line's: one entry per work,
 * edition, licence and link, its passages in the order the course reads them.
 */
export const quotedTexts = (course: CourseView): readonly QuotedText[] => {
  const texts = new Map<string, { readonly text: Omit<QuotedText, "passages">; readonly passages: string[] }>();
  const add = (source: TextSource, license: string): void => {
    const key = JSON.stringify([source.work, source.edition, source.url, license]);
    const entry = texts.get(key) ?? { text: { work: source.work, edition: source.edition, url: source.url, license }, passages: [] };
    texts.set(key, entry);
    if (source.passage !== undefined && !entry.passages.includes(source.passage)) entry.passages.push(source.passage);
  };
  for (const story of allStories(course)) {
    if (story.source !== undefined) add(story.source, story.license);
    for (const step of story.steps) {
      const line = step.line;
      if (line?.source !== undefined && line.license !== undefined) add(line.source, line.license);
    }
  }
  return [...texts.values()].map(({ text, passages }) => ({ ...text, passages }));
};

const slug = (orthography: string): string => orthography.replace("/", ".");

const escape = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** Words enough for a sample to show its script: a greeting of one word shows little of it. */
const SAMPLE_WORDS = 3;

/**
 * The course's sample sentence in an orthography: the first, in lesson order, with at least
 * SAMPLE_WORDS words; else its first sentence.
 */
const sampleSentence = (course: CourseView): TaggedText | undefined => {
  const forms = lessonNodes(course).flatMap(({ unit, node }) => node.sentences.flatMap((id) => unit.sentences.find((s) => s.id === id)?.forms[course.orthography]?.text ?? []));
  return forms.find((f) => f.tokens.filter((t) => t.kind === "lexical").length >= SAMPLE_WORDS) ?? forms[0];
};

/** Every course of the bundles, assembled in each of its orthographies. */
export const landingCourses = (bundles: string): readonly LandingCourse[] => {
  const index = JSON.parse(readFileSync(join(bundles, "index.json"), "utf8")) as { courses: readonly IndexEntry[] };
  return index.courses.map((entry) => {
    const dir = join(bundles, entry.manifest, "..");
    const files = new Map<string, unknown>();
    // Read once for all the course's orthographies.
    const read = (path: string): unknown => {
      if (!files.has(path)) files.set(path, JSON.parse(readFileSync(join(dir, path), "utf8")));
      return files.get(path);
    };
    const views = entry.orthographies.map((orthography) => {
      const course = readCourse(read, numberingSystems, orthography);
      if (!course.ok) throw new Error(`${entry.id} ${orthography}: ${JSON.stringify(course.error)}`);
      return course.value;
    });
    const first = views[0];
    if (first === undefined) throw new Error(`${entry.id} has no orthography`);
    const path = pathNodes(first);
    const { drafts, total } = draftCount(first.units);
    return {
      id: entry.id,
      target: first.target,
      names: first.names,
      lessons: path.filter((e) => e.kind === "lesson").length,
      stories: path.filter((e) => e.kind === "story").length,
      drafts,
      total,
      scripts: views.map((view) => ({ orthography: view.orthography, sample: sampleSentence(view), fonts: view.profiles.get(view.orthography)?.source.fonts })),
      texts: quotedTexts(first),
    };
  });
};

/** Links in a list, joined as the UI locale joins a list. */
const linkList = (t: Translator, links: readonly { readonly href: string; readonly label: string }[]): string => {
  const parts = new Intl.ListFormat(t.locale, { type: "conjunction" }).formatToParts(links.map((l) => l.label));
  let i = 0;
  return parts
    .map((p) => {
      if (p.type === "literal") return escape(p.value);
      const link = links[i++];
      return link === undefined ? escape(p.value) : `<a href="${escape(link.href)}">${escape(p.value)}</a>`;
    })
    .join("");
};

const sample = (text: TaggedText, fonts: Fonts | undefined): string => {
  const font = fontStackFor(text.lang, fonts);
  const style = `font-family: ${font.family}; line-height: ${String(font.lineHeight)}`;
  return `<p class="sample" lang="${escape(text.lang)}" dir="${directionOf(text.lang)}" style="${escape(style)}">${escape(surfaceOf(text))}</p>`;
};

const courseCard = (t: Translator, demo: string, course: LandingCourse): string => {
  const scripts = course.scripts
    .map((s) => `<li data-orthography="${escape(s.orthography)}"><a href="${escape(`${demo}#/${course.id}/${slug(s.orthography)}`)}">${escape(orthographyName(t, course, s.orthography))}</a>${s.sample === undefined ? "" : sample(s.sample, s.fonts)}</li>`)
    .join("");
  const facts = [t.format("landing.course.lessons", { count: course.lessons }), ...(course.stories > 0 ? [t.format("landing.course.stories", { count: course.stories })] : [])];
  return [
    `<li class="course" data-course="${escape(course.id)}">`,
    `<h3>${escape(courseName(t, course))}</h3>`,
    `<ul class="facts">${facts.map((f) => `<li>${escape(f)}</li>`).join("")}</ul>`,
    `<ul class="scripts">${scripts}</ul>`,
    course.drafts > 0 ? `<p class="drafts" data-drafts="${String(course.drafts)}">${escape(t.format("app.course.drafts", { drafts: course.drafts, total: course.total }))}</p>` : "",
    "</li>",
  ].join("");
};

/** An SPDX licence as the page names it: public domain in words, any other by its identifier. */
const licenseName = (t: Translator, license: string): string => (license === "LicenseRef-PublicDomain" ? t.format("landing.texts.public-domain") : license);

/** A course's quoted texts: each work with its passages, the edition, the licence and a link to the edition. */
const courseTexts = (t: Translator, course: LandingCourse): string => {
  const list = new Intl.ListFormat(t.locale, { type: "unit" });
  const items = course.texts.map((text) =>
    [
      `<li data-text-license="${escape(text.license)}">`,
      `<cite>${escape(text.work)}</cite>`,
      text.passages.length > 0 ? `<span>${escape(t.format("landing.texts.passages", { passages: list.format(text.passages) }))}</span>` : "",
      text.edition === undefined ? "" : `<span>${escape(t.format("landing.texts.edition", { edition: text.edition }))}</span>`,
      `<span>${escape(t.format("landing.texts.license", { license: licenseName(t, text.license) }))}</span>`,
      text.url === undefined ? "" : `<a href="${escape(text.url)}">${escape(t.format("landing.texts.link"))}</a>`,
      "</li>",
    ].join(""),
  );
  return `<li data-texts="${escape(course.id)}"><h3>${escape(courseName(t, course))}</h3><ul class="quoted">${items.join("")}</ul></li>`;
};

const FEATURES = [
  "landing.feature.lessons",
  "landing.feature.stories",
  "landing.feature.review",
  "landing.feature.words",
  "landing.feature.offline",
  "landing.feature.looks",
  "landing.feature.reports",
] as const satisfies readonly MessageId[];

/** The page's own styles: logical properties and the app's design tokens only. */
const styles = (t: Translator): string => {
  const ui = uiFontStack(t.locale);
  return `
body { margin: 0; color: var(--nabu-color-text); background-color: var(--nabu-color-page); font-family: ${ui.family}; line-height: ${String(ui.lineHeight)}; }
main { box-sizing: border-box; max-inline-size: 64rem; margin-inline: auto; padding-block: var(--nabu-space-5) calc(var(--nabu-space-5) * 2); padding-inline: var(--nabu-space-4); }
a { color: var(--nabu-color-accent); }
a:focus-visible { outline: 3px solid var(--nabu-color-accent); outline-offset: 2px; }
h1 { margin-block: 0 var(--nabu-space-2); font-size: 2.5rem; }
h2 { margin-block: calc(var(--nabu-space-5) * 2) var(--nabu-space-3); }
.tagline { max-inline-size: 42rem; margin-block: 0 var(--nabu-space-5); font-size: 1.25rem; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--nabu-space-3); margin-block: 0 var(--nabu-space-3); }
.open { display: inline-block; padding-block: var(--nabu-space-3); padding-inline: var(--nabu-space-5); color: var(--nabu-color-accent-text); background-color: var(--nabu-color-accent); border-radius: var(--nabu-radius-tile); font-weight: 700; text-decoration: none; }
.android { display: inline-block; padding-block: calc(var(--nabu-space-3) - 2px); padding-inline: calc(var(--nabu-space-5) - 2px); color: var(--nabu-color-accent); border: 2px solid var(--nabu-color-accent); border-radius: var(--nabu-radius-tile); font-weight: 700; text-decoration: none; }
.note { max-inline-size: 42rem; color: var(--nabu-color-muted); }
.courses { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: var(--nabu-space-4); margin: 0; padding: 0; list-style: none; }
.course { display: flex; flex-direction: column; gap: var(--nabu-space-3); padding: var(--nabu-space-4); background-color: var(--nabu-color-surface); border: 1px solid var(--nabu-color-border); border-radius: var(--nabu-radius-card); }
.course h3 { margin: 0; font-size: 1.25rem; }
.facts { display: flex; flex-wrap: wrap; gap: var(--nabu-space-1) var(--nabu-space-3); margin: 0; padding: 0; color: var(--nabu-color-muted); list-style: none; }
.scripts { display: flex; flex-direction: column; gap: var(--nabu-space-3); margin: 0; padding: 0; list-style: none; }
.sample { margin-block: var(--nabu-space-1) 0; font-size: 1.375rem; overflow-wrap: anywhere; }
.drafts { margin-block: auto 0; color: var(--nabu-color-muted); font-size: 0.875rem; }
.features, .links { margin: 0; padding-inline-start: var(--nabu-space-5); }
.features li, .links li { margin-block: var(--nabu-space-2); }
.texts { display: flex; flex-direction: column; gap: var(--nabu-space-4); margin: 0; padding: 0; list-style: none; }
.texts h3 { margin-block: 0 var(--nabu-space-2); font-size: 1.125rem; }
.quoted { margin: 0; padding-inline-start: var(--nabu-space-5); }
.quoted li { margin-block: var(--nabu-space-2); }
.quoted li > * { display: block; }
.quoted span { color: var(--nabu-color-muted); font-size: 0.875rem; }
`;
};

/** A size in bytes as the UI locale writes megabytes (92 MB). */
const megabytes = (t: Translator, bytes: number): string =>
  new Intl.NumberFormat(t.locale, { style: "unit", unit: "megabyte", unitDisplay: "short", maximumFractionDigits: 0 }).format(bytes / 1_000_000);

/** The landing page, as HTML. */
export const landingPage = async (options: LandingOptions): Promise<string> => {
  const t = await loadTranslator(options.locale ?? DEFAULT_UI_LOCALE);
  const repository = options.repository ?? REPOSITORY;
  const storybook = options.storybook ?? "storybook/";
  const collator = new Intl.Collator(t.locale);
  const courses = [...landingCourses(options.bundles)].sort((a, b) => collator.compare(courseName(t, a), courseName(t, b)));
  const withAudio = new Set(options.audioCourses ?? coursesWithAudio());
  // Straight to the audio check: it needs no debug mode, which a visitor would keep on this device.
  const audio = courses
    .filter((c) => withAudio.has(c.id))
    .map((c) => ({ href: `${options.demo}#/${c.id}/${slug(c.scripts[0]?.orthography ?? "")}/audio`, label: courseName(t, c) }));
  const name = t.format("app.name");
  const tagline = t.format("landing.tagline");
  return `<!doctype html>
<html lang="${escape(t.locale)}" dir="${t.dir}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escape(name)}</title>
<meta name="description" content="${escape(tagline)}" />
<meta name="color-scheme" content="light dark" />
<link rel="icon" href="${escape(`${options.demo}icons/nabu.svg`)}" type="image/svg+xml" />
<link rel="apple-touch-icon" sizes="180x180" href="${escape(`${options.demo}icons/apple-touch-icon.png`)}" />
<script>
  // The theme chosen in the app (Preferences, nabu.theme), before the first paint.
  try {
    var theme = localStorage.getItem("nabu.theme");
    if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
  } catch (e) {}
</script>
${options.stylesheets.map((href) => `<link rel="stylesheet" href="${escape(href)}" />`).join("\n")}
<style>${styles(t)}</style>
</head>
<body>
<main data-landing="">
<header>
<h1>${escape(name)}</h1>
<p class="tagline">${escape(tagline)}</p>
<p class="actions"><a class="open" href="${escape(options.demo)}" data-open-app="">${escape(t.format("landing.open"))}</a>${
    options.android === undefined
      ? ""
      : `<a class="android" href="${escape(options.android.href)}" type="application/vnd.android.package-archive" data-android="">${escape(t.format("landing.android"))}</a>`
  }</p>
${options.android === undefined ? "" : `<p class="note" data-android-note="">${escape(t.format("landing.android.note", { size: megabytes(t, options.android.bytes) }))}</p>`}
</header>
<section aria-labelledby="courses">
<h2 id="courses">${escape(t.format("landing.courses.title"))}</h2>
<p class="note">${escape(t.format("landing.courses.note"))}</p>
<ul class="courses">${courses.map((c) => courseCard(t, options.demo, c)).join("")}</ul>
</section>
<section aria-labelledby="features">
<h2 id="features">${escape(t.format("landing.features.title"))}</h2>
<ul class="features">${FEATURES.map((key) => `<li>${escape(t.format(key))}</li>`).join("")}</ul>
</section>
${
    courses.some((c) => c.texts.length > 0)
      ? `<section aria-labelledby="texts">
<h2 id="texts">${escape(t.format("landing.texts.title"))}</h2>
<p class="note">${escape(t.format("landing.texts.note"))}</p>
<ul class="texts">${courses
          .filter((c) => c.texts.length > 0)
          .map((c) => courseTexts(t, c))
          .join("")}</ul>
</section>
`
      : ""
  }<section aria-labelledby="contribute">
<h2 id="contribute">${escape(t.format("landing.contribute.title"))}</h2>
<ul class="links">
<li><a href="${escape(`${repository}/blob/main/courses/REVIEW.md`)}">${escape(t.format("landing.contribute.review"))}</a></li>
${audio.length > 0 ? `<li data-audio-check="">${escape(t.format("landing.contribute.audio"))} ${linkList(t, audio)}</li>` : ""}
<li><a href="${escape(storybook)}">${escape(t.format("landing.contribute.storybook"))}</a></li>
<li><a href="${escape(`${options.demo}?ui=ar-XB`)}">${escape(t.format("landing.contribute.rtl"))}</a></li>
<li><a href="${escape(`${options.demo}?ui=en-XA`)}">${escape(t.format("landing.contribute.long"))}</a></li>
<li><a href="${escape(repository)}">${escape(t.format("landing.contribute.source"))}</a></li>
</ul>
</section>
</main>
</body>
</html>
`;
};

/**
 * The demo's stylesheets, as URLs under `demo`: those its built index.html links (base "./" or "/"),
 * and the stylesheets of the fonts the app loads with their text (assets/fonts-*.css: the Han
 * families, ADR 0119), which the samples need from the start.
 */
export const demoStylesheets = (demoIndex: string, demo: string): readonly string[] => {
  const linked = [...readFileSync(demoIndex, "utf8").matchAll(/<link\s+rel="stylesheet"[^>]*\shref="([^"]+)"/gu)].map((m) => (m[1] ?? "").replace(/^\.?\//u, ""));
  const assets = join(dirname(demoIndex), "assets");
  const fonts = existsSync(assets) ? readdirSync(assets).filter((f) => /^fonts-.+\.css$/u.test(f)).map((f) => `assets/${f}`) : [];
  return [...linked, ...fonts.filter((f) => !linked.includes(f))].map((path) => `${demo}${path}`);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values, positionals } = parseArgs({ options: { apk: { type: "string" }, "apk-bytes": { type: "string" } }, allowPositionals: true });
  const [site, repository] = positionals;
  const raw = values["apk-bytes"];
  const bytes = raw !== undefined && /^[0-9]+$/u.test(raw) ? Number.parseInt(raw, 10) : undefined;
  if (site === undefined || (values.apk === undefined) !== (raw === undefined) || (raw !== undefined && !(bytes !== undefined && Number.isSafeInteger(bytes) && bytes > 0))) {
    process.stderr.write("usage: node landing.ts <site> [<repository URL>] [--apk <URL> --apk-bytes <size>]\n");
    process.exit(2);
  }
  const root = resolve(site);
  const html = await landingPage({
    bundles: join(root, "demo", "bundles"),
    demo: "demo/",
    stylesheets: demoStylesheets(join(root, "demo", "index.html"), "demo/"),
    ...(repository === undefined ? {} : { repository }),
    ...(values.apk === undefined || bytes === undefined ? {} : { android: { href: values.apk, bytes } }),
  });
  writeFileSync(join(root, "index.html"), html);
  process.stdout.write(`landing page → ${join(root, "index.html")}\n`);
}
