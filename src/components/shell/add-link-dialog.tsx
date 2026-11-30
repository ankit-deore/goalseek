"use client";

import Link from "next/link";
import { useActionState, useCallback, useEffect, useRef } from "react";
import { addLinkAction } from "@/app/actions/items";
import { idleState } from "@/app/actions/state";
import { KIND_CHOICES, kindChoiceLabels } from "@/config/items";
import { copy } from "@/config/site";
import { routes } from "@/config/routes";
import { Icon } from "../icon";
import { SubmitButton } from "../submit-button";

const OPEN_EVENT = "gs:add-link";
const t = copy.add;

/** Opens the Add link dialog from anywhere (sidebar button, empty states). */
export function AddLinkButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" className={`btn btn-primary ${className}`} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      <Icon name="plus" />
      {t.open}
    </button>
  );
}

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/**
 * The one place to add a link by hand. A floating + button opens it on
 * phones and tablets, the sidebar button on laptops, and "N" everywhere.
 */
export function AddLinkDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, formAction] = useActionState(addLinkAction, idleState);

  const open = useCallback(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      e.preventDefault();
      open();
    };
    window.addEventListener(OPEN_EVENT, open);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, open);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
  }, [state]);

  return (
    <>
      <button type="button" className="fab" onClick={open} aria-label={t.open}>
        <Icon name="plus" />
      </button>
      <dialog ref={dialogRef} className="add-dialog" aria-labelledby="add-dialog-title">
        <div className="add-dialog-head">
          <h2 id="add-dialog-title" className="section-title">
            {t.heading}
          </h2>
          <button type="button" className="icon-button" onClick={() => dialogRef.current?.close()} aria-label={t.close}>
            <Icon name="close" />
          </button>
        </div>
        <p className="muted add-dialog-sub">{t.sub}</p>
        <form ref={formRef} action={formAction} className="stack-sm">
          <label className="field">
            <span className="sr-only">{t.urlLabel}</span>
            <input
              ref={inputRef}
              name="url"
              type="text"
              inputMode="url"
              autoComplete="off"
              required
              placeholder={t.placeholder}
              className="input add-link-input"
            />
          </label>
          <fieldset className="segmented">
            <legend className="field-label">{t.kindLabel}</legend>
            {KIND_CHOICES.map((k) => (
              <label key={k} className="segmented-option">
                <input type="radio" name="kind" value={k} defaultChecked={k === "auto"} />
                <span>{kindChoiceLabels[k]}</span>
              </label>
            ))}
          </fieldset>
          <SubmitButton pendingLabel={t.adding}>{t.button}</SubmitButton>
          {state.status === "error" && (
            <p className="form-error" role="alert">
              {state.message}
            </p>
          )}
          {state.status === "success" && state.data && (
            <p className="form-success" role="status">
              {t.added} {state.detail}:{" "}
              <Link href={routes.item(state.data)} onClick={() => dialogRef.current?.close()}>
                {state.message}
              </Link>
            </p>
          )}
          <p className="field-help add-dialog-hint">{t.shortcutHint}</p>
        </form>
      </dialog>
    </>
  );
}
