import { describe, expect, it } from "vitest";
import { generateApiKey, hashApiKey, readApiKey } from "./api-keys";
import { deadlineLabel, dueLabel, hourLabel, todayIn } from "./format";
import { safeNextPath, withParams } from "@/config/routes";
import { resolveJobsView } from "./jobs-view";
import { toSupabaseOrigin } from "@/config/public-env";

describe("api keys", () => {
  it("stores only a hash, and the hash matches the key", () => {
    const { key, prefix, hash } = generateApiKey();
    expect(key.startsWith("gs_")).toBe(true);
    expect(key.startsWith(prefix)).toBe(true);
    expect(hash).toBe(hashApiKey(key));
    expect(hash).not.toContain(key);
  });
  it("reads Bearer and x-api-key headers", () => {
    expect(readApiKey(new Headers({ authorization: "Bearer gs_abc" }))).toBe("gs_abc");
    expect(readApiKey(new Headers({ "x-api-key": "gs_abc" }))).toBe("gs_abc");
    expect(readApiKey(new Headers({ authorization: "gs_abc" }))).toBe("gs_abc");
    expect(readApiKey(new Headers({ authorization: "Bearer nope" }))).toBeNull();
  });
});

describe("format", () => {
  it("labels deadlines", () => {
    expect(deadlineLabel("2026-11-23", "2026-11-23")).toBe("Due today");
    expect(deadlineLabel("2026-11-26", "2026-11-23")).toBe("Due in 3 days");
    expect(deadlineLabel("2026-11-21", "2026-11-23")).toBe("Overdue by 2 days");
  });
  it("labels actions with a due date", () => {
    expect(dueLabel("Apply", "2026-11-24", "2026-11-23")).toBe("Apply tomorrow");
    expect(dueLabel("Follow up", "2026-11-26", "2026-11-23")).toBe("Follow up in 3 days");
    expect(dueLabel("Due", "2026-11-22", "2026-11-23")).toBe("Due: 1 day overdue");
  });
  it("labels hours", () => {
    expect(hourLabel(0)).toBe("12 AM");
    expect(hourLabel(21)).toBe("9 PM");
  });
  it("finds today in a time zone", () => {
    expect(todayIn("Asia/Kolkata", new Date("2026-11-23T20:00:00Z"))).toBe("2026-11-24");
  });
});

describe("safeNextPath", () => {
  it("blocks redirects to other sites", () => {
    expect(safeNextPath("//evil.com")).toBe("/today");
    expect(safeNextPath("https://evil.com")).toBe("/today");
    expect(safeNextPath("/items/1")).toBe("/items/1");
  });
});

describe("supabase url", () => {
  it("keeps only the project origin", () => {
    expect(toSupabaseOrigin("https://abcd.supabase.co")).toBe("https://abcd.supabase.co");
    expect(toSupabaseOrigin(" https://abcd.supabase.co/rest/v1/ ")).toBe("https://abcd.supabase.co");
    expect(() => toSupabaseOrigin("abcd.supabase.co")).toThrow();
  });
});

describe("withParams", () => {
  it("drops empty params", () => {
    expect(withParams("/jobs", { status: "applied", mine: null, open: "" })).toBe("/jobs?status=applied");
    expect(withParams("/jobs", {})).toBe("/jobs");
  });
});

describe("resolveJobsView", () => {
  it("prefers the link, then the remembered view, else lets the screen decide", () => {
    expect(resolveJobsView("table", "board")).toBe("table");
    expect(resolveJobsView(undefined, "board")).toBe("board");
    expect(resolveJobsView("nonsense", undefined)).toBeNull();
  });
});
