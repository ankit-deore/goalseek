import { boardRules, jobRule, jobTitlePattern, mixedRule, type BoardKey, type Kind, type LinkRule } from "@/config/items";

export type Classification = {
  kind: Kind;
  /** A starter board to file a resource under, if the link suggests one. */
  board: BoardKey | null;
};

function hostMatches(url: URL, pattern: string): boolean {
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const [patternHost, ...rest] = pattern.toLowerCase().split("/");
  const hostOk = host === patternHost || host.endsWith(`.${patternHost}`);
  if (!hostOk || rest.length === 0) return hostOk;
  const prefix = `/${rest.join("/")}`;
  const path = url.pathname.toLowerCase();
  return path === prefix || path.startsWith(`${prefix}/`);
}

const matchesHost = (url: URL, rule: LinkRule) => rule.hosts.some((h) => hostMatches(url, h));

function matchesPath(url: URL, rule: LinkRule) {
  const haystack = `${url.pathname}${url.search}`.toLowerCase();
  return rule.paths.some((p) => haystack.includes(p.toLowerCase()));
}

function boardFor(url: URL, match: (url: URL, rule: LinkRule) => boolean): BoardKey | null {
  return boardRules.find((b) => match(url, b.rule))?.board ?? null;
}

/**
 * Decide where a new link goes, from its URL and (if known) its page title.
 *
 *   1. Known job sites (LinkedIn Jobs, Naukri, Greenhouse, Lever...) → Job.
 *   2. Social posts (LinkedIn posts, X, WhatsApp...) → Unsorted. A post can
 *      hold both an opening and a resource, so the person decides.
 *   3. Known learning, event, project or reading sites → Resource on that board.
 *   4. Job-like paths (/careers/, /jobs/) or a "We're hiring" title → Job.
 *   5. Anything else → Resource with no board.
 *
 * Hosts are checked before paths because a host is the stronger signal.
 */
export function classifyLink(url: URL, title?: string | null): Classification {
  if (matchesHost(url, jobRule)) return { kind: "job", board: null };
  if (matchesHost(url, mixedRule)) return { kind: "unsorted", board: null };

  const hostBoard = boardFor(url, matchesHost);
  if (hostBoard) return { kind: "resource", board: hostBoard };

  if (matchesPath(url, jobRule)) return { kind: "job", board: null };
  if (title && jobTitlePattern.test(title)) return { kind: "job", board: null };

  return { kind: "resource", board: boardFor(url, matchesPath) };
}
