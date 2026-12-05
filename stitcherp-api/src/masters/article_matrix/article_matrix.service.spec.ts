import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ArticleMatrixService } from './article_matrix.service.js';

function mockPrisma() {
  return {
    articleMatrix: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      findUnique: vi.fn().mockResolvedValue(null),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
      update: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
      delete: vi.fn().mockResolvedValue({ id: 1 }),
    },
  };
}

describe('ArticleMatrixService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let service: ArticleMatrixService;

  beforeEach(() => {
    prisma = mockPrisma();
    service = new ArticleMatrixService(prisma as any);
  });

  it('lists with default pagination (limit 10)', async () => {
    const res = await service.list({});
    expect(prisma.articleMatrix.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 10, skip: 0 }),
    );
    expect(res.meta).toEqual({ page: 1, limit: 10, total: 0, totalPages: 0 });
  });

  it('throws NotFound when findOne misses', async () => {
    await expect(service.findOne(99)).rejects.toThrow('not found');
  });

  it('create passes through and update requires existing row', async () => {
    const created = await service.create({} as any, 'tester');
    expect(prisma.articleMatrix.create).toHaveBeenCalled();
    expect(created.createdBy).toBe('tester');
    await expect(service.update(1, {} as any)).rejects.toThrow('not found');
  });
});
