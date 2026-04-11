import { Test, TestingModule } from '@nestjs/testing';
import { FormsService } from './forms.service';
import { PrismaService } from '../common/prisma/prisma.service';

const mockPrisma = {
  form: {
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    findFirst: jest.fn(),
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

  describe('findAll', () => {
    const userId = 'user-1';

    it('should return paginated results with defaults', async () => {
      const forms = [{ id: '1', title: 'Form 1' }];
      mockPrisma.form.findMany.mockResolvedValue(forms);
      mockPrisma.form.count.mockResolvedValue(1);

      const result = await service.findAll(userId, {
        page: 1,
        limit: 10,
        order: 'desc',
        sortBy: 'created_at',
      });

      expect(result).toEqual({
        success: true,
        data: forms,
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });

      expect(mockPrisma.form.findMany).toHaveBeenCalledWith({
        where: { owner_id: userId, is_active: true },
        skip: 0,
        take: 10,
        orderBy: { created_at: 'desc' },
      });
    });

    it('should filter by status when provided', async () => {
      mockPrisma.form.findMany.mockResolvedValue([]);
      mockPrisma.form.count.mockResolvedValue(0);

      await service.findAll(userId, {
        page: 1,
        limit: 10,
        order: 'desc',
        sortBy: 'created_at',
        status: 'DRAFT' as any,
      });

      expect(mockPrisma.form.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { owner_id: userId, is_active: true, status: 'DRAFT' },
        }),
      );
    });

    it('should apply custom sorting', async () => {
      mockPrisma.form.findMany.mockResolvedValue([]);
      mockPrisma.form.count.mockResolvedValue(0);

      await service.findAll(userId, {
        page: 1,
        limit: 10,
        order: 'asc',
        sortBy: 'title',
      });

      expect(mockPrisma.form.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { title: 'asc' },
        }),
      );
    });

    it('should calculate skip correctly for page 3', async () => {
      mockPrisma.form.findMany.mockResolvedValue([]);
      mockPrisma.form.count.mockResolvedValue(50);

      const result = await service.findAll(userId, {
        page: 3,
        limit: 10,
        order: 'desc',
        sortBy: 'created_at',
      });

      expect(mockPrisma.form.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20, take: 10 }),
      );
      expect(result.meta.totalPages).toBe(5);
    });
  });
});
