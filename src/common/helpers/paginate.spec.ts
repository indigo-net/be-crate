import { paginate } from './paginate';

describe('paginate', () => {
  it('should return correct pagination format', () => {
    const result = paginate([{ id: '1' }], { page: 1, limit: 10, total: 25 });

    expect(result).toEqual({
      data: [{ id: '1' }],
      meta: { page: 1, limit: 10, total: 25, totalPages: 3 },
    });
  });

  it('should return totalPages 0 when total is 0', () => {
    const result = paginate([], { page: 1, limit: 10, total: 0 });
    expect(result.meta.totalPages).toBe(0);
  });

  it('should handle limit 0 safely', () => {
    const result = paginate([], { page: 1, limit: 0, total: 10 });
    expect(result.meta.totalPages).toBe(0);
  });
});
