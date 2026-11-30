"use client";

import { useActionState, useEffect, useRef } from "react";
import { createBoardAction, deleteBoardAction, renameBoardAction } from "@/app/actions/boards";
import { idleState } from "@/app/actions/state";
import { limits } from "@/config/items";
import { copy } from "@/config/site";
import { SubmitButton } from "../submit-button";

const t = copy.resources;

export function CreateBoardForm() {
  const [state, formAction] = useActionState(createBoardAction, idleState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "success") ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={formAction} className="inline-form">
      <label className="sr-only" htmlFor="new-board">
        {t.newBoard}
      </label>
      <input id="new-board" name="name" required maxLength={limits.boardName} placeholder={t.newBoardPlaceholder} className="input" />
      <SubmitButton variant="secondary">{t.create}</SubmitButton>
      {state.status === "error" && <p className="form-error">{state.message}</p>}
    </form>
  );
}

/** Rename and delete, tucked into a disclosure on the board page. */
export function BoardSettings({ id, name }: { id: string; name: string }) {
  const [state, formAction] = useActionState(renameBoardAction, idleState);
  return (
    <details className="board-settings">
      <summary className="btn btn-ghost">{t.rename}</summary>
      <div className="stack-sm board-settings-body">
        <form action={formAction} className="inline-form">
          <input type="hidden" name="id" value={id} />
          <input name="name" defaultValue={name} required maxLength={limits.boardName} className="input" aria-label={t.rename} />
          <SubmitButton variant="secondary">{t.rename}</SubmitButton>
        </form>
        {state.status === "error" && <p className="form-error">{state.message}</p>}
        <form
          action={deleteBoardAction}
          onSubmit={(e) => {
            if (!window.confirm(t.deleteBoardConfirm)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={id} />
          <SubmitButton variant="danger">{t.deleteBoard}</SubmitButton>
        </form>
      </div>
    </details>
  );
}
