import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  pageResponse,
  parsePagination,
  type PageQuery,
} from '../common/utils/pagination.js';
import { nextDocNumber } from '../common/utils/document-number.js';
import type { CreateGrnDto } from './dto/create-grn.dto.js';

@Injectable()
export class GrnsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: PageQuery & { poId?: string; status?: string }) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.poId) where.poId = Number(q.poId);
    if (q.status) where.status = q.status;
    if (q.q) where.OR = [{ grnNumber: { contains: q.q, mode: 'insensitive' } }];
    const [data, total] = await Promise.all([
      this.prisma.grn.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
        include: { purchaseOrder: true, vendor: true, lines: true },
      }),
      this.prisma.grn.count({ where }),
    ]);
    return pageResponse(data, total, page, limit);
  }

  async findOne(id: number) {
    const row = await this.prisma.grn.findUnique({
      where: { id },
      include: {
        purchaseOrder: true,
        vendor: true,
        lines: { include: { poLine: { include: { material: true, accessory: true } } } },
      },
    });
    if (!row) throw new NotFoundException('GRN #' + id + ' not found');
    return row;
  }

  async create(dto: CreateGrnDto, actor?: string) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id: dto.poId } });
    if (!po) throw new NotFoundException('Purchase order #' + dto.poId + ' not found');
    if (String(po.status) !== 'Approved') {
      throw new BadRequestException(
        'GRN requires an Approved PO (current: ' + String(po.status) + ')',
      );
    }
    const vendor = await this.prisma.vendor.findUnique({ where: { id: dto.vendorId } });
    if (!vendor) throw new NotFoundException('Vendor #' + dto.vendorId + ' not found');
    if (!dto.lines?.length) throw new BadRequestException('GRN needs at least one line');
    for (const line of dto.lines) {
      const poLine = await this.prisma.poLine.findUnique({ where: { id: line.poLineId } });
      if (!poLine || poLine.poId !== dto.poId) {
        throw new NotFoundException('PO line #' + line.poLineId + ' not found on this PO');
      }
      if (Number(line.qtyReceived) > Number(poLine.poQty)) {
        throw new BadRequestException(
          'qtyReceived (' + line.qtyReceived + ') exceeds qtyOrdered (' + Number(poLine.poQty) + ')',
        );
      }
      const rejected = line.qtyRejected ?? 0;
      if (Number(line.qtyAccepted) + Number(rejected) > Number(line.qtyReceived)) {
        throw new BadRequestException(
          'qtyAccepted + qtyRejected must not exceed qtyReceived',
        );
      }
    }
    const count = await this.prisma.grn.count();
    const grn = await this.prisma.grn.create({
      data: {
        grnNumber: nextDocNumber('GRN', count),
        poId: dto.poId,
        vendorId: dto.vendorId,
        receiptDate: new Date(dto.receiptDate),
        status: 'Received',
        createdBy: actor ?? null,
      },
    });
    for (const line of dto.lines) {
      const poLine = await this.prisma.poLine.findUnique({ where: { id: line.poLineId } });
      await this.prisma.grnLine.create({
        data: {
          grnId: grn.id,
          poLineId: line.poLineId,
          qtyOrdered: Number(poLine!.poQty),
          qtyReceived: line.qtyReceived,
          qtyAccepted: line.qtyAccepted,
          qtyRejected: line.qtyRejected ?? 0,
          remarks: line.remarks ?? null,
          createdBy: actor ?? null,
        },
      });
    }
    return this.findOne(grn.id);
  }

  /**
   * Post accepted quantities to the stock ledger. IDEMPOTENT: if ledger rows
   * with referenceType='GRN' and referenceId=grnId already exist, nothing is
   * posted again.
   */
  async inspect(id: number, actor?: string) {
    const grn = await this.findOne(id);
    const already = await this.prisma.stockLedger.findMany({
      where: { referenceType: 'GRN', referenceId: id },
    });
    if (already.length > 0) {
      return { grnId: id, posted: false, alreadyPosted: true, linesPosted: 0 };
    }
    let linesPosted = 0;
    for (const line of grn.lines as Array<{
      qtyAccepted: unknown;
      poLine: { materialId: number | null; accessoryId: number | null };
    }>) {
      const accepted = Number(line.qtyAccepted ?? 0);
      if (accepted <= 0) continue;
      const where: Record<string, unknown> = {};
      if (line.poLine.materialId != null) where.materialId = line.poLine.materialId;
      if (line.poLine.accessoryId != null) where.accessoryId = line.poLine.accessoryId;
      const agg = await this.prisma.stockLedger.aggregate({
        _sum: { qtyIn: true, qtyOut: true },
        where,
      });
      const balance =
        Number(agg._sum.qtyIn ?? 0) - Number(agg._sum.qtyOut ?? 0);
      await this.prisma.stockLedger.create({
        data: {
          materialId: line.poLine.materialId,
          accessoryId: line.poLine.accessoryId,
          movementType: 'GRN',
          qtyIn: accepted,
          qtyOut: 0,
          balanceAfter: balance + accepted,
          referenceType: 'GRN',
          referenceId: id,
          createdBy: actor ?? null,
        },
      });
      linesPosted++;
    }
    await this.prisma.grn.update({
      where: { id },
      data: { status: 'Inspected', updatedBy: actor ?? null },
    });
    return { grnId: id, posted: true, alreadyPosted: false, linesPosted };
  }
}
