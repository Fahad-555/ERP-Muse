import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary() {
    const [
      activePrograms,
      pendingBomApprovals,
      pendingPoApprovals,
      poLines,
      recentPrograms,
      accessoryGroups,
    ] = await Promise.all([
      this.prisma.program.count({ where: { status: 'Active' } }),
      this.prisma.bom.count({ where: { approvalStatus: 'Submitted' } }),
      this.prisma.purchaseOrder.count({ where: { status: 'Submitted' } }),
      this.prisma.poLine.findMany({
        where: { po: { status: { not: 'Rejected' } } },
        include: { po: { select: { currency: true } } },
      }),
      this.prisma.program.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { customer: true },
      }),
      this.prisma.accessory.groupBy({
        by: ['accType'],
        _count: { _all: true },
      }),
    ]);
    // Totals grouped by currency; totalPoValue is the PKR group only.
    const totalsByCurrency = new Map<string, number>();
    for (const line of poLines as Array<{
      poQty: unknown;
      rate: unknown;
      currency?: string | null;
      po: { currency: string };
    }>) {
      const currency = line.currency ?? line.po.currency;
      const total = Number(line.poQty ?? 0) * Number(line.rate ?? 0);
      totalsByCurrency.set(currency, (totalsByCurrency.get(currency) ?? 0) + total);
    }
    const totals = [...totalsByCurrency.entries()].map(([currency, total]) => ({
      currency,
      total: Math.round(total * 100) / 100,
    }));
    return {
      activePrograms,
      pendingBomApprovals,
      pendingPoApprovals,
      totalPoValue: totals.find((t) => t.currency === 'PKR')?.total ?? 0,
      totalsByCurrency: totals,
      recentPrograms,
      accessoryBreakdown: accessoryGroups.map((g) => ({
        accType: g.accType,
        count: g._count._all,
      })),
    };
  }
}
