import { describe, expect, it, vi } from 'vitest';
import { ApprovalsService } from './approvals.service.js';

describe('ApprovalsService', () => {
  it('pending merges Submitted BOMs + POs + Draft PRs into one list', async () => {
    const prisma: any = {
      bom: { findMany: vi.fn().mockResolvedValue([
        { id: 1, versionNo: 1, programId: 1, approvalStatus: 'Submitted', submittedBy: 'alice', submittedAt: new Date('2026-12-01'), createdAt: new Date('2026-12-01'), program: { programName: 'P1' } },
      ]) },
      purchaseOrder: { findMany: vi.fn().mockResolvedValue([
        { id: 2, poNumber: 'PO-2026-000001', status: 'Submitted', submittedBy: 'bob', submittedAt: new Date('2026-12-02'), createdAt: new Date('2026-12-02'), program: {} },
      ]) },
      purchaseRequisition: { findMany: vi.fn().mockResolvedValue([
        { id: 3, prNumber: 'PR-2026-000001', status: 'Draft', requestedBy: 'carol', createdAt: new Date('2026-12-03'), program: {} },
      ]) },
      approvalHistory: {
        findMany: vi.fn().mockResolvedValue([]),
        count: vi.fn().mockResolvedValue(0),
      },
    };
    const service = new ApprovalsService(prisma);
    const items = await service.pending();
    expect(items.map((i) => i.entityType)).toEqual(['BOM', 'PO', 'PR']);
    const hist = await service.history({ entityType: 'BOM', entityId: '1' });
    expect(hist.meta.total).toBe(0);
    expect(prisma.approvalHistory.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { entityType: 'BOM', entityId: 1 } }),
    );
  });
});
