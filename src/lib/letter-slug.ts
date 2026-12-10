/**
 * District-id slug for /letter/<slug> URLs. Kept in its own tiny module so
 * components that only need the slug (district cards, review links) don't
 * pull the full letter composer chunk into their initial bundle.
 */
export function letterSlug(districtId: string): string {
  return districtId
    .replace(/^leg:/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
