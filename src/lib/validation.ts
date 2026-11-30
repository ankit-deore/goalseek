import { z } from "zod";
import { JOB_STATUSES, JOB_VIEWS, KIND_CHOICES, PRIORITIES, RESOURCE_STATUSES, WORK_MODES, limits } from "@/config/items";

const optionalText = (max: number) =>
  z
    .string()
    .max(max)
    .transform((v) => (v.trim() === "" ? null : v.trim()))
    .nullable()
    .optional();

const kindChoiceSchema = z.enum(KIND_CHOICES);
export const jobStatusSchema = z.enum(JOB_STATUSES);
export const resourceStatusSchema = z.enum(RESOURCE_STATUSES);
export const jobViewSchema = z.enum(JOB_VIEWS);
const uuid = z.uuid();

/** "" from a form → null, else must match `schema`. */
const emptyToNull = <T extends z.ZodType<unknown, string>>(schema: T) =>
  z
    .string()
    .transform((v) => (v === "" ? null : v))
    .pipe(schema.nullable());
const optionalDate = emptyToNull(z.iso.date());

export const addLinkSchema = z.object({
  url: z.string().trim().min(1).max(limits.url),
  kind: kindChoiceSchema.default("auto"),
});

export const setKindSchema = z.object({
  id: uuid,
  kind: z.enum(["job", "resource", "both"]),
});

export const jobStatusUpdateSchema = z.object({ id: uuid, status: jobStatusSchema });
export const resourceStatusUpdateSchema = z.object({ id: uuid, status: resourceStatusSchema });

const commonFields = {
  id: uuid,
  title: optionalText(limits.title),
  owner_id: emptyToNull(uuid),
  deadline: optionalDate,
  notes: optionalText(limits.notes),
};

export const jobUpdateSchema = z.object({
  ...commonFields,
  job_status: jobStatusSchema,
  company: optionalText(limits.shortText),
  location: optionalText(limits.shortText),
  work_mode: emptyToNull(z.enum(WORK_MODES)),
  salary: optionalText(limits.shortText),
  contact: optionalText(limits.contact),
  applied_on: optionalDate,
  next_step: optionalText(limits.nextStep),
  next_step_on: optionalDate,
  priority: emptyToNull(z.enum(PRIORITIES)),
  resume_version: optionalText(limits.resumeVersion),
  jd_text: optionalText(limits.jdText),
});

export const resourceUpdateSchema = z.object({
  ...commonFields,
  resource_status: resourceStatusSchema,
  board_id: emptyToNull(uuid),
});

export const boardNameSchema = z.object({
  name: z.string().trim().min(1).max(limits.boardName),
});

export const boardRenameSchema = boardNameSchema.extend({ id: uuid });

export const reminderSettingsSchema = z.object({
  reminders_enabled: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
  reminder_hour: z.coerce.number().int().min(0).max(23),
  timezone: z.string().refine(isValidTimeZone, "Unknown time zone"),
});

export const workspaceNameSchema = z.object({
  name: z.string().trim().min(1).max(limits.workspaceName),
});

export const apiKeyNameSchema = z.object({
  name: z.string().trim().min(1).max(limits.apiKeyName),
});

/** Body accepted by POST /api/capture. */
export const captureSchema = z.object({
  url: z.string().trim().min(1).max(limits.url).optional(),
  /** Free text such as a forwarded message; the first link in it is used. */
  text: z.string().max(10000).optional(),
  title: z.string().max(limits.title).optional(),
  notes: z.string().max(limits.notes).optional(),
  /** "job", "resource", "both" or "auto" (default). */
  kind: kindChoiceSchema.optional(),
  /**
   * Older clients send a category. "job" still means a job; anything else
   * lets GoalSeek decide.
   */
  category: z.string().max(40).optional(),
  workspaceId: uuid.optional(),
});

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** FormData → plain object for zod. */
export function formToObject(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  form.forEach((value, key) => {
    if (typeof value === "string") out[key] = value;
  });
  return out;
}
