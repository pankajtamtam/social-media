import type { PageMeta, PageParams, Paged, SortField } from '../types';

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;

export function parsePageParams(input: { page?: unknown; pageSize?: unknown }): PageParams {
  const page = Math.max(1, Number(input.page ?? 1) || 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(input.pageSize ?? DEFAULT_PAGE_SIZE) || DEFAULT_PAGE_SIZE));
  return { page, pageSize };
}

/**
 * Parse `?sort=field:asc,other:desc` into a typed array, restricted to an allowlist.
 */
export function parseSort(raw: unknown, allowed: readonly string[]): SortField[] {
  if (typeof raw !== 'string' || raw.length === 0) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s): SortField | null => {
      const [field, dir] = s.split(':');
      if (!field || !allowed.includes(field)) return null;
      const direction = dir?.toLowerCase() === 'desc' ? 'desc' : 'asc';
      return { field, direction };
    })
    .filter((x): x is SortField => x !== null);
}

export function pageMeta(total: number, { page, pageSize }: PageParams): PageMeta {
  return { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export function paged<T>(data: T[], total: number, params: PageParams): Paged<T> {
  return { data, meta: pageMeta(total, params) };
}

export function toPrismaSkipTake(params: PageParams): { skip: number; take: number } {
  return { skip: (params.page - 1) * params.pageSize, take: params.pageSize };
}
