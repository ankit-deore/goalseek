import Link from "next/link";
import { copy, nav, site } from "@/config/site";
import { routes } from "@/config/routes";
import { switchWorkspaceAction } from "@/app/actions/workspaces";
import { listBoards } from "@/lib/data/boards";
import { getCurrentWorkspace } from "@/lib/data/workspaces";
import { AutoSubmitSelect } from "../auto-submit-select";
import { NavLink } from "../nav-link";
import { AddLinkButton } from "./add-link-dialog";

/** Laptop and tablet-landscape navigation. Hidden on smaller screens by CSS. */
export async function Sidebar() {
  const { user, supabase, workspaces, current } = await getCurrentWorkspace();
  const boards = current ? await listBoards(supabase, current.id) : [];
  const options = workspaces.map((w) => ({ value: w.id, label: w.name }));

  return (
    <aside className="sidebar">
      <Link href={routes.today} className="brand sidebar-brand">
        {site.name}
      </Link>
      <AddLinkButton className="sidebar-add" />
      <nav className="sidebar-nav" aria-label={copy.common.mainNav}>
        {nav.map((item) => (
          <NavLink key={item.href} href={item.href} label={item.label} icon={item.icon} />
        ))}
        {boards.length > 0 && (
          <ul className="sidebar-boards">
            {boards.map((b) => (
              <li key={b.id}>
                <NavLink href={routes.board(b.id)} label={b.name} variant="sub" exact />
              </li>
            ))}
          </ul>
        )}
      </nav>
      <div className="sidebar-foot">
        {current && options.length > 1 && (
          <form action={switchWorkspaceAction}>
            <AutoSubmitSelect name="workspaceId" defaultValue={current.id} options={options} label={copy.common.workspace} />
          </form>
        )}
        {current && options.length === 1 && <span className="workspace-name">{current.name}</span>}
        <NavLink href={routes.settings} label={copy.common.settings} icon="settings" />
        <form action={routes.signOut} method="post">
          <button type="submit" className="btn btn-ghost sidebar-signout" title={`${copy.common.signedInAs} ${user.email}`}>
            {copy.common.signOut}
          </button>
        </form>
      </div>
    </aside>
  );
}

export function SidebarFallback() {
  return (
    <aside className="sidebar">
      <span className="brand sidebar-brand">{site.name}</span>
    </aside>
  );
}
