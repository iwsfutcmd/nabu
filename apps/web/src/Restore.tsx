/**
 * Where progress is kept, and getting it back (S6 in the 2026-11 review, extended with selective
 * import and overwrite):
 *
 * - DeviceCopy says what holds the learner's progress as it is: this browser, kept for good (the
 *   browser granted persistent storage) or not (it may clear site data to free space, or after
 *   weeks without a visit, as Safari does); the app on this phone; or nothing past this window.
 * - Restore takes back a file saved with "Download my learning data" (`nabu-backup.json` or legacy
 *   `nabu-events.jsonl`), the account's download, or backup text pasted from another browser (such
 *   as Chrome on iOS into an installed Home Screen PWA). Every event is checked against the schema;
 *   the learner sees every course, goal history and preference block in the backup and can choose
 *   per section whether to import/merge, overwrite local data, or skip.
 */
import { courseName, type Named } from "@nabu/i18n";
import type { LearnerEvent } from "@nabu/schema";
import { useTranslator } from "@nabu/ui";
import { useEffect, useMemo, useState, type JSX } from "react";
import { Button, FileTrigger, Label, Radio, RadioGroup, Text, TextArea, TextField } from "react-aria-components";
import styles from "./App.module.css";
import type { DevicePreferences } from "./backup.ts";
import { isNative } from "./platform.ts";
import { applyTextSize, applyTheme, storedTextSize, storedTheme } from "./Preferences.tsx";
import {
  applyImport,
  defaultSelection,
  eventValidator,
  hasAnyOption,
  hasAnyOverwrite,
  hasSelectedWork,
  inNewShape,
  inspectImport,
  oldEventValidator,
  readBackupFile,
  readDevicePreferences,
  type EventGroupSummary,
  type ImportMode,
  type ImportPreview,
  type ImportSelection,
  type PreferencesImportSummary,
} from "./restore.ts";
import { bundleAliases } from "./upgrade-log.ts";
import type { EventStore } from "./store.ts";
import type { Sync } from "./sync.ts";

type Translator = ReturnType<typeof useTranslator>;

/** What holds this device's progress: in memory only, the app, a browser that keeps it, or one that may not. */
type Keeping = "memory" | "app" | "kept" | "at-risk";

const KEEPING = { memory: "app.store.memory", app: "app.progress.app", kept: "app.progress.kept", "at-risk": "app.progress.at-risk" } as const;

export const DeviceCopy = ({ store }: { store: EventStore }): JSX.Element | null => {
  const t = useTranslator();
  const [keeping, setKeeping] = useState<Keeping | undefined>(() => (!store.persistent ? "memory" : isNative() ? "app" : undefined));
  useEffect(() => {
    if (keeping !== undefined) return;
    let live = true;
    void store.durable().then((kept) => {
      if (live) setKeeping(kept ? "kept" : "at-risk");
    });
    return () => {
      live = false;
    };
  }, [store, keeping]);
  // Asked as the store opened: known in a moment. Nothing is said until it is.
  if (keeping === undefined) return null;
  return (
    <p className={styles.muted} data-device-copy={keeping}>
      {t.format(KEEPING[keeping])}
    </p>
  );
};

/** The courses a file holds, by the names the courses give themselves (ADR 0109). */
const courseNames = (t: Translator, courseIds: readonly string[], courses: readonly Named[]): string => {
  const names = courseIds.map((id) => courseName(t, courses.find((c) => c.id === id) ?? { id }));
  return new Intl.ListFormat(t.locale, { type: "conjunction" }).format(names);
};

const isMode = (value: string): value is ImportMode => value === "skip" || value === "merge" || value === "overwrite";

interface SectionRowProps {
  readonly itemId: string;
  readonly title: string;
  readonly detail: string;
  readonly canMerge: boolean;
  readonly canOverwrite: boolean;
  readonly mode: ImportMode;
  readonly onChange: (mode: ImportMode) => void;
}

const SectionRow = ({ itemId, title, detail, canMerge, canOverwrite, mode, onChange }: SectionRowProps): JSX.Element => {
  const t = useTranslator();
  const editable = canMerge || canOverwrite;
  return (
    <li className={styles.restoreItem} data-restore-item={itemId} data-restore-mode={mode}>
      <div className={styles.restoreItemHead}>
        <span className={styles.restoreItemTitle}>{title}</span>
        <span className={styles.restoreItemDetail}>{detail}</span>
      </div>
      {editable && (
        <RadioGroup
          className={styles.restoreModes}
          orientation="horizontal"
          aria-label={title}
          value={mode}
          onChange={(v) => {
            if (isMode(v)) onChange(v);
          }}
        >
          {canMerge && (
            <Radio value="merge" className={styles.restoreMode} data-restore-choice="merge">
              {t.format(canOverwrite ? "app.restore.mode-merge" : "app.restore.mode-import")}
            </Radio>
          )}
          {canOverwrite && (
            <Radio value="overwrite" className={styles.restoreMode} data-restore-choice="overwrite">
              {t.format("app.restore.mode-overwrite")}
            </Radio>
          )}
          <Radio value="skip" className={styles.restoreMode} data-restore-choice="skip">
            {t.format("app.restore.mode-skip")}
          </Radio>
        </RadioGroup>
      )}
    </li>
  );
};

const groupDetail = (t: Translator, g: EventGroupSummary): string => {
  if (g.existing === 0) return t.format("app.restore.item-fresh", { incoming: g.incoming });
  if (!g.canMerge && !g.canOverwrite) return t.format("app.restore.item-same", { incoming: g.incoming });
  return t.format("app.restore.item-mixed", { incoming: g.incoming, fresh: g.fresh, existing: g.existing });
};

const preferencesDetail = (t: Translator, p: PreferencesImportSummary): string => {
  if (!p.canMerge && !p.canOverwrite) return t.format("app.restore.preferences-same", { count: p.incoming });
  if (!p.canOverwrite) return t.format("app.restore.preferences-fresh", { count: p.addable });
  if (p.addable === 0 && p.conflicts === 0 && p.localOnly > 0) return t.format("app.restore.preferences-local-only", { incoming: p.incoming, localOnly: p.localOnly });
  return t.format("app.restore.preferences-diff", { incoming: p.incoming, addable: p.addable, conflicts: p.conflicts });
};

type Stage =
  | { readonly tag: "idle" }
  | { readonly tag: "reading" }
  /** The backup read: its events, optional preferences, invalid entries, per-section preview, and current choices. */
  | {
      readonly tag: "found";
      readonly events: readonly LearnerEvent[];
      readonly preferences: DevicePreferences | undefined;
      readonly invalid: number;
      readonly preview: ImportPreview;
      readonly selection: ImportSelection;
    }
  | { readonly tag: "adding" }
  | { readonly tag: "done"; readonly added: number; readonly removed: number; readonly preferencesChanged: number }
  /** No learner event or preference in it at all. */
  | { readonly tag: "empty" }
  | { readonly tag: "unreadable" };

const doneText = (t: Translator, added: number, removed: number, preferencesChanged: number): string => {
  const parts: string[] = [];
  if (removed > 0 && added > 0) parts.push(t.format("app.restore.done-replaced", { added, removed }));
  else if (removed > 0) parts.push(t.format("app.restore.done-removed-only", { removed }));
  else if (added > 0 || preferencesChanged === 0) parts.push(t.format("app.restore.done", { count: added }));
  if (preferencesChanged > 0) parts.push(t.format("app.restore.done-preferences"));
  return parts.join(" ");
};

export const Restore = ({ store, sync, courses, signedIn = false }: { store: EventStore; sync: Sync; courses: readonly Named[]; signedIn?: boolean }): JSX.Element => {
  const t = useTranslator();
  const [stage, setStage] = useState<Stage>({ tag: "idle" });
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const collator = useMemo(() => new Intl.Collator(t.locale), [t.locale]);

  const readText = async (text: string): Promise<void> => {
    setStage({ tag: "reading" });
    try {
      const [valid, validOld] = await Promise.all([eventValidator(), oldEventValidator()]);
      const found = readBackupFile(text, valid, validOld);
      const { invalid, preferences } = found;
      // A file from before the lexical model: its events are rewritten as they are read.
      const events = await inNewShape(found, bundleAliases(`${import.meta.env.BASE_URL}bundles/`));
      if (events.length === 0 && preferences === undefined) {
        setStage({ tag: "empty" });
        return;
      }
      const existingEvents = await store.allEvents();
      const preview = inspectImport(events, preferences, existingEvents, readDevicePreferences());
      setPasting(false);
      setPasted("");
      setStage({ tag: "found", events, preferences, invalid, preview, selection: defaultSelection(preview) });
    } catch {
      setStage({ tag: "unreadable" });
    }
  };

  const readFile = async (file: File): Promise<void> => {
    try {
      await readText(await file.text());
    } catch {
      setStage({ tag: "unreadable" });
    }
  };

  const apply = async (current: Extract<Stage, { readonly tag: "found" }>): Promise<void> => {
    setStage({ tag: "adding" });
    try {
      const result = await applyImport(store, current.events, current.preferences, current.selection);
      if (result.preferencesChanged > 0) {
        applyTheme(storedTheme());
        applyTextSize(storedTextSize());
      }
      // Open views replay, and with an account the next sync sends what came in.
      sync.added();
      setStage({ tag: "done", ...result });
    } catch {
      setStage({ tag: "unreadable" });
    }
  };

  const busy = stage.tag === "reading" || stage.tag === "adding";
  const actionable = stage.tag === "found" && hasAnyOption(stage.preview);
  const hasWork = stage.tag === "found" && hasSelectedWork(stage.preview, stage.selection);
  const overwriting = stage.tag === "found" && hasAnyOverwrite(stage.selection);

  const sortedCourses =
    stage.tag === "found"
      ? [...stage.preview.courses].sort((a, b) =>
          collator.compare(
            courseName(t, courses.find((c) => c.id === a.course) ?? { id: a.course }),
            courseName(t, courses.find((c) => c.id === b.course) ?? { id: b.course }),
          ),
        )
      : [];

  return (
    <div data-restore={stage.tag}>
      <div className={styles.links}>
        <FileTrigger
          onSelect={(files) => {
            const file = files?.[0];
            if (file !== undefined) void readFile(file);
          }}
          data-restore-input=""
        >
          <Button className={styles.textButton} isDisabled={busy} data-action="restore">
            {t.format("app.progress.restore")}
          </Button>
        </FileTrigger>
        <Button
          className={styles.textButton}
          isDisabled={busy}
          onPress={() => {
            setPasting((open) => !open);
            if (stage.tag !== "idle") setStage({ tag: "idle" });
          }}
          aria-expanded={pasting}
          data-action="restore-paste"
        >
          {t.format("app.progress.paste")}
        </Button>
      </div>
      {pasting && stage.tag !== "found" && (
        <div className={styles.form} data-restore-paste-form="">
          <TextField className={styles.field} value={pasted} onChange={setPasted} name="backup">
            <Label className={styles.label}>{t.format("app.restore.paste-label")}</Label>
            <TextArea className={`${styles.input} ${styles.pasteArea}`} dir="ltr" spellCheck={false} rows={4} data-field="restore-paste" />
            <Text slot="description" className={styles.muted}>
              {t.format("app.restore.paste-hint")}
            </Text>
          </TextField>
          <div className={styles.links}>
            <Button className={styles.button} isDisabled={busy || pasted.trim() === ""} onPress={() => void readText(pasted)} data-action="restore-paste-read">
              {t.format("app.restore.paste-read")}
            </Button>
            <Button
              className={styles.textButton}
              onPress={() => {
                setPasting(false);
                setPasted("");
              }}
              data-action="restore-paste-cancel"
            >
              {t.format("app.restore.cancel")}
            </Button>
          </div>
        </div>
      )}
      {/* What the backup holds, and how it went, is said as it changes; the choices follow it. */}
      <div role="status">
        {stage.tag === "found" && (
          <div className={styles.form} data-restore-found={stage.preview.totalEvents} data-restore-new={stage.preview.totalFresh} data-restore-invalid={stage.invalid}>
            {stage.preview.courses.length > 0 ? (
              <p className={styles.formIntro}>
                {t.format("app.restore.found", {
                  count: stage.preview.totalEvents,
                  courses: courseNames(
                    t,
                    sortedCourses.map((c) => c.course),
                    courses,
                  ),
                })}
              </p>
            ) : stage.preview.goal !== undefined ? (
              <p className={styles.formIntro}>{t.format("app.restore.found-goal", { count: stage.preview.goal.incoming })}</p>
            ) : stage.preview.preferences !== undefined ? (
              <p className={styles.formIntro}>{t.format("app.restore.found-preferences", { count: stage.preview.preferences.incoming })}</p>
            ) : null}
            {stage.preview.totalEvents > 0 && (
              <p className={styles.formIntro}>
                {stage.preview.totalFresh > 0 ? t.format("app.restore.new", { count: stage.preview.totalFresh }) : t.format("app.restore.none-new")}
              </p>
            )}
            {stage.invalid > 0 && <p className={styles.formIntro}>{t.format("app.restore.invalid", { count: stage.invalid })}</p>}
          </div>
        )}
        {stage.tag === "done" && (
          <p className={styles.notice} data-restored={stage.added} data-restored-removed={stage.removed} data-restored-preferences={stage.preferencesChanged}>
            {doneText(t, stage.added, stage.removed, stage.preferencesChanged)}
          </p>
        )}
        {stage.tag === "empty" && (
          <p className={styles.notice} data-restore-error="empty">
            {t.format("app.restore.empty")}
          </p>
        )}
        {stage.tag === "unreadable" && (
          <p className={styles.notice} data-restore-error="unreadable">
            {t.format("app.restore.unreadable")}
          </p>
        )}
      </div>
      {stage.tag === "found" && actionable && (
        <div className={styles.form} data-restore-options="">
          <p className={styles.formIntro}>{t.format("app.restore.choose")}</p>
          <ul className={styles.restoreItems}>
            {sortedCourses.map((c) => (
              <SectionRow
                key={c.course}
                itemId={`course:${c.course}`}
                title={courseName(t, courses.find((x) => x.id === c.course) ?? { id: c.course })}
                detail={groupDetail(t, c)}
                canMerge={c.canMerge}
                canOverwrite={c.canOverwrite}
                mode={stage.selection.courses[c.course] ?? "skip"}
                onChange={(mode) =>
                  setStage({
                    ...stage,
                    selection: { ...stage.selection, courses: { ...stage.selection.courses, [c.course]: mode } },
                  })
                }
              />
            ))}
            {stage.preview.goal !== undefined && (
              <SectionRow
                itemId="goal"
                title={t.format("app.restore.goal-title")}
                detail={groupDetail(t, stage.preview.goal)}
                canMerge={stage.preview.goal.canMerge}
                canOverwrite={stage.preview.goal.canOverwrite}
                mode={stage.selection.goal}
                onChange={(mode) => setStage({ ...stage, selection: { ...stage.selection, goal: mode } })}
              />
            )}
            {stage.preview.preferences !== undefined && (
              <SectionRow
                itemId="preferences"
                title={t.format("app.restore.preferences-title")}
                detail={preferencesDetail(t, stage.preview.preferences)}
                canMerge={stage.preview.preferences.canMerge}
                canOverwrite={stage.preview.preferences.canOverwrite}
                mode={stage.selection.preferences}
                onChange={(mode) => setStage({ ...stage, selection: { ...stage.selection, preferences: mode } })}
              />
            )}
          </ul>
          {overwriting && (
            <p className={`${styles.notice} ${styles.warning}`} role="note" data-restore-overwrite-warning="">
              {t.format(signedIn ? "app.restore.overwrite-sync-note" : "app.restore.overwrite-note")}
            </p>
          )}
        </div>
      )}
      {stage.tag === "found" && (
        <div className={styles.links}>
          {actionable && (
            <Button
              className={overwriting ? styles.dangerButton : styles.button}
              isDisabled={!hasWork}
              onPress={() => void apply(stage)}
              data-action="restore-confirm"
            >
              {t.format(overwriting ? "app.restore.apply" : "app.restore.confirm")}
            </Button>
          )}
          <Button className={styles.textButton} onPress={() => setStage({ tag: "idle" })} data-action="restore-cancel">
            {t.format(actionable ? "app.restore.cancel" : "app.restore.close")}
          </Button>
        </div>
      )}
    </div>
  );
};
