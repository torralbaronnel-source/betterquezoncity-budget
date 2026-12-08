import { afterEach, describe, expect, it, vi } from "vitest";

import { createClient, type Client } from "@/api/client";
import portalConfig from "../../portal.config";
import { loadGaa } from "@/lib/gaa";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Server request isolation", () => {
  it("does not reuse an API request promise between server renders", async () => {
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

    expect(first).not.toBe(second);
    await Promise.all([first, second]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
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
