import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { closedJobStatuses, reminderRules } from "@/config/items";
import { copy, site } from "@/config/site";
import { routes, withParams } from "@/config/routes";
import { ItemPanel } from "@/components/items/item-panel";
import { AgendaList } from "@/components/today/agenda-list";
import { UnsortedCard } from "@/components/today/unsorted-card";
import { countOpenResources, listDated, listJobs, listUnsorted } from "@/lib/data/items";
import { getMyProfile } from "@/lib/data/profile";
import { getCurrentWorkspace } from "@/lib/data/workspaces";
import { todayIn } from "@/lib/format";
import { buildAgenda } from "@/lib/reminders/agenda";

export const metadata: Metadata = { title: `${copy.today.heading} · ${site.name}` };

const t = copy.today;

export default async function TodayPage({ searchParams }: PageProps<"/today">) {
  const params = await searchParams;
  const openId = typeof params.open === "string" ? params.open : undefined;
  const [{ supabase, current }, profile] = await Promise.all([getCurrentWorkspace(), getMyProfile()]);
  if (!current) return <p className="muted">{copy.common.error}</p>;

  const today = todayIn(profile.timezone);
  const [unsorted, dated, jobs, resourcesToDo] = await Promise.all([
    listUnsorted(supabase, current.id),
    listDated(supabase, current.id),
    listJobs(supabase, current.id),
    countOpenResources(supabase, current.id),
  ]);
  const agenda = buildAgenda(dated, today, reminderRules.agendaWindowDays);
  const openHref = (id: string) => withParams(routes.today, { open: id });
  const count = (status: string) => jobs.filter((j) => j.job_status === status).length;
  const activeJobs = jobs.filter((j) => !closedJobStatuses.includes(j.job_status)).length;

  const stats = [
    { label: t.stats.toApply, value: count("to_apply"), href: withParams(routes.jobs, { status: "to_apply" }) },
    { label: t.stats.applied, value: count("applied"), href: withParams(routes.jobs, { status: "applied" }) },
    { label: t.stats.interviewing, value: count("interviewing"), href: withParams(routes.jobs, { status: "interviewing" }) },
    { label: t.stats.resources, value: resourcesToDo, href: routes.resources },
  ];
  const nothing = unsorted.length === 0 && agenda.length === 0 && activeJobs === 0 && resourcesToDo === 0;

  return (
    <div className={`stack ${openId ? "has-panel" : ""}`}>
      <div className="page-header">
        <h1 className="page-title">{t.heading}</h1>
        <p className="muted">
          {new Date(`${today}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}
        </p>
      </div>

      {nothing && <p className="empty">{t.allClear}</p>}

      {unsorted.length > 0 && (
        <section className="stack-sm">
          <div>
            <h2 className="section-title">
              {t.unsorted.heading} <span className="count">{unsorted.length}</span>
            </h2>
            <p className="muted section-sub">{t.unsorted.sub}</p>
          </div>
          <div className="item-list">
            {unsorted.map((item) => (
              <UnsortedCard key={item.id} item={item} href={openHref(item.id)} />
            ))}
          </div>
        </section>
      )}

      <section className="stack-sm">
        <h2 className="section-title">{t.agenda.heading}</h2>
        {agenda.length === 0 ? (
          <p className="empty">{t.agenda.empty}</p>
        ) : (
          <AgendaList entries={agenda} today={today} openHref={openHref} />
        )}
      </section>

      <section className="stack-sm">
        <h2 className="section-title">{t.stats.heading}</h2>
        <div className="stat-grid">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className="card stat-tile">
              <span className="stat-value">{s.value}</span>
              <span className="muted stat-label">{s.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {openId && (
        <Suspense fallback={null}>
          <ItemPanel id={openId} closeHref={routes.today} />
        </Suspense>
      )}
    </div>
  );
}
