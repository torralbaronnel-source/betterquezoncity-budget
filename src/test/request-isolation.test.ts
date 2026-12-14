import { afterEach, describe, expect, it, vi } from "vitest";

import { createClient, type Client } from "@/api/client";
import portalConfig from "../../portal.config";
import { loadGaa } from "@/lib/gaa";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Server request isolation", () => {
  // Intentional behaviour change: SSR renders now share the client's TTL
  // memo (public, read-only API data; TTL matches the React Query
  // staleTime). Sharing cuts a warm SSR page from ~13 API calls to zero —
  // the previous per-request isolation made TTFB pay full API latency on
  // every page view. Isolation still holds where it matters: different
  // client instances (scripts/tests) never share, failures are evicted,
  // and entries expire after the TTL.
  it("reuses an API request promise between server renders within the TTL, then refetches", async () => {
    vi.stubGlobal("window", undefined);
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      new Response(JSON.stringify({ data: {} }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const client = createClient("https://budget.example.com");

    const first = client.overview();
    const second = client.overview();

    expect(second).toBe(first);
    await Promise.all([first, second]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // After the TTL (5 min, matching query staleTime) the entry is stale
    // and the next call really refetches.
    const now = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 6 * 60 * 1000);
    const third = client.overview();
    expect(third).not.toBe(first);
    await third;
    expect(fetchMock).toHaveBeenCalledTimes(2);
    now.mockRestore();
  });

  it("still reuses an API request promise in the browser", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      new Response(JSON.stringify({ data: {} }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const client = createClient("https://budget.example.com");

    const first = client.overview();
    const second = client.overview();

    expect(second).toBe(first);
    await first;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not reuse an enacted-budget search promise between server renders", async () => {
    vi.stubGlobal("window", undefined);
    const client = {
      base: "https://budget.example.com",
      gaaDepartments: vi.fn().mockResolvedValue({ data: [] }),
    } as unknown as Client;

    const first = loadGaa(client, portalConfig);
    const second = loadGaa(client, portalConfig);

    expect(first).not.toBe(second);
    await Promise.all([first, second]);
    expect(client.gaaDepartments).toHaveBeenCalledTimes(2);
  });
});
