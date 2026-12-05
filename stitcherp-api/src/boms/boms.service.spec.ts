import { describe, expect, it, vi, beforeEach } from 'vitest';
import { BomsService } from './boms.service.js';

function mockPrisma() {
  return {
    program: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    article: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    bom: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      findUnique: vi.fn().mockResolvedValue(null),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, approvalStatus: 'Draft', ...data })),
      update: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, approvalStatus: 'Draft', ...data })),
      delete: vi.fn().mockResolvedValue({ id: 1 }),
    },
    bomLine: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
    },
    approvalHistory: { create: vi.fn().mockResolvedValue({ id: 1 }) },
  };
}

const draftBom = (over: any = {}) => ({
  id: 1, programId: 1, articleId: 1, versionNo: 1, approvalStatus: 'Draft',
  submittedBy: null, ...over,
});

describe('BomsService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let service: BomsService;

  beforeEach(() => {
    prisma = mockPrisma();
    service = new BomsService(prisma as any);
  });

  it('auto-increments versionNo per (program, article)', async () => {
    prisma.bom.findFirst.mockResolvedValueOnce({ versionNo: 2 });
    const bom = await service.create({ programId: 1, articleId: 1 }, 'tester');
    expect(bom.versionNo).toBe(3);
  });

  it('addLine rejects both/neither FK, bad consumption, bad wastePct, duplicates', async () => {
    prisma.bom.findUnique.mockResolvedValue(draftBom());
    await expect(service.addLine(1, { lineType: 'FABRIC', materialId: 1, accessoryId: 2, consumption: 1 } as any)).rejects.toThrow('Exactly one');
    await expect(service.addLine(1, { lineType: 'FABRIC', consumption: 1 } as any)).rejects.toThrow('Exactly one');
    await expect(service.addLine(1, { lineType: 'FABRIC', materialId: 1, consumption: 0 } as any)).rejects.toThrow('consumption');
    await expect(service.addLine(1, { lineType: 'FABRIC', materialId: 1, consumption: 1, wastePct: 101 } as any)).rejects.toThrow('wastePct');
    prisma.bomLine.findFirst.mockResolvedValueOnce({ id: 5 });
    await expect(service.addLine(1, { lineType: 'FABRIC', materialId: 1, consumption: 1 } as any)).rejects.toThrow('Duplicate line');
  });

  it('approve enforces Submitted-only and approver != submitter (-20002)', async () => {
    prisma.bom.findUnique.mockResolvedValue(draftBom());
    await expect(service.approve(1, 'boss')).rejects.toThrow('Submitted');
    prisma.bom.findUnique.mockResolvedValue(draftBom({ approvalStatus: 'Submitted', submittedBy: 'alice' }));
    await expect(service.approve(1, 'alice')).rejects.toThrow('-20002');
    prisma.bom.update.mockResolvedValueOnce({ id: 1, approvalStatus: 'Approved' });
    const ok = await service.approve(1, 'boss');
    expect(ok.approvalStatus).toBe('Approved');
    expect(prisma.approvalHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ entityType: 'BOM', action: 'Approved', actor: 'boss' }) }),
    );
  });

  it('submit moves Draft -> Submitted and writes history', async () => {
    prisma.bom.findUnique.mockResolvedValue(draftBom());
    prisma.bom.update.mockResolvedValueOnce({ id: 1, approvalStatus: 'Submitted' });
    const res = await service.submit(1, 'alice');
    expect(res.approvalStatus).toBe('Submitted');
    expect(prisma.approvalHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: 'Submitted' }) }),
    );
  });
});
