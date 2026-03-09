const VALID_PAGE_SIZES = [10, 25, 50, 100] as const;
type ValidPageSize = (typeof VALID_PAGE_SIZES)[number];

const DEFAULT_PAGE_SIZE: ValidPageSize = 25;
const KEY_PREFIX = "pi:pageSize:";

export function getStoredPageSize(tableKey: string): number {
  try {
    const raw = localStorage.getItem(`${KEY_PREFIX}${tableKey}`);
    if (raw === null) return DEFAULT_PAGE_SIZE;
    const parsed = parseInt(raw, 10);
    if ((VALID_PAGE_SIZES as readonly number[]).includes(parsed)) {
      return parsed;
    }
    return DEFAULT_PAGE_SIZE;
  } catch {
    return DEFAULT_PAGE_SIZE;
  }
}

export function setStoredPageSize(tableKey: string, size: number): void {
  try {
    localStorage.setItem(`${KEY_PREFIX}${tableKey}`, String(size));
  } catch {
    // localStorage unavailable (e.g. restricted private browsing)
  }
}
