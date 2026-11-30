"use client";

import { useFormStatus } from "react-dom";

type Props = {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  className?: string;
  /** Lets one form have several buttons that each send a different value. */
  name?: string;
  value?: string;
};

/** A submit button that disables itself while its form is sending. */
export function SubmitButton({ children, pendingLabel, variant = "primary", className = "", name, value }: Props) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} className={`btn btn-${variant} ${className}`} disabled={pending} aria-busy={pending}>
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
