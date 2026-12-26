# Derived fonts

Fonts that are on no `@fontsource` package are built, never committed (ADR 0151). `manifest.json` lists
each: its source (a URL pinned by commit and sha256), its license (the same), its subset and its output,
whose sha256 is pinned too. `pnpm fonts` (turbo's `fonts` task, or `node scripts/fonts.ts` in this
package) writes them into `built/` (gitignored) with the license text beside each, through
`cd pipeline && uv run nabu fonts build`: fontTools and brotli are pinned in the pipeline's uv lock (the
`fonts` group), and fetched sources are cached in `.cache/fonts` (`NABU_FONTS_CACHE`).

Storybook's `build-storybook` and the web app's `build` build them first and fail without them: sitelen
pona is written in private-use code points, so without its font every word is a box. `pnpm dev` and
`pnpm storybook` go on without them, and say so.

`pnpm license-check` reads the manifest: every font's license must be OFL-1.1 or a permissive license,
and a built font's license text must say so.

## sitelen seli kiwen juniko

The face for Toki Pona in sitelen pona (`tok-Qaap/sitelen-pona`, ADR 0086), version 2.3 by Rebecca
Bettencourt (Kreative Software), OFL-1.1: the sitelen pona block, the space and the ideographic space,
the colon and ZWJ, with every layout feature, as WOFF2. The build is pyftsubset's

```sh
pyftsubset sitelenselikiwenjuniko.ttf --unicodes="U+0020,U+003A,U+200D,U+3000,U+F1900-F19FF" \
  --layout-features='*' --flavor=woff2 --name-IDs='*' --name-legacy --name-languages='*' \
  --output-file=sitelen-seli-kiwen-juniko.woff2
```

with fontTools 4.69.1 and brotli 1.2.1, which gives the subset that was committed before, byte for byte.

## Adding or updating a font

Put the new source's URL (pinned by a commit, never a branch) and sha256 in the manifest, and its
license's, each with the same file on another host in `mirrors` (jsDelivr serves any GitHub commit): a host
too busy to answer then fails no build (#664). Run `pnpm fonts`: it fails with the output's new sha256. Run the visual matrix
(`pnpm test:visual:docker`); if the change is the one meant, pin that sha256 and update the baselines.
Bumping fontTools or brotli in the uv lock is the same: the build fails until the output is re-pinned.
