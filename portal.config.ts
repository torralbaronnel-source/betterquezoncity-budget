/**
 * This portal's configuration: the only file a fork needs to edit.
 * What each field means: src/config.ts. Generate one with `npm run setup`;
 * check it against the live API with `npm run check`.
 *
 * Quezon City: a highly urbanised city with its own legislative districts.
 * Its two DPWH offices serve its six districts (the 1st serves four, the 2nd
 * two: Tier B), so their figures are shown whole, never split. Based on
 * `examples/city.config.ts` in the upstream template.
 */
import { defineConfig } from './src/config';

export default defineConfig({
  id: 'quezon-city',
  kind: 'city',
  name: 'Quezon City',
  operator: { name: 'torralbaronnel-source', url: 'https://github.com/torralbaronnel-source' },
  logo: '/qc-media/site/betterquezoncity-logo.svg',
  siteUrl: 'https://quezon-city-budget.lovable.app',
  scope: {
    offices: [
      'Quezon City 1st District Engineering Office',
      'Quezon City 2nd District Engineering Office',
    ],
    places: [{ label: 'Quezon City', region: 'NCR' }],
    districts: [
      'leg:quezon-city:1st', 'leg:quezon-city:2nd', 'leg:quezon-city:3rd',
      'leg:quezon-city:4th', 'leg:quezon-city:5th', 'leg:quezon-city:6th',
    ],
    exclude: [],
  },
  reporting: { enabled: false },
});
