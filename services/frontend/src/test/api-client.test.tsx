import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClient } from "@/src/services/api/client";

describe("ApiClient (HttpOnly cookie auth, QR session, idempotency)", () => {
  const client = new ApiClient("http://localhost:8080");

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends credentials: include without Authorization Bearer headers", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ status: "ok" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res = await client.get<{ readonly status: string }>(
      "/api/v1/branches",
    );

    expect(res.ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const init = fetchSpy.mock.calls[0]?.[1];
    expect(init?.credentials).toBe("include");
    const headers = new Headers(init?.headers);
    expect(headers.has("Authorization")).toBe(false);
  });

  it("injects X-Session-Token and Idempotency-Key headers cleanly", async () => {
    window.localStorage.setItem("soa_hotpot_qr_token_v1", "other-tab-token");
    window.sessionStorage.setItem("soa_hotpot_qr_token_v1", "qr-opaque-tok");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "ord-1" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res = await client.post<{ readonly id: string }>(
      "/api/v1/orders/quote",
      { order_id: "ord-1" },
      { idempotencyKey: "idem-123" },
    );

    expect(res.ok).toBe(true);
    const headers = new Headers(fetchSpy.mock.calls[0]?.[1]?.headers);
    expect(headers.get("X-Session-Token")).toBe("qr-opaque-tok");
    expect(headers.get("Idempotency-Key")).toBe("idem-123");
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("refreshes HttpOnly session cookie once on 401 and retries request", async () => {
    // Simulate a logged-in staff user so the refresh guard allows the refresh
    window.sessionStorage.setItem(
      "activeUser",
      JSON.stringify({ role: "CASHIER" }),
    );

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "expired" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ total_tips: 50000 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    const res = await client.get<{ readonly total_tips: number }>(
      "/api/v1/payments/tips",
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.total_tips).toBe(50000);
    }
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(String(fetchSpy.mock.calls[1]?.[0])).toContain(
      "/api/v1/auth/refresh",
    );
    expect(fetchSpy.mock.calls[1]?.[1]?.credentials).toBe("include");
  });

  it("extracts structured error messages from FastAPI envelopes", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ detail: { message: "Voucher expired" } }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const res = await client.post("/api/v1/promotions/apply", {
      voucher_code: "OLD",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.status).toBe(400);
      expect(res.error.message).toBe("Voucher expired");
    }
  });
});
