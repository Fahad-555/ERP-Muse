import { describe, expect, it, vi, beforeEach } from 'vitest';
import { SupplierInvoicesService } from './supplier-invoices.service.js';

function mockPrisma() {
  return {
    purchaseOrder: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    vendor: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    grn: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    supplierInvoice: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      findUnique: vi.fn().mockResolvedValue(null),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, status: 'Pending', ...data })),
      update: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
      delete: vi.fn().mockResolvedValue({ id: 1 }),
    },
  };
}

describe('SupplierInvoicesService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let service: SupplierInvoicesService;

  beforeEach(() => {
    prisma = mockPrisma();
    service = new SupplierInvoicesService(prisma as any);
  });

  it('rejects a duplicate invoice number for the same vendor', async () => {
    prisma.supplierInvoice.findFirst.mockResolvedValueOnce({ id: 9 });
    await expect(service.create({
      invoiceNo: 'INV-1', poId: 1, vendorId: 1, invoiceDate: '2026-12-05', totalAmount: 100,
    } as any)).rejects.toThrow('already exists for this vendor');
  });

  it('3-way match reports differences and does not approve on mismatch', async () => {
    prisma.supplierInvoice.findUnique.mockResolvedValue({
      id: 1, totalAmount: 1200, status: 'Pending',
      purchaseOrder: { lines: [{ poQty: 10, rate: 100 }] },
      grn: { lines: [{ qtyAccepted: 8 }] },
      payments: [],
    });
    const report = await service.match(1);
    expect(report.matched).toBe(false);
    expect(report.differences.map((d: any) => d.field)).toEqual(
      expect.arrayContaining(['totalAmount', 'grnAcceptedQty']),
    );
    expect(prisma.supplierInvoice.update).not.toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'Approved' }) }),
    );
  });

  it('3-way match marks Matched when everything agrees', async () => {
    prisma.supplierInvoice.findUnique.mockResolvedValue({
      id: 1, totalAmount: 1000, status: 'Pending',
      purchaseOrder: { lines: [{ poQty: 10, rate: 100 }] },
      grn: { lines: [{ qtyAccepted: 10 }] },
      payments: [],
    });
    const report = await service.match(1);
    expect(report.matched).toBe(true);
    expect(report.differences).toEqual([]);
    expect(prisma.supplierInvoice.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'Matched' } }),
    );
  });
});
