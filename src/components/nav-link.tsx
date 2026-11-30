"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavIcon } from "@/config/site";
import { Icon } from "./icon";

type Props = {
  href: string;
  label: string;
  icon?: NavIcon;
  /** "side" for the sidebar, "sub" for boards under Resources, "tab" for bottom tabs. */
  variant?: "side" | "sub" | "tab";
  /** Only active on this exact path, not its children. */
  exact?: boolean;
};

/** A nav link that highlights itself when its page is open. */
export function NavLink({ exact = false, ...props }: Props) {
  const pathname = usePathname();
  const active = pathname === props.href || (!exact && pathname.startsWith(`${props.href}/`));
  return <NavLinkView {...props} active={active} />;
}

/** The markup alone, also used as the fallback before the URL is known. */
export function NavLinkView({ href, label, icon, variant = "side", active = false }: Omit<Props, "exact"> & { active?: boolean }) {
  return (
    <Link
      href={href}
      className={`nav-link nav-link-${variant} ${active ? "nav-link-active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      {icon && <Icon name={icon} />}
      <span>{label}</span>
    </Link>
  );
}
