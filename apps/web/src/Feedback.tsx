/**
 * Feedback about the app or a course as a whole (ADR 0182), at the foot of Preferences: what it is
 * about (a problem, an idea, a course's content, anything else), optionally the course the learner
 * came from, and what they want to say, in any language. It goes through the report intake as a
 * public GitHub issue, with no name, device or account (@nabu/core/reports `feedbackOf`), and is
 * offered only where the deployment has an intake: there is nowhere else to send it.
 *
 * The text field is the learner's own words in any language: `dir="auto"`, no `lang`, never
 * normalized while composing; Send is enabled while an input method composes and waits for it
 * (`useSettledSubmit`, ADR 0118).
 */
import { FEEDBACK_LIMIT, feedbackOf, type FeedbackError } from "@nabu/core/reports";
import type { FeedbackSubmission } from "@nabu/schema";
import { useSettledSubmit, useTranslator } from "@nabu/ui";
import { useRef, useState, type JSX } from "react";
import { Button, FieldError, Form, Label, Radio, RadioGroup, Text, TextArea, TextField } from "react-aria-components";
import styles from "./App.module.css";
import { localDate } from "./clock.ts";
import { sendFeedback, useReportsPublic } from "./reports.ts";

const TOPICS = ["bug", "idea", "content", "other"] as const satisfies readonly FeedbackSubmission["topic"][];
const TOPIC_LABEL = {
  bug: "preferences.feedback.topic.bug",
  idea: "preferences.feedback.topic.idea",
  content: "preferences.feedback.topic.content",
  other: "preferences.feedback.topic.other",
} as const satisfies Readonly<Record<FeedbackSubmission["topic"], string>>;
const isTopic = (value: string): value is FeedbackSubmission["topic"] => (TOPICS as readonly string[]).includes(value);

export interface FeedbackFormProps {
  /** The course the learner came from, which the feedback may be about. */
  readonly course?: { readonly id: string; readonly language: string } | undefined;
}

export const FeedbackForm = ({ course }: FeedbackFormProps): JSX.Element | null => {
  const t = useTranslator();
  const published = useReportsPublic();
  const [topic, setTopic] = useState<FeedbackSubmission["topic"]>("other");
  const [about, setAbout] = useState<"app" | "course">("app");
  const [text, setText] = useState("");
  const [error, setError] = useState<FeedbackError | undefined>(undefined);
  const [sent, setSent] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const send = (): void => {
    const made = feedbackOf({
      id: crypto.randomUUID(),
      topic,
      text,
      ui: t.locale,
      build: typeof __NABU_BUILD__ === "string" ? __NABU_BUILD__ : undefined,
      course: about === "course" ? course?.id : undefined,
      localDate: localDate(new Date()),
    });
    if (!made.ok) {
      setError(made.error);
      return;
    }
    setError(undefined);
    void sendFeedback(made.value).then((went) => {
      if (!went) return;
      setText("");
      setSent(true);
    });
  };
  const settled = useSettledSubmit(send, button);
  if (!published) return null;
  const errorText = error === undefined ? undefined : error.code === "empty" ? t.format("preferences.feedback.empty") : t.format("preferences.feedback.too-long", { limit: FEEDBACK_LIMIT });
  return (
    <Form
      className={styles.preferenceOptions}
      onSubmit={(e) => {
        e.preventDefault();
        settled.press();
      }}
      validationBehavior="aria"
      data-feedback=""
    >
      <h2 className={styles.subheading}>{t.format("preferences.feedback.title")}</h2>
      <p className={styles.muted}>{t.format("preferences.feedback.hint")}</p>
      <RadioGroup className={styles.preferenceOptions} value={topic} onChange={(v) => isTopic(v) && setTopic(v)} data-field="feedback-topic">
        <Label className={styles.label}>{t.format("preferences.feedback.topic.label")}</Label>
        {TOPICS.map((tp) => (
          <Radio key={tp} value={tp} className={styles.preferenceOption} data-feedback-topic={tp}>
            {t.format(TOPIC_LABEL[tp])}
          </Radio>
        ))}
      </RadioGroup>
      {course !== undefined && (
        <RadioGroup className={styles.preferenceOptions} value={about} onChange={(v) => setAbout(v === "course" ? "course" : "app")} data-field="feedback-about">
          <Label className={styles.label}>{t.format("preferences.feedback.about.label")}</Label>
          <Radio value="app" className={styles.preferenceOption} data-feedback-about="app">
            {t.format("preferences.feedback.about.app")}
          </Radio>
          <Radio value="course" className={styles.preferenceOption} data-feedback-about="course">
            {t.format("preferences.feedback.about.course", { language: course.language })}
          </Radio>
        </RadioGroup>
      )}
      <TextField
        className={styles.field}
        value={text}
        onChange={(v) => {
          setText(v);
          setSent(false);
          setError(undefined);
        }}
        isInvalid={error !== undefined}
      >
        <Label className={styles.label}>{t.format("preferences.feedback.text")}</Label>
        <Text slot="description" className={styles.muted}>
          {t.format("reports.public")}
        </Text>
        <TextArea className={styles.input} dir="auto" rows={4} data-field="feedback-text" {...settled.composition} />
        <FieldError className={styles.notice}>{errorText}</FieldError>
      </TextField>
      <div className={styles.links}>
        {/* Enabled while composing (ADR 0118): the press waits for the composition to end. */}
        <Button ref={button} className={styles.button} type="submit" data-action="feedback-send">
          {t.format("preferences.feedback.send")}
        </Button>
      </div>
      {sent && (
        <p className={styles.muted} role="status" data-feedback-sent="">
          {t.format("preferences.feedback.sent")}
        </p>
      )}
    </Form>
  );
};
