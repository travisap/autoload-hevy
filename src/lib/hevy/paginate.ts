export interface PaginatedPage {
  page_count?: number;
  pageCount?: number;
  [key: string]: unknown;
}

export interface PageFetcher {
  (page: number, pageSize: number): Promise<PaginatedPage>;
}

const DEFAULT_MAX_PAGES = 100;

function readPageCount(data: PaginatedPage): number | null {
  const raw = data.page_count ?? data.pageCount;
  if (raw == null) return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 1 ? value : null;
}

/**
 * Walk every Hevy list page. Continues when `page_count` is missing so a
 * first-page-only response cannot hide later exercise templates.
 */
export async function collectAllPages<T>(
  fetchPage: PageFetcher,
  key: string,
  pageSize: number,
  maxPages = DEFAULT_MAX_PAGES,
): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  let pageCount: number | null = null;

  while (page <= maxPages) {
    const data = await fetchPage(page, pageSize);
    const reported = readPageCount(data);
    if (reported != null) pageCount = reported;

    const chunk = (data[key] as T[]) ?? [];
    items.push(...chunk);

    if (chunk.length === 0) break;
    if (pageCount != null && page >= pageCount) break;
    if (pageCount == null && chunk.length < pageSize) break;
    page += 1;
  }

  return items;
}
