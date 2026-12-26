# profiles/

What Nabu makes of each orthography, one YAML file each: what a learner may write, how a slip is judged, which reading is
shown and when it fades, input aids, fonts, speech settings. What is true of the orthography itself is Katantra's
(`packages/katantra/languages/<lang>/orthographies/`): its letters, how it spells a form, what it writes of the sound, and
which spellings are one word. The two halves joined are an orthography profile (ADR 0193), validated against
`schemas/orthography-profile.schema.json`; bundles ship it whole.

A profile with id `<lang>/<slug>` is `<lang>.<slug>.yaml` in both folders. Read one with `readProfile`
(`@nabu/core/read-profile`, Node) or `nabu.profiles.read_profile` (Python): never one of its files alone. In a browser or a
test, `joinProfile` (`@nabu/core`) takes the two parsed.

## How they join

Nabu's file names what it uses by the id Katantra's gives it, and says only what it adds. A key both would state is an
error (`conformance/join-profile.json`).

| Katantra's orthography | Here | In the profile |
| --- | --- | --- |
| `folds: [{id: kashida, remove: …}]` | `normalize: [{fold: kashida}]` | the fold as a step, where it stands |
| `variants: [{id, map}]` | `match.equivalences: [{id, policy, note}]` | both. A variant not named here is not accepted. |
| `marks: {set, optional, …}` | `match.marks: {policy, note, …}` | both |
| `joins`, `contrasts` | `match.joins`, `match.typo.contrasts`: `{id, note}` | both |
| `layers: [{id, kind, scheme, spell}]` | `annotations: [{id, toggle, default, …}]` | both |
| `signs`, `subjoins` | `scriptTrack: {reading}` | `scriptTrack.marks`, `.subjoins` |
| `case`, `zwnj` | `match` | `match.case`, `match.zwnj.equivalents` |
| `lang`, `exemplars`, `letters`, `spell`, `sound`, `stress`, `correspondences`, `writing`, `shapes` | – | as they are |

Policies marked **REVIEW** await linguistic sign-off.

## Where the rest went

- Reading schemes (ADR 0109): `packages/katantra/schemes/`. `pnpm codegen` copies them into `@nabu/schema/schemes`.
- Character tables (Katantra's `npm run characters`) and keyboard layouts (ADR 0025): `packages/katantra/characters/` and `keyboards/`.
- The sound statement (ADR 0148) is described in Katantra's `spec/sound.md`. Grading reads it (ADR 0148, "What a miss is";
  `grade` in `packages/core/src/match/grade.ts`), and the learner fold counts misses by correspondence
  (`<profile id>:<id>`). `spelling-choice`, `char-read`, `reading-feature` and minimal ruby take their options from it.
- `shapes: {ך: כ, …}` (ADR 0172, amended 2026-12-22) says that a letter is another shape of an ordinary one. The pipeline
  names a reading atom by the ordinary letter (`nabu atoms`); it changes no grading, card or shown text.
