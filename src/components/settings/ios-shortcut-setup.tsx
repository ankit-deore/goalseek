"use client";

import { useState } from "react";
import { createIosKeyAction } from "@/app/actions/settings";
import { copy, integrations } from "@/config/site";
import { CopyField } from "./copy-field";

const t = copy.settings.shortcut;

type Step =
  | { kind: "idle" }
  | { kind: "working" }
  | { kind: "copied" }
  | { kind: "manualCopy"; key: string }
  | { kind: "error"; message: string };

/**
 * Copy the key to the clipboard while the tap still counts as a user
 * gesture. Safari only allows this if the ClipboardItem is created
 * synchronously in the tap, with the text supplied as a promise.
 */
async function copyFromPromise(keyPromise: Promise<string>): Promise<boolean> {
  try {
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      const blob = keyPromise.then((key) => new Blob([key], { type: "text/plain" }));
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
      return true;
    }
    await navigator.clipboard.writeText(await keyPromise);
    return true;
  } catch {
    return false;
  }
}

/** Two taps: copy a fresh iPhone key, then open the shared Shortcut link. */
export function IosShortcutSetup() {
  const [step, setStep] = useState<Step>({ kind: "idle" });

  if (!integrations.iosShortcutUrl) return <p className="muted">{t.notReady}</p>;

  function start() {
    setStep({ kind: "working" });
    const result = createIosKeyAction();
    const keyPromise = result.then((r) => {
      if ("error" in r) throw new Error(r.error);
      return r.key;
    });
    void copyFromPromise(keyPromise).then(async (copied) => {
      try {
        const key = await keyPromise;
        setStep(copied ? { kind: "copied" } : { kind: "manualCopy", key });
      } catch (e) {
        setStep({ kind: "error", message: e instanceof Error ? e.message : copy.common.error });
      }
    });
  }

  const ready = step.kind === "copied" || step.kind === "manualCopy";

  return (
    <div className="stack-sm">
      <button type="button" className="btn btn-secondary" onClick={start} disabled={step.kind === "working"}>
        {step.kind === "working" ? t.settingUp : t.setupButton}
      </button>
      {step.kind === "copied" && <p className="form-success">{t.copied}</p>}
      {step.kind === "manualCopy" && (
        <div className="stack-sm">
          <p className="muted">{t.copyFailed}</p>
          <CopyField value={step.key} label={t.setupButton} />
        </div>
      )}
      {step.kind === "error" && <p className="form-error">{step.message}</p>}
      {ready && (
        <div className="stack-sm">
          <a className="btn btn-primary" href={integrations.iosShortcutUrl}>
            {t.openButton}
          </a>
          <p className="notice">{t.afterOpen}</p>
          <p className="muted">{t.shareSheetCheck}</p>
          <p className="muted">{t.howToUse}</p>
        </div>
      )}
    </div>
  );
}
