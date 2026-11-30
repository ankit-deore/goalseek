/** A labelled form control. Pass the control as children. */
export function Field({
  label,
  help,
  wide = false,
  children,
}: {
  label: string;
  help?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={`field ${wide ? "field-wide" : ""}`}>
      <span className="field-label">{label}</span>
      {children}
      {help && <span className="field-help">{help}</span>}
    </label>
  );
}

type Option = { value: string; label: string };

/** A <select> with an optional empty choice first. */
export function SelectInput({
  name,
  defaultValue,
  options,
  empty,
}: {
  name: string;
  defaultValue: string | null;
  options: readonly Option[];
  empty?: string;
}) {
  return (
    <select name={name} defaultValue={defaultValue ?? ""} className="select">
      {empty !== undefined && <option value="">{empty}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** A collapsible group of fields. Open by default only when it already has data. */
export function FormSection({ title, open, children }: { title: string; open: boolean; children: React.ReactNode }) {
  return (
    <details className="form-section" open={open}>
      <summary className="form-section-title">{title}</summary>
      <div className="form-grid">{children}</div>
    </details>
  );
}
