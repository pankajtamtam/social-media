import { parsePageParams, parseSort, paged, toPrismaSkipTake } from '../../src/utils/pagination';

describe('pagination', () => {
  it('parses + clamps page params', () => {
    expect(parsePageParams({ page: '2', pageSize: '50' })).toEqual({ page: 2, pageSize: 50 });
    expect(parsePageParams({ page: '0', pageSize: '999' })).toEqual({ page: 1, pageSize: 100 });
    expect(parsePageParams({})).toEqual({ page: 1, pageSize: 20 });
  });

  it('parseSort allowlists fields', () => {
    expect(parseSort('foo:asc,createdAt:desc,bogus:asc', ['createdAt', 'foo']))
      .toEqual([{ field: 'foo', direction: 'asc' }, { field: 'createdAt', direction: 'desc' }]);
    expect(parseSort('foo:weird', ['foo'])).toEqual([{ field: 'foo', direction: 'asc' }]);
    expect(parseSort(undefined, ['x'])).toEqual([]);
  });

  it('toPrismaSkipTake computes the offset', () => {
    expect(toPrismaSkipTake({ page: 3, pageSize: 25 })).toEqual({ skip: 50, take: 25 });
  });

  it('paged wraps + reports totals', () => {
    const result = paged([1, 2, 3], 10, { page: 1, pageSize: 3 });
    expect(result.data).toEqual([1, 2, 3]);
    expect(result.meta).toEqual({ page: 1, pageSize: 3, total: 10, totalPages: 4 });
  });
});
