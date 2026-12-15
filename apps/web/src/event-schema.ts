/**
 * The learner event schema (schemas/learner-event.schema.json) as a validator, set up as the
 * API sets it up to check uploads (apps/api/src/log.ts), so a restored file is held to the same
 * rules; and the schema of before the lexical model (schemas/learner-event.v1.schema.json), for a
 * file downloaded before the switch, whose events are rewritten as they are read (restore.ts).
 * Imported only when a file is restored: Ajv stays out of the app's first load.
 */
import type { LearnerEvent, LearnerEventV1 } from "@nabu/schema";
import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js";
import common from "../../../schemas/common.schema.json" with { type: "json" };
import correction from "../../../schemas/correction.schema.json" with { type: "json" };
import learnerEvent from "../../../schemas/learner-event.schema.json" with { type: "json" };
import learnerEventBefore from "../../../schemas/learner-event.v1.schema.json" with { type: "json" };

/**
 * The validator's setup: both schemas and what they refer to. The app ships Ajv's standalone code
 * of it (vite-event-schema.ts): compiling here builds functions from strings, which the deployment's
 * Content-Security-Policy refuses (deploy/Caddyfile). Tests and Node compile it here.
 */
export const eventSchemas = (options: { readonly code?: { readonly source: boolean; readonly esm: boolean } } = {}): { readonly ajv: Ajv2020; readonly ids: { readonly validEvent: string; readonly validOldEvent: string } } => {
  const ajv = new Ajv2020({ strict: true, allErrors: false, ...options });
  // Annotation read by json-schema-to-typescript; meaningless to validators.
  ajv.addKeyword({ keyword: "tsType", schemaType: "string" });
  ajv.addSchema(common);
  ajv.addSchema(correction);
  // The old shape shares the new one's definitions (ids, a session's summary), so the new goes in first.
  ajv.addSchema(learnerEvent);
  ajv.addSchema(learnerEventBefore);
  return { ajv, ids: { validEvent: learnerEvent.$id, validOldEvent: learnerEventBefore.$id } };
};

const { ajv, ids } = eventSchemas();
const validate = ajv.getSchema(ids.validEvent) as ValidateFunction<LearnerEvent> | undefined;
const validateBefore = ajv.getSchema(ids.validOldEvent) as ValidateFunction<LearnerEventV1> | undefined;
if (validate === undefined || validateBefore === undefined) throw new Error("event-schema: the learner event schemas did not compile");

/** Whether a value is a valid learner event. */
export const validEvent = (value: unknown): value is LearnerEvent => validate(value);

/** Whether a value is a valid learner event of before the lexical model (schema 1). */
export const validOldEvent = (value: unknown): value is LearnerEventV1 => validateBefore(value);
