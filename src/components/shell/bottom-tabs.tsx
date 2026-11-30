import { Suspense } from "react";
import { copy, nav } from "@/config/site";
import { NavLink, NavLinkView } from "../nav-link";

/** Thumb-friendly tabs on phones and tablets in portrait. Hidden on laptops by CSS. */
export function BottomTabs() {
  return (
    <nav className="bottom-tabs" aria-label={copy.common.mainNav}>
      {nav.map((item) => (
        // The active tab depends on the URL, which streams in after the static shell.
        <Suspense key={item.href} fallback={<NavLinkView href={item.href} label={item.label} icon={item.icon} variant="tab" />}>
          <NavLink href={item.href} label={item.label} icon={item.icon} variant="tab" />
        </Suspense>
      ))}
    </nav>
  );
}
