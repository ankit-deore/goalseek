import { Suspense } from "react";
import { AddLinkDialog } from "@/components/shell/add-link-dialog";
import { BottomTabs } from "@/components/shell/bottom-tabs";
import { MobileHeader, MobileHeaderFallback } from "@/components/shell/mobile-header";
import { Sidebar, SidebarFallback } from "@/components/shell/sidebar";

/**
 * One layout for every screen size, rearranged by CSS (see styles/layout.css):
 * phones and portrait tablets get a top bar, bottom tabs and a + button;
 * landscape tablets and laptops get a left sidebar.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="app-shell">
      <Suspense fallback={<SidebarFallback />}>
        <Sidebar />
      </Suspense>
      <div className="app-column">
        <Suspense fallback={<MobileHeaderFallback />}>
          <MobileHeader />
        </Suspense>
        <main className="app-main">{children}</main>
      </div>
      <BottomTabs />
      <AddLinkDialog />
    </div>
  );
}
