import { describe, expect, it, vi } from 'vitest';
import rootSnap from '../qc-data/qc-root-snapshot.json';
import gaaSnap from '../qc-data/qc-gaa-snapshot.json';
import bicamSnap from '../qc-data/qc-bicam-snapshot.json';
import {
  districtsQueryOptionsForIds,
  gaaQueryOptions,
  overviewQueryOptions,
  scopeQueryOptions,
} from '../lib/queries';
import {
  bicamChangesQueryOptions,
  bicamQcDecidedQueryOptions,
  bicamSummaryQueryOptions,
} from '../lib/bicam';

type RootSnap = { overview?: { data?: { datasets?: unknown[] } }; scope?: { projects?: unknown[] }; districts?: unknown[] };
type GaaSnap = { searched?: number; rows?: unknown[] };
type BicamSnap = { summary?: { summary?: { totals?: { programmed?: unknown } } }; qcDecided?: { rows?: unknown[] } };

describe('build-time portal snapshots', () => {
  it('root snapshot has overview, scope projects and six districts', () => {
    const snap = rootSnap as RootSnap;
    expect(snap.overview?.data?.datasets?.length).toBeGreaterThan(0);
    expect(snap.scope?.projects?.length).toBeGreaterThan(0);
    expect(snap.districts?.length).toBe(6);
  });

  it('gaa snapshot covers all departments and has program rows', () => {
    const snap = gaaSnap as GaaSnap;
    expect(snap.searched).toBe(38);
    expect(snap.rows?.length).toBeGreaterThan(0);
  });

  it('bicam snapshot has summary and QC lines', () => {
    const snap = bicamSnap as BicamSnap;
    expect(snap.summary?.summary?.totals?.programmed).toBeTruthy();
    expect(snap.qcDecided?.rows?.length).toBeGreaterThan(0);
  });

  it('auto-loaded queries resolve from snapshots without any live fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      throw new Error('live API fetch should not run for snapshot-backed queries');
    });
    const run = (opts: { queryFn?: unknown }) => (opts.queryFn as () => Promise<unknown>)();
    try {
      const overview = (await run(overviewQueryOptions())) as { data?: { datasets?: unknown[] } };
      expect(overview.data?.datasets?.length).toBeGreaterThan(0);

      const scope = (await run(scopeQueryOptions())) as { projects?: unknown[] };
      expect(scope.projects?.length).toBeGreaterThan(0);

      const districts = (await run(districtsQueryOptionsForIds(['leg:quezon-city:1st', 'leg:quezon-city:2nd']))) as unknown[];
      expect(districts.length).toBe(2);

      const gaa = (await run(gaaQueryOptions())) as { rows?: unknown[] };
      expect(gaa.rows?.length).toBeGreaterThan(0);

      const summary = (await run(bicamSummaryQueryOptions())) as { summary?: unknown };
      expect(summary.summary).toBeTruthy();

      const changes = (await run(bicamChangesQueryOptions())) as unknown[];
      expect(Array.isArray(changes)).toBe(true);

      const qc = (await run(bicamQcDecidedQueryOptions())) as { rows?: unknown[] };
      expect(qc.rows?.length).toBeGreaterThan(0);
    } finally {
      fetchSpy.mockRestore();
    }
    expect(fetchSpy).toHaveBeenCalledTimes(0);
  });
});
