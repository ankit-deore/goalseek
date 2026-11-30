"use client";

import { copy } from "@/config/site";
import type { ActionState } from "@/app/actions/state";
import { SubmitButton } from "../submit-button";

/** Save button plus the result of the last save. */
export function FormActions({ state }: { state: ActionState }) {
  return (
    <div className="form-actions field-wide form-actions-sticky">
      <SubmitButton pendingLabel={copy.item.saving}>{copy.item.save}</SubmitButton>
      {state.status === "success" && (
        <span className="form-success" role="status">
          {state.message}
        </span>
      )}
      {state.status === "error" && (
        <span className="form-error" role="alert">
          {state.message}
        </span>
      )}
    </div>
  );
}
