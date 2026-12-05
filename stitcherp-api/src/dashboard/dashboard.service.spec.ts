import { describe, expect, it, vi } from 'vitest';
import { DashboardService } from './dashboard.service.js';

describe('DashboardService', () => {
  it('summary counts, PKR-only totalPoValue, currency-grouped totals, accessory breakdown', async () => {
    const prisma: any = {
      program: {
        count: vi.fn().mockResolvedValue(7),
        findMany: vi.fn().mockResolvedValue([{ id: 1, programName: 'P1' }]),
      },
      bom: { count: vi.fn().mockResolvedValue(2) },
      purchaseOrder: { count: vi.fn().mockResolvedValue(3) },
      poLine: {
        findMany: vi.fn().mockResolvedValue([
          { poQty: 10, rate: 100, currency: 'PKR', po: { currency: 'PKR' } },
          { poQty: 2, rate: 5, currency: 'USD', po: { currency: 'USD' } },
          { poQty: 5, rate: 10, currency: null, po: { currency: 'PKR' } },
        ]),
      },
      accessory: {
        groupBy: vi.fn().mockResolvedValue([
          { accType: 'ZIP', _count: { _all: 4 } },
          { accType: 'BTN', _count: { _all: 2 } },
        ]),
      },
    };
    const service = new DashboardService(prisma);
    const s = await service.summary();
    expect(s.activePrograms).toBe(7);
    expect(s.pendingBomApprovals).toBe(2);
    expect(s.pendingPoApprovals).toBe(3);
    expect(s.totalPoValue).toBe(1050); // PKR lines only
    expect(s.totalsByCurrency).toEqual(
      expect.arrayContaining([{ currency: 'USD', total: 10 }]),
    );
    expect(s.accessoryBreakdown).toEqual([
      { accType: 'ZIP', count: 4 },
      { accType: 'BTN', count: 2 },
    ]);
    expect(s.recentPrograms).toHaveLength(1);
  });
});
