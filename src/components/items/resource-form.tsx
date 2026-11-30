"use client";

import { useActionState } from "react";
import { updateItemAction } from "@/app/actions/items";
import { idleState } from "@/app/actions/state";
import { RESOURCE_STATUSES, limits, resourceStatusLabels } from "@/config/items";
import { copy } from "@/config/site";
import type { Item } from "@/types/database";
import { Field, SelectInput } from "./form-field";
import { FormActions } from "./form-status";

const f = copy.item.fields;
const statusOptions = RESOURCE_STATUSES.map((v) => ({ value: v, label: resourceStatusLabels[v] }));

type Option = { value: string; label: string };
type Props = { item: Item; members: Option[]; boards: Option[] };

export function ResourceForm({ item, members, boards }: Props) {
  const [state, formAction] = useActionState(updateItemAction, idleState);

  return (
    <form action={formAction} className="stack-sm item-form">
      <input type="hidden" name="id" value={item.id} />
      <input type="hidden" name="kind" value="resource" />
      <div className="form-grid">
        <Field label={f.title} wide>
          <input name="title" defaultValue={item.title ?? ""} maxLength={limits.title} className="input" />
        </Field>
        <Field label={f.board}>
          <SelectInput name="board_id" defaultValue={item.board_id} options={boards} empty={copy.item.noBoard} />
        </Field>
        <Field label={f.status}>
          <SelectInput name="resource_status" defaultValue={item.resource_status} options={statusOptions} />
        </Field>
        <Field label={f.deadline} help={f.deadlineHelp}>
          <input type="date" name="deadline" defaultValue={item.deadline ?? ""} className="input" />
        </Field>
        <Field label={f.owner}>
          <SelectInput name="owner_id" defaultValue={item.owner_id} options={members} empty={copy.item.unassigned} />
        </Field>
        <Field label={f.notes} wide>
          <textarea name="notes" defaultValue={item.notes ?? ""} maxLength={limits.notes} rows={5} className="textarea" />
        </Field>
      </div>
      <FormActions state={state} />
    </form>
  );
}
