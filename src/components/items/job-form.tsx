"use client";

import { useActionState } from "react";
import { updateItemAction } from "@/app/actions/items";
import { idleState } from "@/app/actions/state";
import {
  JOB_STATUSES,
  PRIORITIES,
  WORK_MODES,
  jobStatusLabels,
  limits,
  priorityLabels,
  workModeLabels,
} from "@/config/items";
import { copy } from "@/config/site";
import type { Item } from "@/types/database";
import { Field, FormSection, SelectInput } from "./form-field";
import { FormActions } from "./form-status";

const f = copy.item.fields;
const s = copy.item.sections;
const statusOptions = JOB_STATUSES.map((v) => ({ value: v, label: jobStatusLabels[v] }));
const workModeOptions = WORK_MODES.map((v) => ({ value: v, label: workModeLabels[v] }));
const priorityOptions = PRIORITIES.map((v) => ({ value: v, label: priorityLabels[v] }));

type Props = { item: Item; members: { value: string; label: string }[] };

/**
 * Everything about a job. The fields you need most sit on top; the rest is
 * in sections that open by themselves once they hold something.
 */
export function JobForm({ item, members }: Props) {
  const [state, formAction] = useActionState(updateItemAction, idleState);
  const hasApplication = Boolean(item.applied_on || item.resume_version || item.contact || item.priority);
  const hasDetails = Boolean(item.location || item.work_mode || item.salary);

  return (
    <form action={formAction} className="stack-sm item-form">
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="kind" value="job" />

      <div className="form-grid">
        <Field label={f.role} wide>
          <input name="title" defaultValue={item.title ?? ""} maxLength={limits.title} className="input" />
        </Field>
        <Field label={f.company}>
          <input name="company" defaultValue={item.company ?? ""} maxLength={limits.shortText} className="input" />
        </Field>
        <Field label={f.status}>
          <SelectInput name="job_status" defaultValue={item.job_status} options={statusOptions} />
        </Field>
        <Field label={f.applyBy}>
          <input type="date" name="deadline" defaultValue={item.deadline ?? ""} className="input" />
        </Field>
        <Field label={f.nextStepOn}>
          <input type="date" name="next_step_on" defaultValue={item.next_step_on ?? ""} className="input" />
        </Field>
        <Field label={f.nextStep} wide>
          <input name="next_step" defaultValue={item.next_step ?? ""} maxLength={limits.nextStep} className="input" />
        </Field>
      </div>

      <FormSection title={s.application} open={hasApplication}>
        <Field label={f.appliedOn}>
          <input type="date" name="applied_on" defaultValue={item.applied_on ?? ""} className="input" />
        </Field>
        <Field label={f.priority}>
          <SelectInput name="priority" defaultValue={item.priority} options={priorityOptions} empty={copy.item.none} />
        </Field>
        <Field label={f.resumeVersion}>
          <input
            name="resume_version"
            defaultValue={item.resume_version ?? ""}
            maxLength={limits.resumeVersion}
            placeholder={f.resumePlaceholder}
            className="input"
          />
        </Field>
        <Field label={f.owner}>
          <SelectInput name="owner_id" defaultValue={item.owner_id} options={members} empty={copy.item.unassigned} />
        </Field>
        <Field label={f.contact} wide>
          <input name="contact" defaultValue={item.contact ?? ""} maxLength={limits.contact} className="input" />
        </Field>
      </FormSection>

      <FormSection title={s.details} open={hasDetails}>
        <Field label={f.location}>
          <input name="location" defaultValue={item.location ?? ""} maxLength={limits.shortText} className="input" />
        </Field>
        <Field label={f.workMode}>
          <SelectInput name="work_mode" defaultValue={item.work_mode} options={workModeOptions} empty={copy.item.none} />
        </Field>
        <Field label={f.salary} wide>
          <input name="salary" defaultValue={item.salary ?? ""} maxLength={limits.shortText} className="input" />
        </Field>
      </FormSection>

      <FormSection title={s.jd} open={Boolean(item.jd_text)}>
        <Field label={f.jdText} wide>
          <textarea name="jd_text" defaultValue={item.jd_text ?? ""} maxLength={limits.jdText} rows={8} className="textarea" />
        </Field>
      </FormSection>

      <FormSection title={s.notes} open>
        <Field label={f.notes} wide>
          <textarea name="notes" defaultValue={item.notes ?? ""} maxLength={limits.notes} rows={4} className="textarea" />
        </Field>
      </FormSection>

      <FormActions state={state} />
    </form>
  );
}
