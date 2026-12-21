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
import type { CreatePrDto } from './dto/create-pr.dto.js';
import type { CreatePrLineDto } from './dto/create-pr-line.dto.js';

@Injectable()
export class PurchaseRequisitionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: PageQuery & { programId?: string; status?: string }) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.programId) where.programId = Number(q.programId);
    if (q.status) where.status = q.status;
    if (q.q) where.OR = [{ prNumber: { contains: q.q, mode: 'insensitive' } }];
    const [data, total] = await Promise.all([
      this.prisma.purchaseRequisition.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
        include: { program: true, lines: true },
      }),
      this.prisma.purchaseRequisition.count({ where }),
    ]);
    return pageResponse(data, total, page, limit);
  }

  async findOne(id: number) {
    const row = await this.prisma.purchaseRequisition.findUnique({
      where: { id },
      include: {
        program: true,
        lines: { include: { material: true, accessory: true } },
      },
    });
    if (!row) throw new NotFoundException('Purchase requisition #' + id + ' not found');
    return row;
  }

  async create(dto: CreatePrDto, actor?: string) {
    const program = await this.prisma.program.findUnique({
      where: { id: dto.programId },
    });
    if (!program)
      throw new NotFoundException('Program #' + dto.programId + ' not found');
    const count = await this.prisma.purchaseRequisition.count();
    return this.prisma.purchaseRequisition.create({
      data: {
        prNumber: nextDocNumber('PR', count),
        programId: dto.programId,
        requestedBy: dto.requestedBy ?? actor ?? null,
        requestDate: new Date(dto.requestDate),
        status: 'Draft',
        createdBy: actor ?? null,
      },
    });
  }

  async remove(id: number) {
    const pr = await this.findOne(id);
    assertStatus(String(pr.status), ['Draft'], 'Purchase requisition');
    return this.prisma.purchaseRequisition.delete({ where: { id } });
  }

  async addLine(prId: number, dto: CreatePrLineDto, actor?: string) {
    const pr = await this.prisma.purchaseRequisition.findUnique({ where: { id: prId } });
    if (!pr) throw new NotFoundException('Purchase requisition #' + prId + ' not found');
    assertStatus(String(pr.status), ['Draft'], 'Purchase requisition');
    const hasMaterial = dto.materialId !== undefined && dto.materialId !== null;
    const hasAccessory = dto.accessoryId !== undefined && dto.accessoryId !== null;
    if (hasMaterial === hasAccessory) {
      throw new BadRequestException(
        'Exactly one of materialId / accessoryId must be provided',
      );
    }
    if (Number(dto.qtyRequired) <= 0)
      throw new BadRequestException('qtyRequired must be > 0');
    return this.prisma.prLine.create({
      data: {
        prId,
        lineType: dto.lineType,
        materialId: dto.materialId ?? null,
        accessoryId: dto.accessoryId ?? null,
        qtyRequired: dto.qtyRequired,
        uom: dto.uom ?? null,
        createdBy: actor ?? null,
      },
    });
  }

  /**
   * NOTE: PrStatus has no Submitted state in the schema (Draft / Approved /
   * Rejected / Converted). submit() therefore only records the submission in
   * the approval history; approval itself moves Draft -> Approved.
   */
  async submit(id: number, actor: string, remarks?: string) {
    const pr = await this.findOne(id);
    assertStatus(String(pr.status), ['Draft'], 'Purchase requisition');
    await recordApproval(this.prisma, {
      entityType: 'PR',
      entityId: id,
      action: 'Submitted',
      actor,
      remarks,
    });
    return pr;
  }

  async approve(id: number, actor: string, remarks?: string) {
    const pr = await this.findOne(id);
    assertStatus(String(pr.status), ['Draft'], 'Purchase requisition');
    assertApproverNotSubmitter(pr.requestedBy ?? pr.createdBy, actor);
    const updated = await this.prisma.purchaseRequisition.update({
      where: { id },
      data: { status: 'Approved', updatedBy: actor },
    });
    await recordApproval(this.prisma, {
      entityType: 'PR',
      entityId: id,
      action: 'Approved',
      actor,
      remarks,
    });
    return updated;
  }

  async reject(id: number, actor: string, remarks?: string) {
    if (!remarks?.trim()) throw new BadRequestException('Rejection reason is required');
    const pr = await this.findOne(id);
    assertStatus(String(pr.status), ['Draft'], 'Purchase requisition');
    assertApproverNotSubmitter(pr.requestedBy ?? pr.createdBy, actor);
    const updated = await this.prisma.purchaseRequisition.update({
      where: { id },
      data: { status: 'Rejected', updatedBy: actor },
    });
    await recordApproval(this.prisma, {
      entityType: 'PR',
      entityId: id,
      action: 'Rejected',
      actor,
      remarks,
    });
    return updated;
  }

  /** Create a Draft PO from the approved PR lines. */
  async convertToPo(id: number, actor?: string) {
    const pr = await this.findOne(id);
    assertStatus(String(pr.status), ['Approved'], 'Purchase requisition');
    const program = pr.program as { id: number; customerId: number; currency: string };
    if (!pr.lines.length) {
      throw new BadRequestException('PR has no lines to convert');
    }
    const count = await this.prisma.purchaseOrder.count();
    const po = await this.prisma.purchaseOrder.create({
      data: {
        poNumber: nextDocNumber('PO', count),
        programId: pr.programId,
        customerId: program.customerId,
        poDate: new Date(),
        currency: program.currency ?? 'PKR',
        status: 'Draft',
        totalAmount: 0,
        createdBy: actor ?? null,
      },
    });
    for (const line of pr.lines as Array<{
      lineType: string;
      materialId: number | null;
      accessoryId: number | null;
      qtyRequired: unknown;
      uom: string | null;
    }>) {
      let vendorId: number | undefined;
      let rate = 0;
      if (line.materialId != null) {
        const mapping = await this.prisma.materialVendor.findFirst({
          where: { materialId: line.materialId },
        });
        vendorId = mapping?.vendorId;
        rate = mapping?.rate != null ? Number(mapping.rate) : 0;
      } else {
        const mapping = await this.prisma.accessoryVendor.findFirst({
          where: { accessoryId: line.accessoryId ?? undefined },
        });
        vendorId = mapping?.vendorId;
        rate = mapping?.rate != null ? Number(mapping.rate) : 0;
      }
      if (!vendorId) {
        throw new BadRequestException(
          'No vendor mapped for a PR line — map a vendor before converting to PO',
        );
      }
      await this.prisma.poLine.create({
        data: {
          poId: po.id,
          lineType: line.lineType as 'FABRIC' | 'ACCESSORY',
          materialId: line.materialId,
          accessoryId: line.accessoryId,
          uom: line.uom,
          currency: program.currency ?? 'PKR',
          poQty: Number(line.qtyRequired),
          rate,
          vendorId,
          createdBy: actor ?? null,
        },
      });
    }
    await this.prisma.purchaseRequisition.update({
      where: { id },
      data: { status: 'Converted', updatedBy: actor ?? null },
    });
    return po;
  }
}
