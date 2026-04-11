import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { FindAllFormsQueryDto } from './find-all-forms-query.dto';

describe('FindAllFormsQueryDto', () => {
  it('should use default values when no input provided', async () => {
    const dto = plainToInstance(FindAllFormsQueryDto, {});
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
    expect(dto.order).toBe('desc');
    expect(dto.sortBy).toBe('created_at');
    expect(dto.status).toBeUndefined();
  });

  it('should accept valid status DRAFT', async () => {
    const dto = plainToInstance(FindAllFormsQueryDto, { status: 'DRAFT' });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
    expect(dto.status).toBe('DRAFT');
  });

  it('should accept valid status PUBLISHED', async () => {
    const dto = plainToInstance(FindAllFormsQueryDto, { status: 'PUBLISHED' });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should reject invalid status', async () => {
    const dto = plainToInstance(FindAllFormsQueryDto, { status: 'INVALID' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should accept valid sortBy values', async () => {
    for (const sortBy of ['created_at', 'updated_at', 'title']) {
      const dto = plainToInstance(FindAllFormsQueryDto, { sortBy });
      const errors = await validate(dto);
      expect(errors.length).toBe(0);
    }
  });

  it('should reject invalid sortBy', async () => {
    const dto = plainToInstance(FindAllFormsQueryDto, { sortBy: 'invalid_field' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should inherit pagination validation from parent', async () => {
    const dto = plainToInstance(FindAllFormsQueryDto, { page: 0, limit: 200 });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThanOrEqual(2);
  });
});
