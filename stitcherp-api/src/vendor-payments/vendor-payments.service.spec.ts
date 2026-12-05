import { describe, expect, it, vi, beforeEach } from 'vitest';
import { VendorPaymentsService } from './vendor-payments.service.js';

function mockPrisma() {
  return {
    supplierInvoice: { findUnique: vi.fn().mockResolvedValue({ id: 1, totalAmount: 1000 }) },
    vendor: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    vendorPayment: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      findUnique: vi.fn().mockResolvedValue(null),
      aggregate: vi.fn().mockResolvedValue({ _sum: { amount: 600 } }),
      create: vi.fn().mockImplementation(({ data }: any) => Promise.resolve({ id: 1, ...data })),
      delete: vi.fn().mockResolvedValue({ id: 1 }),
    },
    approvalHistory: { create: vi.fn().mockResolvedValue({ id: 1 }) },
  };
}

describe('VendorPaymentsService', () => {
  let prisma: ReturnType<typeof mockPrisma>;
  let service: VendorPaymentsService;

  beforeEach(() => {
    prisma = mockPrisma();
    service = new VendorPaymentsService(prisma as any);
  });

  it('rejects a payment that exceeds invoice total minus already paid', async () => {
    await expect(service.create({
      supInvId: 1, vendorId: 1, paymentDate: '2026-12-05', amount: 401, paymentMethod: 'Bank',
    } as any)).rejects.toThrow('PAYMENT_EXCEEDS_INVOICE');
  });

  it('accepts a payment within the remaining balance and numbers it PAY-YYYY-nnnnnn', async () => {
    const p = await service.create({
      supInvId: 1, vendorId: 1, paymentDate: '2026-12-05', amount: 400, paymentMethod: 'Bank',
    } as any, 'tester');
    expect(p.paymentNo).toMatch(/^PAY-2026-000001$/);
  });

  it('approve writes an ApprovalHistory row (entityType VendorPayment)', async () => {
    prisma.vendorPayment.findUnique.mockResolvedValue({
      id: 1, supInvId: 1, amount: 400,
      supplierInvoice: { totalAmount: 1000 },
    });
    const res = await service.approve(1, 'boss');
    expect(res.id).toBe(1);
    expect(prisma.approvalHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ entityType: 'VendorPayment', action: 'Approved', actor: 'boss' }),
      }),
    );
  });
});
