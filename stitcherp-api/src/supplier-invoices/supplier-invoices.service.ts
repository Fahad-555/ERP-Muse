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
import { assertStatus } from '../common/utils/approval.js';
import type { CreateSupplierInvoiceDto } from './dto/create-supplier-invoice.dto.js';

export interface MatchDifference {
  field: string;
  expected: number;
  actual: number;
  difference: number;
}

@Injectable()
export class SupplierInvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: PageQuery & { poId?: string; vendorId?: string; status?: string }) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.poId) where.poId = Number(q.poId);
    if (q.vendorId) where.vendorId = Number(q.vendorId);
    if (q.status) where.status = q.status;
    if (q.q) where.OR = [{ invoiceNo: { contains: q.q, mode: 'insensitive' } }];
    const [data, total] = await Promise.all([
      this.prisma.supplierInvoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
        include: { purchaseOrder: true, vendor: true, grn: true },
      }),
      this.prisma.supplierInvoice.count({ where }),
    ]);
    return pageResponse(data, total, page, limit);
  }

  async findOne(id: number) {
    const row = await this.prisma.supplierInvoice.findUnique({
      where: { id },
      include: {
        purchaseOrder: { include: { lines: true } },
        vendor: true,
        grn: { include: { lines: true } },
        payments: true,
      },
    });
    if (!row) throw new NotFoundException('Supplier invoice #' + id + ' not found');
    return row;
  }

  async create(dto: CreateSupplierInvoiceDto, actor?: string) {
    const po = await this.prisma.purchaseOrder.findUnique({ where: { id: dto.poId } });
    if (!po) throw new NotFoundException('Purchase order #' + dto.poId + ' not found');
    const vendor = await this.prisma.vendor.findUnique({ where: { id: dto.vendorId } });
    if (!vendor) throw new NotFoundException('Vendor #' + dto.vendorId + ' not found');
    if (dto.grnId) {
      const grn = await this.prisma.grn.findUnique({ where: { id: dto.grnId } });
      if (!grn) throw new NotFoundException('GRN #' + dto.grnId + ' not found');
    }
    if (Number(dto.totalAmount) <= 0)
      throw new BadRequestException('totalAmount must be > 0');
    const dup = await this.prisma.supplierInvoice.findFirst({
      where: { vendorId: dto.vendorId, invoiceNo: dto.invoiceNo },
    });
    if (dup)
      throw new BadRequestException(
        'Invoice ' + dto.invoiceNo + ' already exists for this vendor',
      );
    return this.prisma.supplierInvoice.create({
      data: {
        invoiceNo: dto.invoiceNo,
        poId: dto.poId,
        grnId: dto.grnId ?? null,
        vendorId: dto.vendorId,
        invoiceDate: new Date(dto.invoiceDate),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        totalAmount: dto.totalAmount,
        status: 'Pending',
        createdBy: actor ?? null,
      },
    });
  }

  async update(id: number, dto: Partial<CreateSupplierInvoiceDto>, actor?: string) {
    const inv = await this.prisma.supplierInvoice.findUnique({ where: { id } });
    if (!inv) throw new NotFoundException('Supplier invoice #' + id + ' not found');
    assertStatus(String(inv.status), ['Pending'], 'Supplier invoice');
    return this.prisma.supplierInvoice.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.invoiceDate ? { invoiceDate: new Date(dto.invoiceDate) } : {}),
        ...(dto.dueDate ? { dueDate: new Date(dto.dueDate) } : {}),
        updatedBy: actor ?? null,
      },
    });
  }

  async remove(id: number) {
    const inv = await this.prisma.supplierInvoice.findUnique({ where: { id } });
    if (!inv) throw new NotFoundException('Supplier invoice #' + id + ' not found');
    assertStatus(String(inv.status), ['Pending'], 'Supplier invoice');
    return this.prisma.supplierInvoice.delete({ where: { id } });
  }

  /**
   * 3-way match: PO total vs GRN accepted quantities vs invoice total.
   * Returns a match report; NEVER auto-approves on mismatch.
   */
  async match(id: number) {
    const inv = await this.findOne(id);
    const differences: MatchDifference[] = [];
    const po = inv.purchaseOrder as {
      lines: Array<{ poQty: unknown; rate: unknown }>;
    };
    const poTotal = po.lines.reduce(
      (sum, l) => sum + Number(l.poQty ?? 0) * Number(l.rate ?? 0),
      0,
    );
    const poQtyTotal = po.lines.reduce((sum, l) => sum + Number(l.poQty ?? 0), 0);
    const invoiceTotal = Number(inv.totalAmount);
    if (Math.abs(poTotal - invoiceTotal) > 0.01) {
      differences.push({
        field: 'totalAmount',
        expected: Math.round(poTotal * 100) / 100,
        actual: invoiceTotal,
        difference: Math.round((invoiceTotal - poTotal) * 100) / 100,
      });
    }
    let grnAcceptedQty: number | null = null;
    if (inv.grn) {
      const grn = inv.grn as { lines: Array<{ qtyAccepted: unknown }> };
      grnAcceptedQty = grn.lines.reduce(
        (sum, l) => sum + Number(l.qtyAccepted ?? 0),
        0,
      );
      if (Math.abs(grnAcceptedQty - poQtyTotal) > 0.01) {
        differences.push({
          field: 'grnAcceptedQty',
          expected: poQtyTotal,
          actual: grnAcceptedQty,
          difference: Math.round((grnAcceptedQty - poQtyTotal) * 100) / 100,
        });
      }
    }
    const matched = differences.length === 0;
    if (matched && String(inv.status) === 'Pending') {
      await this.prisma.supplierInvoice.update({
        where: { id },
        data: { status: 'Matched' },
      });
    }
    return {
      supplierInvoiceId: id,
      matched,
      poTotal: Math.round(poTotal * 100) / 100,
      invoiceTotal,
      poQtyTotal,
      grnAcceptedQty,
      differences,
    };
  }

  async approve(id: number, actor?: string) {
    const inv = await this.prisma.supplierInvoice.findUnique({ where: { id } });
    if (!inv) throw new NotFoundException('Supplier invoice #' + id + ' not found');
    assertStatus(
      String(inv.status),
      ['Pending', 'Matched'],
      'Supplier invoice',
    );
    return this.prisma.supplierInvoice.update({
      where: { id },
      data: { status: 'Approved', updatedBy: actor ?? null },
    });
  }
}
