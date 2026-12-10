// Helpers for turning order-form SKUs into the product codes they unlock.

// "26SCF" -> "SCF". SKUs start with the two-digit season year.
export function skuBaseCode(skuCode: string): string {
  return skuCode.replace(/^\d{2}/, "");
}

// Product codes an item unlocks: its explicit grants (bundles), otherwise
// its own base code.
export function grantedCodes(item: { sku_code: string; grants: string[] }): string[] {
  return item.grants.length > 0 ? item.grants : [skuBaseCode(item.sku_code)];
}

// "2026-2027" -> 2026, matching years.year.
export function seasonStartYear(season: string): number {
  const year = Number.parseInt(season.slice(0, 4), 10);
  if (!Number.isInteger(year)) throw new Error(`Bad season: ${season}`);
  return year;
}
