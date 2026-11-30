import { copy } from "@/config/site";
import { IosShortcutSetup } from "./ios-shortcut-setup";

const t = copy.settings.shortcut;

/** One-tap iPhone setup, with the manual steps tucked away as a fallback. */
export function ShortcutGuide() {
  return (
    <div className="stack-sm">
      <IosShortcutSetup />
      <details className="disclosure">
        <summary>{t.manualHeading}</summary>
        <ol className="steps-list">
          {t.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="notice">{t.warning}</p>
      </details>
    </div>
  );
}
