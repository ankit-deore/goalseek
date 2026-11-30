import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }),
    }),
  }),
}));

const { POST } = await import("./route");

function capture(headers: Record<string, string>) {
  return POST(
    new NextRequest("https://goalseek.test/api/capture", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify({ text: "https://example.com/job" }),
    }),
  );
}

describe("POST /api/capture", () => {
  it("explains a missing key in words the Shortcut can show", async () => {
    const res = await capture({});
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("missing_api_key");
    expect(body.message).toMatch(/GoalSeek/);
  });

  it("rejects an unknown key with a readable message", async () => {
    const res = await capture({ authorization: "Bearer gs_not_a_real_key" });
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error).toBe("invalid_api_key");
    expect(body.message).toMatch(/Settings/);
  });
});
