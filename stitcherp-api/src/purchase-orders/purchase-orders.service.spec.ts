import { describe, expect, it, vi, beforeEach } from 'vitest';
import { PurchaseOrdersService, roundUpToMoq } from './purchase-orders.service.js';

function mockPrisma() {
  return {
    program: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    customer: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    vendor: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    purchaseOrder: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, status: 'Draft', ...data })),
      update: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
      delete: vi.fn().mockResolvedValue({ id: 1 }),
    },
    poLine: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
    },
    poLineSplit: {
      aggregate: vi.fn().mockResolvedValue({ _sum: { splitQty: 0 } }),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
    },
    bom: { findUnique: vi.fn().mockResolvedValue(null) },
    articleCombo: { aggregate: vi.fn().mockResolvedValue({ _sum: { orderQty: 100 } }) },
    materialVendor: { findFirst: vi.fn().mockResolvedValue(null) },
    accessoryVendor: { findFirst: vi.fn().mockResolvedValue(null) },
    approvalHistory: { create: vi.fn().mockResolvedValue({ id: 1 }) },
  };
}

describe('PurchaseOrdersService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let service: PurchaseOrdersService;

  beforeEach(() => {
    prisma = mockPrisma();
    service = new PurchaseOrdersService(prisma as any);
  });

  it('generates PO-YYYY-000001 numbering', async () => {
    prisma.purchaseOrder.count.mockResolvedValueOnce(0);
    const po = await service.create({ programId: 1, customerId: 1, poDate: '2026-12-05' } as any, 'tester');
    expect(po.poNumber).toMatch(/^PO-2026-000001$/);
  });

  it('retries once on a po_number unique conflict', async () => {
    prisma.purchaseOrder.count.mockResolvedValue(5);
    const err: any = new Error('Unique constraint failed');
    err.code = 'P2002';
    prisma.purchaseOrder.create.mockRejectedValueOnce(err);
    prisma.purchaseOrder.create.mockResolvedValueOnce({ id: 2, poNumber: 'PO-2026-000007' });
    const po = await service.create({ programId: 1, customerId: 1, poDate: '2026-12-05' } as any);
    expect(po.poNumber).toBe('PO-2026-000007');
    expect(prisma.purchaseOrder.create).toHaveBeenCalledTimes(2);
  });

  it('rejects deliveryDate before poDate', async () => {
    await expect(
      service.create({ programId: 1, customerId: 1, poDate: '2026-12-10', deliveryDate: '2026-12-01' } as any),
    ).rejects.toThrow('deliveryDate');
  });

  it('totals are grouped by currency, never summed across currencies', () => {
    const totals = service.totalsByCurrency(
      { currency: 'PKR' },
      [
        { poQty: 10, rate: 100, currency: 'PKR' },
        { poQty: 2, rate: 5, currency: 'USD' },
        { poQty: 5, rate: 10, currency: null },
      ],
    );
    expect(totals).toEqual(
      expect.arrayContaining([
        { currency: 'PKR', total: 1050 },
        { currency: 'USD', total: 10 },
      ]),
    );
  });

  it('load-from-bom refuses a non-Approved BOM', async () => {
    prisma.purchaseOrder.findUnique.mockResolvedValue({ id: 1, status: 'Draft', currency: 'PKR' });
    prisma.bom.findUnique.mockResolvedValue({ id: 1, programId: 1, approvalStatus: 'Draft', lines: [] });
    await expect(service.loadFromBom(1, { bomId: 1, vendorId: 1 } as any)).rejects.toThrow('Approved BOM');
  });

  it('load-from-bom computes totalCons/poQty with waste and MOQ rounding', async () => {
    prisma.purchaseOrder.findUnique.mockResolvedValue({ id: 1, status: 'Draft', currency: 'PKR', lines: [] });
    prisma.bom.findUnique.mockResolvedValue({
      id: 1, programId: 1, approvalStatus: 'Approved',
      lines: [{ id: 1, lineType: 'FABRIC', materialId: 1, accessoryId: null, consumption: 1.15, wastePct: 0 }],
    });
    prisma.materialVendor.findFirst.mockResolvedValue({ vendorId: 1, rate: 500, moq: 100 });
    const res = await service.loadFromBom(1, { bomId: 1, vendorId: 1, totalSoQty: 1800 } as any);
    expect(res.linesCreated).toBe(1);
    const created = prisma.poLine.create.mock.calls[0][0].data;
    expect(created.totalCons).toBe(2070); // CEIL(1.15 * 1800)
    expect(created.poQty).toBe(2100); // rounded up to MOQ 100
  });

  it('splits may not exceed poQty in total', async () => {
    prisma.purchaseOrder.findUnique.mockResolvedValue({ id: 1, status: 'Draft' });
    prisma.poLine.findUnique.mockResolvedValue({ id: 1, poId: 1, poQty: 100 });
    prisma.poLineSplit.aggregate.mockResolvedValue({ _sum: { splitQty: 60 } });
    await expect(service.addSplit(1, 1, { vendorId: 1, splitQty: 50 } as any)).rejects.toThrow('must not exceed poQty');
    const ok = await service.addSplit(1, 1, { vendorId: 1, splitQty: 40 } as any);
    expect(ok.splitQty).toBe(40);
  });

  it('submit requires at least one line', async () => {
    prisma.purchaseOrder.findUnique.mockResolvedValue({ id: 1, status: 'Draft', lines: [] });
    await expect(service.submit(1, 'alice')).rejects.toThrow('at least one line');
  });

  it('roundUpToMoq rounds up to MOQ multiples', () => {
    expect(roundUpToMoq(2070, 100)).toBe(2100);
    expect(roundUpToMoq(2000, 100)).toBe(2000);
    expect(roundUpToMoq(5, null)).toBe(5);
  });
});
