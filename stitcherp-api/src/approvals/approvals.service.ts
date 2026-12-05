import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  pageResponse,
  parsePagination,
  type PageQuery,
} from '../common/utils/pagination.js';

export interface PendingItem {
  entityType: 'BOM' | 'PO' | 'PR';
  entityId: number;
  label: string;
  status: string;
  submittedBy?: string | null;
  submittedAt?: Date | null;
  createdAt: Date;
}

@Injectable()
export class ApprovalsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * All items awaiting approval: Submitted BOMs + Submitted POs + PRs.
   * (PrStatus has no Submitted state, so Draft PRs are listed as pending.)
   */
  async pending(): Promise<PendingItem[]> {
    const [boms, pos, prs] = await Promise.all([
      this.prisma.bom.findMany({
        where: { approvalStatus: 'Submitted' },
        orderBy: { submittedAt: 'asc' },
        include: { program: true },
      }),
      this.prisma.purchaseOrder.findMany({
        where: { status: 'Submitted' },
        orderBy: { submittedAt: 'asc' },
        include: { program: true },
      }),
      this.prisma.purchaseRequisition.findMany({
        where: { status: 'Draft' },
        orderBy: { createdAt: 'asc' },
        include: { program: true },
      }),
    ]);
    const items: PendingItem[] = [
      ...boms.map((b: any) => ({
        entityType: 'BOM' as const,
        entityId: b.id,
        label: `BOM v${b.versionNo} — ${b.program?.programName ?? 'program #' + b.programId}`,
        status: String(b.approvalStatus),
        submittedBy: b.submittedBy,
        submittedAt: b.submittedAt,
        createdAt: b.createdAt,
      })),
      ...pos.map((p: any) => ({
        entityType: 'PO' as const,
        entityId: p.id,
        label: `PO ${p.poNumber}`,
        status: String(p.status),
        submittedBy: p.submittedBy,
        submittedAt: p.submittedAt,
        createdAt: p.createdAt,
      })),
      ...prs.map((r: any) => ({
        entityType: 'PR' as const,
        entityId: r.id,
        label: `PR ${r.prNumber}`,
        status: String(r.status),
        submittedBy: r.requestedBy,
        submittedAt: null,
        createdAt: r.createdAt,
      })),
    ];
    return items.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async history(q: PageQuery & { entityType?: string; entityId?: string }) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.entityType) where.entityType = q.entityType;
    if (q.entityId) where.entityId = Number(q.entityId);
    const [data, total] = await Promise.all([
      this.prisma.approvalHistory.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
      }),
      this.prisma.approvalHistory.count({ where }),
    ]);
    return pageResponse(data, total, page, limit);
  }
}
