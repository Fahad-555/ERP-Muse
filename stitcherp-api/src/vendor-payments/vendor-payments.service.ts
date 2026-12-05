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
import { recordApproval } from '../common/utils/approval.js';
import type { CreateVendorPaymentDto } from './dto/create-vendor-payment.dto.js';

@Injectable()
export class VendorPaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: PageQuery & { supInvId?: string; vendorId?: string }) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.supInvId) where.supInvId = Number(q.supInvId);
    if (q.vendorId) where.vendorId = Number(q.vendorId);
    if (q.q) where.OR = [{ paymentNo: { contains: q.q, mode: 'insensitive' } }];
    const [data, total] = await Promise.all([
      this.prisma.vendorPayment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
        include: { supplierInvoice: true, vendor: true },
      }),
      this.prisma.vendorPayment.count({ where }),
    ]);
    return pageResponse(data, total, page, limit);
  }

  async findOne(id: number) {
    const row = await this.prisma.vendorPayment.findUnique({
      where: { id },
      include: { supplierInvoice: true, vendor: true },
    });
    if (!row) throw new NotFoundException('Vendor payment #' + id + ' not found');
    return row;
  }

  private async alreadyPaid(supInvId: number): Promise<number> {
    const agg = await this.prisma.vendorPayment.aggregate({
      _sum: { amount: true },
      where: { supInvId },
    });
    return Number(agg._sum.amount ?? 0);
  }

  async create(dto: CreateVendorPaymentDto, actor?: string) {
    const inv = await this.prisma.supplierInvoice.findUnique({
      where: { id: dto.supInvId },
    });
    if (!inv) throw new NotFoundException('Supplier invoice #' + dto.supInvId + ' not found');
    const vendor = await this.prisma.vendor.findUnique({ where: { id: dto.vendorId } });
    if (!vendor) throw new NotFoundException('Vendor #' + dto.vendorId + ' not found');
    if (Number(dto.amount) <= 0)
      throw new BadRequestException('amount must be > 0');
    const paid = await this.alreadyPaid(dto.supInvId);
    const remaining = Number(inv.totalAmount) - paid;
    if (Number(dto.amount) > remaining) {
      throw new BadRequestException(
        'PAYMENT_EXCEEDS_INVOICE: payment ' +
          dto.amount +
          ' exceeds remaining invoice balance ' +
          remaining,
      );
    }
    const count = await this.prisma.vendorPayment.count();
    return this.prisma.vendorPayment.create({
      data: {
        paymentNo: nextDocNumber('PAY', count),
        supInvId: dto.supInvId,
        vendorId: dto.vendorId,
        paymentDate: new Date(dto.paymentDate),
        amount: dto.amount,
        paymentMethod: dto.paymentMethod,
        reference: dto.reference ?? null,
        createdBy: actor ?? null,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.vendorPayment.delete({ where: { id } });
  }

  /**
   * NOTE: st_vendor_payments has no status column, so approval is recorded
   * in the approval history (entityType 'VendorPayment') and the payment is
   * re-validated against the remaining invoice balance.
   */
  async approve(id: number, actor: string, remarks?: string) {
    const payment = await this.findOne(id);
    const inv = payment.supplierInvoice as { totalAmount: unknown };
    const paid = await this.alreadyPaid(payment.supInvId);
    const remaining = Number(inv.totalAmount) - (paid - Number(payment.amount));
    if (Number(payment.amount) > remaining) {
      throw new BadRequestException(
        'PAYMENT_EXCEEDS_INVOICE: payment exceeds remaining invoice balance',
      );
    }
    await recordApproval(this.prisma, {
      entityType: 'VendorPayment',
      entityId: id,
      action: 'Approved',
      actor,
      remarks,
    });
    return payment;
  }
}
