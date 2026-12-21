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
import {
  assertApproverNotSubmitter,
  assertStatus,
  recordApproval,
} from '../common/utils/approval.js';
import type { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto.js';
import type { CreatePoLineDto } from './dto/create-po-line.dto.js';
import type { LoadFromBomDto } from './dto/load-from-bom.dto.js';
import type { CreateSplitDto } from './dto/create-split.dto.js';

function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; message?: string };
  return (
    err?.code === 'P2002' ||
    (typeof err?.message === 'string' &&
      err.message.toLowerCase().includes('unique constraint'))
  );
}

/** Round a quantity UP to a multiple of MOQ (no-op when no MOQ). */
export function roundUpToMoq(qty: number, moq?: number | null): number {
  if (!moq || moq <= 0) return qty;
  return Math.ceil(qty / moq) * moq;
}

@Injectable()
export class PurchaseOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private async nextPoNumber(): Promise<string> {
    const count = await this.prisma.purchaseOrder.count();
    return nextDocNumber('PO', count);
  }

  /** Group line totals by currency — never sum across currencies. */
  totalsByCurrency(
    po: { currency: string },
    lines: Array<{
      poQty: unknown;
      rate: unknown;
      currency?: string | null;
    }>,
  ): Array<{ currency: string; total: number }> {
    const map = new Map<string, number>();
    for (const l of lines) {
      const currency = l.currency ?? po.currency;
      const lineTotal = Number(l.poQty ?? 0) * Number(l.rate ?? 0);
      map.set(currency, (map.get(currency) ?? 0) + lineTotal);
    }
    return [...map.entries()].map(([currency, total]) => ({
      currency,
      total: Math.round(total * 100) / 100,
    }));
  }

  async list(
    q: PageQuery & { programId?: string; customerId?: string; status?: string },
  ) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.programId) where.programId = Number(q.programId);
    if (q.customerId) where.customerId = Number(q.customerId);
    if (q.status) where.status = q.status;
    if (q.q) {
      where.OR = [{ poNumber: { contains: q.q, mode: 'insensitive' } }];
    }
    const [data, total] = await Promise.all([
      this.prisma.purchaseOrder.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
        include: { program: true, customer: true, lines: true },
      }),
      this.prisma.purchaseOrder.count({ where }),
    ]);
    return pageResponse(data, total, page, limit);
  }

  async findOne(id: number) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        program: true,
        customer: true,
        lines: {
          include: { material: true, accessory: true, vendor: true, splits: true },
        },
      },
    });
    if (!po) throw new NotFoundException('Purchase order #' + id + ' not found');
    const totalsByCurrency = this.totalsByCurrency(
      po,
      (po.lines as Array<{ poQty: unknown; rate: unknown; currency?: string | null }>),
    );
    return { ...po, totalsByCurrency };
  }

  async getTotals(id: number) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id },
      include: { lines: true },
    });
    if (!po) throw new NotFoundException('Purchase order #' + id + ' not found');
    return { poId: id, totalsByCurrency: this.totalsByCurrency(po, po.lines as never) };
  }

  async create(dto: CreatePurchaseOrderDto, actor?: string) {
    const program = await this.prisma.program.findUnique({
      where: { id: dto.programId },
    });
    if (!program)
      throw new NotFoundException('Program #' + dto.programId + ' not found');
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });
    if (!customer)
      throw new NotFoundException('Customer #' + dto.customerId + ' not found');
    if (dto.deliveryDate && new Date(dto.deliveryDate) < new Date(dto.poDate)) {
      throw new BadRequestException('deliveryDate must be on or after poDate');
    }
    const data = {
      programId: dto.programId,
      customerId: dto.customerId,
      saleOrderNo: dto.saleOrderNo ?? null,
      poDate: new Date(dto.poDate),
      deliveryDate: dto.deliveryDate ? new Date(dto.deliveryDate) : null,
      currency: dto.currency ?? 'PKR',
      status: 'Draft' as const,
      totalAmount: 0,
      createdBy: actor ?? null,
    };
    try {
      return await this.prisma.purchaseOrder.create({
        data: { ...data, poNumber: await this.nextPoNumber() },
      });
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      // Retry once with a freshly counted sequence number.
      return await this.prisma.purchaseOrder.create({
        data: { ...data, poNumber: await this.nextPoNumber() },
      });
    }
  }

  async update(id: number, dto: Partial<CreatePurchaseOrderDto>, actor?: string) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id } });
    if (!po) throw new NotFoundException('Purchase order #' + id + ' not found');
    assertStatus(String(po.status), ['Draft'], 'Purchase order');
    return this.prisma.purchaseOrder.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.poDate ? { poDate: new Date(dto.poDate) } : {}),
        ...(dto.deliveryDate
          ? { deliveryDate: new Date(dto.deliveryDate) }
          : {}),
        updatedBy: actor ?? null,
      },
    });
  }

  async remove(id: number) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id } });
    if (!po) throw new NotFoundException('Purchase order #' + id + ' not found');
    assertStatus(String(po.status), ['Draft'], 'Purchase order');
    return this.prisma.purchaseOrder.delete({ where: { id } });
  }

  private validateLineFk(dto: {
    materialId?: number | null;
    accessoryId?: number | null;
  }): void {
    const hasMaterial = dto.materialId !== undefined && dto.materialId !== null;
    const hasAccessory =
      dto.accessoryId !== undefined && dto.accessoryId !== null;
    if (hasMaterial === hasAccessory) {
      throw new BadRequestException(
        'Exactly one of materialId / accessoryId must be provided',
      );
    }
  }

  async addLine(poId: number, dto: CreatePoLineDto, actor?: string) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id: poId } });
    if (!po) throw new NotFoundException('Purchase order #' + poId + ' not found');
    assertStatus(String(po.status), ['Draft'], 'Purchase order');
    this.validateLineFk(dto);
    if (Number(dto.poQty) < 0) throw new BadRequestException('poQty must be >= 0');
    if (Number(dto.rate) < 0) throw new BadRequestException('rate must be >= 0');
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: dto.vendorId },
    });
    if (!vendor)
      throw new NotFoundException('Vendor #' + dto.vendorId + ' not found');
    let totalCons: number | undefined;
    if (dto.consumption !== undefined && dto.totalSoQty !== undefined) {
      totalCons = Math.ceil(Number(dto.consumption) * Number(dto.totalSoQty));
    }
    const line = await this.prisma.poLine.create({
      data: {
        poId,
        lineType: dto.lineType,
        materialId: dto.materialId ?? null,
        accessoryId: dto.accessoryId ?? null,
        uom: dto.uom ?? null,
        currency: dto.currency ?? po.currency,
        consumption: dto.consumption ?? null,
        totalSoQty: dto.totalSoQty ?? null,
        freeStock: dto.freeStock ?? 0,
        allocStock: dto.allocStock ?? 0,
        totalCons: totalCons ?? null,
        poQty: dto.poQty,
        rate: dto.rate,
        moq: dto.moq ?? null,
        vendorId: dto.vendorId,
        createdBy: actor ?? null,
      },
    });
    await this.recomputeTotal(poId);
    return line;
  }

  async listLines(poId: number) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id: poId } });
    if (!po) throw new NotFoundException('Purchase order #' + poId + ' not found');
    return this.prisma.poLine.findMany({
      where: { poId },
      include: { material: true, accessory: true, vendor: true, splits: true },
      orderBy: { id: 'asc' },
    });
  }

  private async recomputeTotal(poId: number): Promise<void> {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: { lines: true },
    });
    if (!po) return;
    const totals = this.totalsByCurrency(po, po.lines as never);
    const pkr = totals.find((t) => t.currency === (po.currency ?? 'PKR'));
    await this.prisma.purchaseOrder.update({
      where: { id: poId },
      data: { totalAmount: pkr ? pkr.total : 0 },
    });
  }

  /**
   * Build PO lines from an Approved BOM only.
   * totalCons = CEIL(consumption * (1 + wastePct/100) * totalSoQty)
   * poQty = max(totalCons - freeStock - allocStock, 0) rounded UP to MOQ.
   */
  async loadFromBom(poId: number, dto: LoadFromBomDto, actor?: string) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id: poId } });
    if (!po) throw new NotFoundException('Purchase order #' + poId + ' not found');
    assertStatus(String(po.status), ['Draft'], 'Purchase order');
    const bom = await this.prisma.bom.findUnique({
      where: { id: dto.bomId },
      include: { lines: true },
    });
    if (!bom) throw new NotFoundException('BOM #' + dto.bomId + ' not found');
    if (String(bom.approvalStatus) !== 'Approved') {
      throw new BadRequestException(
        'Load from BOM requires an Approved BOM (current: ' +
          String(bom.approvalStatus) +
          ')',
      );
    }
    let totalSoQty = dto.totalSoQty;
    if (totalSoQty === undefined) {
      const agg = await this.prisma.articleCombo.aggregate({
        _sum: { orderQty: true },
        where: { programId: bom.programId },
      });
      totalSoQty = Number(agg._sum.orderQty ?? 0);
    }
    if (!totalSoQty || totalSoQty <= 0) {
      throw new BadRequestException(
        'totalSoQty is required: no combo quantities found for this program',
      );
    }
    const vendorByLine = new Map(
      (dto.lineVendors ?? []).map((lv) => [lv.bomLineId, lv.vendorId]),
    );
    const created: unknown[] = [];
    for (const line of bom.lines) {
      const vendorId = vendorByLine.get(line.id) ?? dto.vendorId;
      let rate: number | undefined;
      let moq: number | undefined;
      if (!vendorId) {
        // Fall back to the first mapped vendor for the item.
        const mapping =
          line.materialId != null
            ? await this.prisma.materialVendor.findFirst({
                where: { materialId: line.materialId },
              })
            : await this.prisma.accessoryVendor.findFirst({
                where: { accessoryId: line.accessoryId ?? undefined },
              });
        if (!mapping) {
          throw new BadRequestException(
            'Each PO line needs a vendorId: no vendor mapped for BOM line #' +
              line.id,
          );
        }
        rate = mapping.rate != null ? Number(mapping.rate) : undefined;
        moq = mapping.moq != null ? Number(mapping.moq) : undefined;
        created.push(
          await this.addLineFromBom(po, line, totalSoQty, mapping.vendorId, rate, moq, actor),
        );
      } else {
        const mapping =
          line.materialId != null
            ? await this.prisma.materialVendor.findFirst({
                where: { materialId: line.materialId, vendorId },
              })
            : await this.prisma.accessoryVendor.findFirst({
                where: { accessoryId: line.accessoryId ?? undefined, vendorId },
              });
        rate = mapping?.rate != null ? Number(mapping.rate) : undefined;
        moq = mapping?.moq != null ? Number(mapping.moq) : undefined;
        created.push(
          await this.addLineFromBom(po, line, totalSoQty, vendorId, rate, moq, actor),
        );
      }
    }
    await this.recomputeTotal(poId);
    return { poId, bomId: dto.bomId, linesCreated: created.length, lines: created };
  }

  private async addLineFromBom(
    po: { id: number; currency: string },
    line: {
      id: number;
      lineType: string;
      materialId: number | null;
      accessoryId: number | null;
      consumption: unknown;
      wastePct: unknown;
    },
    totalSoQty: number,
    vendorId: number,
    rate: number | undefined,
    moq: number | undefined,
    actor?: string,
  ) {
    const totalCons = Math.ceil(
      Number(line.consumption) * (1 + Number(line.wastePct ?? 0) / 100) * totalSoQty,
    );
    const baseQty = Math.max(totalCons, 0);
    const poQty = roundUpToMoq(baseQty, moq);
    const itemRate = rate ?? 0;
    return this.prisma.poLine.create({
      data: {
        poId: po.id,
        lineType: line.lineType as 'FABRIC' | 'ACCESSORY',
        materialId: line.materialId,
        accessoryId: line.accessoryId,
        currency: po.currency,
        consumption: Number(line.consumption),
        totalSoQty,
        freeStock: 0,
        allocStock: 0,
        totalCons,
        poQty,
        rate: itemRate,
        moq: moq ?? null,
        vendorId,
        createdBy: actor ?? null,
      },
    });
  }

  async addSplit(
    poId: number,
    lineId: number,
    dto: CreateSplitDto,
    actor?: string,
  ) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id: poId } });
    if (!po) throw new NotFoundException('Purchase order #' + poId + ' not found');
    const line = await this.prisma.poLine.findUnique({ where: { id: lineId } });
    if (!line || line.poId !== poId)
      throw new NotFoundException('PO line #' + lineId + ' not found');
    if (Number(dto.splitQty) <= 0)
      throw new BadRequestException('splitQty must be > 0');
    const vendor = await this.prisma.vendor.findUnique({
      where: { id: dto.vendorId },
    });
    if (!vendor)
      throw new NotFoundException('Vendor #' + dto.vendorId + ' not found');
    const agg = await this.prisma.poLineSplit.aggregate({
      _sum: { splitQty: true },
      where: { poLineId: lineId },
    });
    const alreadySplit = Number(agg._sum.splitQty ?? 0);
    if (alreadySplit + Number(dto.splitQty) > Number(line.poQty)) {
      throw new BadRequestException(
        'Sum of splits must not exceed poQty (' +
          Number(line.poQty) +
          '); already split ' +
          alreadySplit,
      );
    }
    return this.prisma.poLineSplit.create({
      data: {
        poLineId: lineId,
        vendorId: dto.vendorId,
        splitQty: dto.splitQty,
        createdBy: actor ?? null,
      },
    });
  }

  async submit(id: number, actor: string, remarks?: string) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id },
      include: { lines: true },
    });
    if (!po) throw new NotFoundException('Purchase order #' + id + ' not found');
    assertStatus(String(po.status), ['Draft'], 'Purchase order');
    if (!po.lines.length) {
      throw new BadRequestException(
        'A purchase order needs at least one line before submit',
      );
    }
    const updated = await this.prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: 'Submitted',
        submittedBy: actor,
        submittedAt: new Date(),
        updatedBy: actor,
      },
    });
    await recordApproval(this.prisma, {
      entityType: 'PO',
      entityId: id,
      action: 'Submitted',
      actor,
      remarks,
    });
    return updated;
  }

  async approve(id: number, actor: string, remarks?: string) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id } });
    if (!po) throw new NotFoundException('Purchase order #' + id + ' not found');
    assertStatus(String(po.status), ['Submitted'], 'Purchase order');
    assertApproverNotSubmitter(po.submittedBy, actor);
    const updated = await this.prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: 'Approved',
        approvedBy: actor,
        approvedAt: new Date(),
        updatedBy: actor,
      },
    });
    await recordApproval(this.prisma, {
      entityType: 'PO',
      entityId: id,
      action: 'Approved',
      actor,
      remarks,
    });
    return updated;
  }

  async reject(id: number, actor: string, remarks?: string) {
    if (!remarks?.trim()) throw new BadRequestException('Rejection reason is required');
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id } });
    if (!po) throw new NotFoundException('Purchase order #' + id + ' not found');
    assertStatus(String(po.status), ['Submitted'], 'Purchase order');
    assertApproverNotSubmitter(po.submittedBy, actor);
    const updated = await this.prisma.purchaseOrder.update({
      where: { id },
      data: { status: 'Rejected', updatedBy: actor },
    });
    await recordApproval(this.prisma, {
      entityType: 'PO',
      entityId: id,
      action: 'Rejected',
      actor,
      remarks,
    });
    return updated;
  }
}
