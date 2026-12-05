import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ProgramsService } from './programs.service.js';

function mockPrisma() {
  return {
    customer: { findUnique: vi.fn().mockResolvedValue({ id: 1, customerCode: 'CUST1' }) },
    employee: { findUnique: vi.fn().mockResolvedValue({ id: 1, empName: 'A' }) },
    program: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      findUnique: vi.fn().mockResolvedValue(null),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
      update: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
      delete: vi.fn().mockResolvedValue({ id: 1 }),
    },
    programArticle: { createMany: vi.fn().mockResolvedValue({ count: 0 }) },
    programColor: { createMany: vi.fn().mockResolvedValue({ count: 0 }) },
    programSize: { createMany: vi.fn().mockResolvedValue({ count: 0 }) },
    articleMatrix: { findMany: vi.fn().mockResolvedValue([]) },
    articleCombo: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
      update: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
    },
  };
}

describe('ProgramsService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let service: ProgramsService;

  beforeEach(() => {
    prisma = mockPrisma();
    service = new ProgramsService(prisma as any);
  });

  it('auto-generates program name from customer code + brand + TC + weave', async () => {
    const p = await service.create(
      { customerId: 1, brand: 'Brand', threadCount: '180', weave: 'Percale', pmgrId: 1, lmgrId: 1 } as any,
      'tester',
    );
    expect(p.programName).toBe('CUST1 Brand 180 Percale');
  });

  it('rejects duplicate program name', async () => {
    prisma.program.findFirst.mockResolvedValueOnce({ id: 9 });
    await expect(
      service.create({ customerId: 1, brand: 'B', threadCount: '1', weave: 'W', pmgrId: 1, lmgrId: 1 } as any),
    ).rejects.toThrow('already exists');
  });

  it('rejects a past delivery date', async () => {
    await expect(
      service.create({ customerId: 1, brand: 'B', threadCount: '1', weave: 'W', pmgrId: 1, lmgrId: 1, deliveryDate: '2020-01-01' } as any),
    ).rejects.toThrow('deliveryDate');
  });

  it('generate-combos filters to valid matrix triples and skips existing', async () => {
    const program = {
      id: 1, programName: 'P', brand: 'B', threadCount: '1', weave: 'W',
      customer: { customerCode: 'C1' },
      programArticles: [{ article: { id: 1, articleName: 'Bed Sheet Set' } }],
      programColors: [
        { color: { id: 1, colorName: 'Ivory' } },
        { color: { id: 2, colorName: 'Navy' } },
      ],
      programSizes: [
        { size: { id: 1, sizeName: 'King' } },
        { size: { id: 2, sizeName: 'Queen' } },
      ],
    };
    prisma.program.findUnique.mockResolvedValue(program);
    // Only Ivory/Queen is valid (Bed Sheet Set/Ivory/King is NOT allowed per DDL notes)
    prisma.articleMatrix.findMany.mockResolvedValue([{ articleId: 1, colorId: 1, sizeId: 2 }]);
    const res = await service.generateCombos(1, 'tester');
    expect(res.created).toBe(1);
    expect(res.skipped).toBe(3);
    expect(prisma.articleCombo.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ skuCode: '1-Bed Sheet Set.Ivory.Queen' }) }),
    );
  });

  it('updateCombo rejects negative qty/price', async () => {
    await expect(service.updateCombo(1, 1, { orderQty: -1 })).rejects.toThrow('>= 0');
    await expect(service.updateCombo(1, 1, { unitPrice: -5 })).rejects.toThrow('>= 0');
  });
});
