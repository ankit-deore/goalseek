import { kindLabels } from "@/config/items";
import { copy, site } from "@/config/site";
import { routes } from "@/config/routes";
import { dueLabel } from "@/lib/format";
import type { AgendaEntry } from "@/lib/reminders/agenda";
import type { Digest } from "@/lib/reminders/digest";
import type { Item } from "@/types/database";

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Email clients ignore external CSS, so the digest carries one <style> block. */
const STYLES = `
  body { margin: 0; background: #f8fafc; font-family: -apple-system, Segoe UI, Roboto, Arial, sans-serif; color: #0f172a; }
  .wrap { max-width: 560px; margin: 0 auto; padding: 24px 16px; }
  .brand { color: #4f46e5; font-weight: 700; font-size: 20px; margin: 0 0 16px; }
  .card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
  h2 { font-size: 16px; margin: 0 0 12px; }
  ul { list-style: none; padding: 0; margin: 0; }
  li { padding: 8px 0; border-top: 1px solid #f1f5f9; }
  li:first-child { border-top: 0; }
  a { color: #4f46e5; text-decoration: none; font-weight: 600; }
  .meta { color: #64748b; font-size: 13px; }
  .btn { display: inline-block; background: #4f46e5; color: #ffffff; padding: 10px 16px; border-radius: 8px; }
  .foot { color: #94a3b8; font-size: 12px; margin-top: 24px; }
`;

const titleOf = (item: Item) => (item.kind === "job" && item.company ? `${item.title || item.url} · ${item.company}` : item.title || item.url);

function agendaMeta(entry: AgendaEntry, today: string) {
  return `${dueLabel(copy.agendaReasons[entry.reason], entry.date, today)} · ${kindLabels[entry.item.kind]}`;
}

function line(item: Item, siteUrl: string, meta: string) {
  return `<li><a href="${siteUrl}${routes.item(item.id)}">${escape(titleOf(item))}</a><div class="meta">${escape(meta)}</div></li>`;
}

export function renderDigestEmail(opts: { name: string | null; digest: Digest; siteUrl: string; today: string }) {
  const { digest, siteUrl, today } = opts;
  const greeting = opts.name ? `Hi ${escape(opts.name.split(" ")[0])},` : "Hi,";
  const dated = digest.agenda.length;
  const subject =
    dated > 0
      ? `${dated} deadline${dated === 1 ? "" : "s"} and follow-up${dated === 1 ? "" : "s"} coming up · ${site.name}`
      : `${digest.unsorted.length} link${digest.unsorted.length === 1 ? "" : "s"} waiting to be sorted · ${site.name}`;

  const sections: string[] = [];
  if (dated) {
    sections.push(
      `<div class="card"><h2>Coming up</h2><ul>${digest.agenda.map((e) => line(e.item, siteUrl, agendaMeta(e, today))).join("")}</ul></div>`,
    );
  }
  if (digest.unsorted.length) {
    sections.push(
      `<div class="card"><h2>Waiting to be sorted</h2><ul>${digest.unsorted.map((i) => line(i, siteUrl, i.site_name ?? "")).join("")}</ul></div>`,
    );
  }

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${STYLES}</style></head>
<body><div class="wrap">
<p class="brand">${site.name}</p>
<p>${greeting} here's your daily check-in.</p>
${sections.join("\n")}
<p><a class="btn" href="${siteUrl}${routes.today}">Open ${site.name}</a></p>
<p class="foot">${escape(site.tagline)} You can change the time or turn this email off in <a href="${siteUrl}${routes.settings}">Settings</a>.</p>
</div></body></html>`;

  const textLines = [
    `${greeting} here's your daily check-in.`,
    "",
    ...(dated ? ["Coming up:", ...digest.agenda.map((e) => `- ${titleOf(e.item)} (${agendaMeta(e, today)}) ${siteUrl}${routes.item(e.item.id)}`), ""] : []),
    ...(digest.unsorted.length ? ["Waiting to be sorted:", ...digest.unsorted.map((i) => `- ${titleOf(i)} ${siteUrl}${routes.item(i.id)}`), ""] : []),
    `Change or turn off this email: ${siteUrl}${routes.settings}`,
  ];

  return { subject, html, text: textLines.join("\n") };
}
