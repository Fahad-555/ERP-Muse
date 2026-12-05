import { describe, expect, it, vi, beforeEach } from 'vitest';
import { PurchaseRequisitionsService } from './purchase-requisitions.service.js';

function mockPrisma() {
  return {
    program: { findUnique: vi.fn().mockResolvedValue({ id: 1, customerId: 1, currency: 'PKR' }) },
    purchaseRequisition: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, status: 'Draft', ...data })),
      update: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
      delete: vi.fn().mockResolvedValue({ id: 1 }),
    },
    prLine: {
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
    },
    purchaseOrder: {
      count: vi.fn().mockResolvedValue(0),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 10, status: 'Draft', ...data })),
    },
    poLine: { create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })) },
    materialVendor: { findFirst: vi.fn().mockResolvedValue({ vendorId: 1, rate: 100 }) },
    accessoryVendor: { findFirst: vi.fn().mockResolvedValue({ vendorId: 1, rate: 50 }) },
    approvalHistory: { create: vi.fn().mockResolvedValue({ id: 1 }) },
  };
}

describe('PurchaseRequisitionsService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let service: PurchaseRequisitionsService;

  beforeEach(() => {
    prisma = mockPrisma();
    service = new PurchaseRequisitionsService(prisma as any);
  });

  it('generates PR-YYYY-000001 numbering', async () => {
    const pr = await service.create({ programId: 1, requestDate: '2026-12-05' } as any, 'tester');
    expect(pr.prNumber).toMatch(/^PR-2026-000001$/);
  });

  it('addLine enforces exactly-one FK and positive qty', async () => {
    prisma.purchaseRequisition.findUnique.mockResolvedValue({ id: 1, status: 'Draft' });
    await expect(service.addLine(1, { lineType: 'FABRIC', consumption: 1 } as any)).rejects.toThrow('Exactly one');
    await expect(service.addLine(1, { lineType: 'FABRIC', materialId: 1, qtyRequired: 0 } as any)).rejects.toThrow('qtyRequired');
  });

  it('approve blocks the requester from approving their own PR', async () => {
    prisma.purchaseRequisition.findUnique.mockResolvedValue({
      id: 1, status: 'Draft', requestedBy: 'alice', createdBy: 'alice', programId: 1, program: {}, lines: [],
    });
    await expect(service.approve(1, 'alice')).rejects.toThrow('-20002');
  });

  it('convert-to-po requires Approved and creates a Draft PO, marking PR Converted', async () => {
    prisma.purchaseRequisition.findUnique.mockResolvedValue({
      id: 1, status: 'Draft', programId: 1,
      program: { id: 1, customerId: 7, currency: 'PKR' },
      lines: [{ lineType: 'FABRIC', materialId: 1, accessoryId: null, qtyRequired: 50, uom: 'MTR' }],
    });
    await expect(service.convertToPo(1, 'boss')).rejects.toThrow('Approved');
    prisma.purchaseRequisition.findUnique.mockResolvedValue({
      id: 1, status: 'Approved', programId: 1,
      program: { id: 1, customerId: 7, currency: 'PKR' },
      lines: [{ lineType: 'FABRIC', materialId: 1, accessoryId: null, qtyRequired: 50, uom: 'MTR' }],
    });
    const po = await service.convertToPo(1, 'boss');
    expect(po.status).toBe('Draft');
    expect(po.poNumber).toMatch(/^PO-2026-/);
    expect(prisma.poLine.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ poQty: 50, vendorId: 1 }) }),
    );
    expect(prisma.purchaseRequisition.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'Converted' }) }),
    );
  });
});
