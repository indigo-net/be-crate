import { paginate } from './paginate';

describe('paginate', () => {
  it('should return correct pagination format', () => {
    const data = [{ id: '1' }, { id: '2' }];
    const result = paginate(data, { page: 1, limit: 10, total: 25 });

    expect(result).toEqual({
      success: true,
      data: [{ id: '1' }, { id: '2' }],
      meta: {
        page: 1,
        limit: 10,
        total: 25,
        totalPages: 3,
      },
    });
  });

  it('should calculate totalPages correctly for exact division', () => {
    const result = paginate([], { page: 1, limit: 10, total: 20 });
    expect(result.meta.totalPages).toBe(2);
  });

  it('should return totalPages 0 when total is 0', () => {
    const result = paginate([], { page: 1, limit: 10, total: 0 });
    expect(result.meta.totalPages).toBe(0);
  });

  it('should return totalPages 1 when total equals limit', () => {
    const result = paginate([], { page: 1, limit: 10, total: 10 });
    expect(result.meta.totalPages).toBe(1);
  });
});
