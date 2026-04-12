import { Test, TestingModule } from '@nestjs/testing';
import { FormsService } from './forms.service';
import { PrismaService } from '../common/prisma/prisma.service';

const mockPrisma = {
  form: {
    create: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    count: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
};

describe('FormsService', () => {
  let service: FormsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FormsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<FormsService>(FormsService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a form', async () => {
      const form = { id: '1', title: 'Test', ownerId: 'user-1' };
      mockPrisma.form.create.mockResolvedValue(form);

      const result = await service.create('user-1', { title: 'Test' });

      expect(result).toEqual(form);
      expect(mockPrisma.form.create).toHaveBeenCalledWith({
        data: { title: 'Test', description: undefined, ownerId: 'user-1' },
      });
    });
  });

  describe('findAll', () => {
    const userId = 'user-1';
    const defaultQuery = { page: 1, limit: 10, order: 'desc' as const, sortBy: 'createdAt' as const };

    it('should return paginated results', async () => {
      const forms = [{ id: '1', title: 'Form 1' }];
      mockPrisma.form.findMany.mockResolvedValue(forms);
      mockPrisma.form.count.mockResolvedValue(1);

      const result = await service.findAll(userId, defaultQuery);

      expect(result).toEqual({
        data: forms,
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });
    });

    it('should filter by status', async () => {
      mockPrisma.form.findMany.mockResolvedValue([]);
      mockPrisma.form.count.mockResolvedValue(0);

      await service.findAll(userId, { ...defaultQuery, status: 'DRAFT' as any });

      expect(mockPrisma.form.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { ownerId: userId, isActive: true, status: 'DRAFT' },
        }),
      );
    });

    it('should apply custom sorting', async () => {
      mockPrisma.form.findMany.mockResolvedValue([]);
      mockPrisma.form.count.mockResolvedValue(0);

      await service.findAll(userId, { ...defaultQuery, order: 'asc', sortBy: 'title' });

      expect(mockPrisma.form.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { title: 'asc' } }),
      );
    });

    it('should calculate skip for page 3', async () => {
      mockPrisma.form.findMany.mockResolvedValue([]);
      mockPrisma.form.count.mockResolvedValue(50);

      const result = await service.findAll(userId, { ...defaultQuery, page: 3 });

      expect(mockPrisma.form.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 10 }),
      );
      expect(result.meta.totalPages).toBe(5);
    });
  });

  describe('findOne', () => {
    it('should return a form', async () => {
      const form = { id: '1', title: 'Test' };
      mockPrisma.form.findFirst.mockResolvedValue(form);

      const result = await service.findOne('user-1', '1');
      expect(result).toEqual(form);
    });

    it('should throw NOT_FOUND if form does not exist', async () => {
      mockPrisma.form.findFirst.mockResolvedValue(null);

      await expect(service.findOne('user-1', '1')).rejects.toThrow('폼을 찾을 수 없습니다.');
    });
  });

  describe('update', () => {
    it('should update a form atomically', async () => {
      const updated = { id: '1', title: 'New' };
      mockPrisma.form.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.form.findFirst.mockResolvedValue(updated);

      const result = await service.update('user-1', '1', { title: 'New' });
      expect(result).toEqual(updated);
      expect(mockPrisma.form.updateMany).toHaveBeenCalledWith({
        where: { id: '1', ownerId: 'user-1', isActive: true },
        data: { title: 'New' },
      });
    });

    it('should throw NOT_FOUND if form does not exist', async () => {
      mockPrisma.form.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.update('user-1', '1', { title: 'New' })).rejects.toThrow('폼을 찾을 수 없습니다.');
    });
  });

  describe('remove', () => {
    it('should soft delete a form atomically', async () => {
      mockPrisma.form.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.remove('user-1', '1');
      expect(result).toEqual({ message: '폼이 삭제되었습니다.' });
      expect(mockPrisma.form.updateMany).toHaveBeenCalledWith({
        where: { id: '1', ownerId: 'user-1', isActive: true },
        data: { isActive: false },
      });
    });

    it('should throw NOT_FOUND if form does not exist', async () => {
      mockPrisma.form.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.remove('user-1', '1')).rejects.toThrow('폼을 찾을 수 없습니다.');
    });
  });
});
