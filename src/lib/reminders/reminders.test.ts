import { describe, expect, it } from "vitest";
import type { Item } from "@/types/database";
import { buildAgenda } from "./agenda";
import { buildDigest, isDigestEmpty } from "./digest";
import { isDigestDue, localHour } from "./schedule";

const base = { timezone: "Asia/Kolkata", reminder_hour: 21, reminders_enabled: true, last_digest_sent_on: null };

describe("isDigestDue", () => {
  // 15:30 UTC = 21:00 IST
  const at9pmIST = new Date("2026-11-23T15:30:00Z");
  const at8pmIST = new Date("2026-11-23T14:30:00Z");

  it("reads the local hour in the user's time zone", () => {
    expect(localHour("Asia/Kolkata", at9pmIST)).toBe(21);
  });
  it("is due at the chosen local hour", () => {
    expect(isDigestDue(base, at9pmIST)).toBe(true);
  });
  it("is not due before the chosen hour", () => {
    expect(isDigestDue(base, at8pmIST)).toBe(false);
  });
  it("is not due twice on the same local day", () => {
    expect(isDigestDue({ ...base, last_digest_sent_on: "2026-11-23" }, at9pmIST)).toBe(false);
  });
  it("catches up if the 9 PM run was missed", () => {
    expect(isDigestDue(base, new Date("2026-11-23T17:30:00Z"))).toBe(true); // 11 PM IST
  });
  it("respects the off switch", () => {
    expect(isDigestDue({ ...base, reminders_enabled: false }, at9pmIST)).toBe(false);
  });
});

function item(over: Partial<Item>): Item {
  return {
    id: crypto.randomUUID(),
    workspace_id: "w",
    url: "https://a.com",
    normalized_url: "https://a.com",
    title: "Thing",
    description: null,
    image_url: null,
    site_name: null,
    kind: "job",
    board_id: null,
    job_status: "to_apply",
    resource_status: "todo",
    owner_id: null,
    added_by: null,
    notes: null,
    jd_text: null,
    resume_version: null,
    deadline: null,
    company: null,
    location: null,
    work_mode: null,
    salary: null,
    contact: null,
    applied_on: null,
    next_step: null,
    next_step_on: null,
    priority: null,
    last_activity_at: "2026-11-23T00:00:00Z",
    created_at: "2026-11-23T00:00:00Z",
    updated_at: "2026-11-23T00:00:00Z",
    ...over,
  };
}

describe("buildAgenda", () => {
  const today = "2026-11-23";

  it("lists apply-by dates only for jobs not applied to yet", () => {
    const a = buildAgenda(
      [
        item({ title: "to apply", deadline: "2026-11-25" }),
        item({ title: "applied", job_status: "applied", deadline: "2026-11-24" }),
      ],
      today,
      7,
    );
    expect(a.map((e) => [e.item.title, e.reason])).toEqual([["to apply", "apply_by"]]);
  });

  it("lists follow-ups for open jobs and skips closed ones", () => {
    const a = buildAgenda(
      [
        item({ title: "open", job_status: "interviewing", next_step_on: "2026-11-24" }),
        item({ title: "closed", job_status: "rejected", next_step_on: "2026-11-24" }),
      ],
      today,
      7,
    );
    expect(a.map((e) => [e.item.title, e.reason])).toEqual([["open", "follow_up"]]);
  });

  it("lists resource dates until the resource is done", () => {
    const a = buildAgenda(
      [
        item({ title: "course", kind: "resource", deadline: "2026-11-26" }),
        item({ title: "finished", kind: "resource", resource_status: "done", deadline: "2026-11-26" }),
      ],
      today,
      7,
    );
    expect(a.map((e) => [e.item.title, e.reason])).toEqual([["course", "due"]]);
  });

  it("sorts soonest first, keeps recent overdue, drops far-away dates", () => {
    const a = buildAgenda(
      [
        item({ title: "later", deadline: "2026-11-29" }),
        item({ title: "overdue", deadline: "2026-11-20" }),
        item({ title: "far", deadline: "2026-12-30" }),
        item({ title: "ancient", deadline: "2026-09-01" }),
      ],
      today,
      7,
    );
    expect(a.map((e) => e.item.title)).toEqual(["overdue", "later"]);
  });
});

describe("buildDigest", () => {
  const me = "me";
  const now = new Date("2026-11-23T15:30:00Z");
  const today = "2026-11-23";
  const old = "2026-11-18T00:00:00Z";

  it("lists dates in the next few days for me or nobody", () => {
    const d = buildDigest(
      [
        item({ title: "mine", owner_id: me, deadline: "2026-11-25" }),
        item({ title: "nobody", deadline: "2026-11-23" }),
        item({ title: "friend", owner_id: "friend", deadline: "2026-11-24" }),
        item({ title: "far", deadline: "2026-11-30" }),
      ],
      me,
      today,
      now,
    );
    expect(d.agenda.map((e) => e.item.title)).toEqual(["nobody", "mine"]);
  });

  it("nudges about old unsorted links, not fresh ones", () => {
    const d = buildDigest(
      [item({ title: "stale", kind: "unsorted", created_at: old }), item({ title: "fresh", kind: "unsorted" })],
      me,
      today,
      now,
    );
    expect(d.unsorted.map((i) => i.title)).toEqual(["stale"]);
  });

  it("is empty when there's nothing to say", () => {
    expect(isDigestEmpty(buildDigest([item({})], me, today, now))).toBe(true);
  });
});
