import { describe, expect, it, vi, beforeEach } from 'vitest';
import { GrnsService } from './grns.service.js';

function mockPrisma() {
  return {
    purchaseOrder: { findUnique: vi.fn().mockResolvedValue({ id: 1, status: 'Approved' }) },
    vendor: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    poLine: { findUnique: vi.fn().mockResolvedValue({ id: 1, poId: 1, poQty: 100, materialId: 1, accessoryId: null }) },
    grn: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, status: 'Received', ...data })),
      update: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
    },
    grnLine: { create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })) },
    stockLedger: {
      findMany: vi.fn().mockResolvedValue([]),
      aggregate: vi.fn().mockResolvedValue({ _sum: { qtyIn: 50, qtyOut: 10 } }),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
    },
  };
}

describe('GrnsService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let service: GrnsService;

  beforeEach(() => {
    prisma = mockPrisma();
    service = new GrnsService(prisma as any);
  });

  it('rejects qtyReceived over qtyOrdered and accepted+rejected over received', async () => {
    await expect(service.create({
      poId: 1, vendorId: 1, receiptDate: '2026-12-05',
      lines: [{ poLineId: 1, qtyReceived: 101, qtyAccepted: 101 }],
    } as any)).rejects.toThrow('exceeds qtyOrdered');
    await expect(service.create({
      poId: 1, vendorId: 1, receiptDate: '2026-12-05',
      lines: [{ poLineId: 1, qtyReceived: 50, qtyAccepted: 40, qtyRejected: 20 }],
    } as any)).rejects.toThrow('must not exceed qtyReceived');
  });

  it('inspect posts stock with running balanceAfter and is idempotent', async () => {
    prisma.grn.findUnique.mockResolvedValue({
      id: 1, status: 'Received',
      lines: [{ qtyAccepted: 30, poLine: { materialId: 1, accessoryId: null } }],
    });
    const first = await service.inspect(1, 'tester');
    expect(first.posted).toBe(true);
    expect(first.linesPosted).toBe(1);
    expect(prisma.stockLedger.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ qtyIn: 30, balanceAfter: 70, referenceType: 'GRN', referenceId: 1 }),
      }),
    );
    // Second inspect: ledger rows already exist -> skip posting.
    prisma.stockLedger.findMany.mockResolvedValueOnce([{ id: 9 }]);
    const second = await service.inspect(1, 'tester');
    expect(second.posted).toBe(false);
    expect(second.alreadyPosted).toBe(true);
    expect(prisma.stockLedger.create).toHaveBeenCalledTimes(1);
  });
});
