import Link from "next/link";
import { copy, site } from "@/config/site";
import { routes } from "@/config/routes";
import { switchWorkspaceAction } from "@/app/actions/workspaces";
import { getCurrentWorkspace } from "@/lib/data/workspaces";
import { AutoSubmitSelect } from "../auto-submit-select";
import { Icon } from "../icon";

/** Top bar on phones and tablets in portrait. Hidden on laptops by CSS. */
export async function MobileHeader() {
  const { workspaces, current } = await getCurrentWorkspace();
  const options = workspaces.map((w) => ({ value: w.id, label: w.name }));
  return (
    <header className="mobile-header">
      <Link href={routes.today} className="brand">
        {site.name}
      </Link>
      <div className="mobile-header-actions">
        {current && options.length > 1 && (
          <form action={switchWorkspaceAction}>
            <AutoSubmitSelect name="workspaceId" defaultValue={current.id} options={options} label={copy.common.workspace} />
          </form>
        )}
        <Link href={routes.settings} className="icon-button" aria-label={copy.common.settings}>
          <Icon name="settings" />
        </Link>
      </div>
    </header>
  );
}

export function MobileHeaderFallback() {
  return (
    <header className="mobile-header">
      <span className="brand">{site.name}</span>
    </header>
  );
}
