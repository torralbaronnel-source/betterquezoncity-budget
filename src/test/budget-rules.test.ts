import { describe, expect, it } from "vitest";

import type { ProjectRow } from "@/api/types";
import { GAA_YEARS, type GaaProgram } from "@/api/types";
import portalConfig from "../../portal.config";
import { projectsCsv } from "@/lib/csv";
import { php, phpDelta, phpFull } from "@/lib/format";
import { gaaYearTotals, hasYear } from "@/lib/gaa";
import { onlyInsideWords } from "@/lib/match";
import { reportHref } from "@/lib/report";
import { summarise, type ScopedProject } from "@/lib/scope";

function project(overrides: Partial<ProjectRow> = {}): ScopedProject {
  return {
    id: "house-reading:1",
    dataset: "dpwh",
    title: "Rehabilitation of Quezon City Road",
    program: "DPWH",
    pap: null,
    region: "NCR",
    region_key: "NCR",
    office: "Quezon City 1st District Engineering Office",
    office_kind: "deo",
    zone: null,
    trace: "test",
    status_label: "Increased",
    bridge_group: "increased",
    group_label: "Increased",
    held: false,
    nep_php: 100_000_000,
    hgab2_php: null,
    hgab3_php: 150_000_000,
    house_php: 150_000_000,
    api_php: null,
    delta_php: 50_000_000,
    nep_page: 10,
    hgab2_page: null,
    hgab3_page: 20,
    pdf_url: { nep: "https://example.com/nep.pdf", hgab3: "https://example.com/house.pdf" },
    flags: [],
    lon: null,
    lat: null,
    url: "https://budget.bettergov.ph/project",
    api_url: "/api/v1/hgab/2027/datasets/dpwh/projects/house-reading%3A1",
    key: "dpwh:house-reading:1",
    reasons: [{ kind: "office", label: "Quezon City 1st District Engineering Office" }],
    ...overrides,
  };
}

describe("Budget comparison rules", () => {
  it("keeps NEP and House bill totals separate instead of adding versions", () => {
    const result = summarise([project()]);

    expect(result.nep).toEqual({ rows: 1, php: 100_000_000 });
    expect(result.house).toEqual({ rows: 1, php: 150_000_000 });
    expect(result.groups.increased.nep_php).toBe(100_000_000);
    expect(result.groups.increased.house_php).toBe(150_000_000);
  });

  it("treats a missing amount as absent, never as zero", () => {
    const result = summarise([project({ nep_php: null, delta_php: null })]);

    expect(result.nep.rows).toBe(0);
    expect(result.nep.php).toBe(0);
    expect(php(null)).toBe("—");
    expect(phpDelta(null)).toBe("—");
    expect(php(0)).toBe("₱0");
  });

  it("formats exact pesos and signed changes", () => {
    expect(phpFull(4_744_932_000)).toBe("₱4,744,932,000");
    expect(php(150_000_000)).toBe("₱150.0M");
    expect(phpDelta(50_000_000)).toBe("+₱50.0M");
    expect(phpDelta(-50_000_000)).toBe("−₱50.0M");
    expect(phpDelta(0)).toBe("no change");
  });

  it("keeps the two named DPWH offices, six districts, and only the documented Lucena exclusion", () => {
    expect(portalConfig.scope.offices).toEqual([
      "Quezon City 1st District Engineering Office",
      "Quezon City 2nd District Engineering Office",
    ]);
    expect(portalConfig.scope.districts).toHaveLength(6);
    // The House bill puts a Lucena City line under the QC 2nd DEO (NCR).
    // It is excluded with a reason, never hidden silently.
    expect(portalConfig.scope.exclude).toHaveLength(1);
    expect(portalConfig.scope.exclude?.[0]?.key).toBe("dpwh:house-reading:6319");
    expect(portalConfig.scope.exclude?.[0]?.reason).toMatch(/Lucena/);
  });
});

describe("Place matching", () => {
  it("accepts whole words and rejects matches only inside longer words", () => {
    expect(onlyInsideWords("Taytay", "Taytay Road")).toBe(false);
    expect(onlyInsideWords("Taytay", "Taytayan Road")).toBe(true);
    expect(onlyInsideWords("Taytay", "Puntataytay Road")).toBe(true);
  });

  it("matches place names regardless of case and accents", () => {
    expect(onlyInsideWords("Los Banos", "LOS BAÑOS HEALTH FACILITY")).toBe(false);
  });
});

describe("Enacted-budget years", () => {
  const row: GaaProgram = {
    department_id: "dpwh",
    agency_id: "dpwh-central",
    fam_key: "family-1",
    name: "Quezon City Program",
    ids_count: 2,
    years: {
      "2025": { count: 1, amount: 0 },
      "2026": { count: 1, amount: 25_000_000 },
    },
  };

  it("does not count a carried-forward zero-peso line as funded", () => {
    expect(hasYear(row, 2025)).toBe(false);
    expect(hasYear(row, 2026)).toBe(true);
  });

  it("keeps each enacted year's appropriation separate", () => {
    const totals = gaaYearTotals([row]);

    expect(totals).toHaveLength(GAA_YEARS.length);
    expect(totals.find((total) => total.year === 2025)).toEqual({ year: 2025, programs: 0, amount: 0 });
    expect(totals.find((total) => total.year === 2026)).toEqual({ year: 2026, programs: 1, amount: 25_000_000 });
  });
});

describe("Public exports and reporting", () => {
  it("exports exact amounts, audit links, and escaped titles", () => {
    const csv = projectsCsv([project({ title: 'Road "A", Quezon City' })]);

    expect(csv).toContain('program,id,title,program_line');
    expect(csv).toContain('"Road ""A"", Quezon City"');
    expect(csv).toContain("100000000");
    expect(csv).toContain("150000000");
    expect(csv).toContain("https://example.com/house.pdf");
  });

  it("keeps citizen reporting disabled until the central service exists", () => {
    expect(reportHref(portalConfig, project(), "https://example.com/projects/dpwh/1")).toBeNull();
  });
});
