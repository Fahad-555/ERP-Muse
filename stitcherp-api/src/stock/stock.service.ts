import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  pageResponse,
  parsePagination,
  type PageQuery,
} from '../common/utils/pagination.js';

@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService) {}

  async listLedger(q: PageQuery & { materialId?: string; accessoryId?: string }) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.materialId) where.materialId = Number(q.materialId);
    if (q.accessoryId) where.accessoryId = Number(q.accessoryId);
    const [data, total] = await Promise.all([
      this.prisma.stockLedger.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
        include: { material: true, accessory: true },
      }),
      this.prisma.stockLedger.count({ where }),
    ]);
    return pageResponse(data, total, page, limit);
  }

  async balance(q: { materialId?: string; accessoryId?: string }) {
    const where: Record<string, unknown> = {};
    if (q.materialId) where.materialId = Number(q.materialId);
    if (q.accessoryId) where.accessoryId = Number(q.accessoryId);
    const agg = await this.prisma.stockLedger.aggregate({
      _sum: { qtyIn: true, qtyOut: true },
      where,
    });
    const qtyIn = Number(agg._sum.qtyIn ?? 0);
    const qtyOut = Number(agg._sum.qtyOut ?? 0);
    return {
      materialId: q.materialId ? Number(q.materialId) : null,
      accessoryId: q.accessoryId ? Number(q.accessoryId) : null,
      qtyIn,
      qtyOut,
      balance: qtyIn - qtyOut,
    };
  }
}
