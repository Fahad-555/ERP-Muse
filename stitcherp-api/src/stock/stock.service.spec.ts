import { describe, expect, it, vi, beforeEach } from 'vitest';
import { StockService } from './stock.service.js';

describe('StockService', () => {
  it('balance sums qtyIn - qtyOut', async () => {
    const prisma: any = {
      stockLedger: {
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(0),
        aggregate: vi.fn().mockResolvedValue({ _sum: { qtyIn: 120, qtyOut: 45 } }),
      },
    };
    const service = new StockService(prisma);
    const res = await service.balance({ materialId: '3' });
    expect(res.balance).toBe(75);
    expect(res.qtyIn).toBe(120);
    expect(res.materialId).toBe(3);
  });
});
