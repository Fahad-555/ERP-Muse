import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  pageResponse,
  parsePagination,
  type PageQuery,
} from '../../common/utils/pagination.js';
import type { CreateCustomerDto } from './dto/create-customers.dto.js';
import type { UpdateCustomerDto } from './dto/update-customers.dto.js';

@Injectable()
export class CustomerService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.customer;
  }

  async list(q: PageQuery) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.q) where.OR = [{ customerCode: { contains: q.q, mode: 'insensitive' } }, { customerName: { contains: q.q, mode: 'insensitive' } }];
    const [data, total] = await Promise.all([
      this.db.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
      }),
      this.db.count({ where }),
    ]);
    return pageResponse(data, total, page, limit);
  }

  async findOne(id: number) {
    const row = await this.db.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Customer #' + id + ' not found');
    return row;
  }

  async create(dto: CreateCustomerDto, actor?: string) {
    const dup = await this.db.findFirst({ where: { customerCode: dto.customerCode } });
    if (dup) throw new BadRequestException('customer_code already exists: ' + dto.customerCode);
    return this.db.create({
      data: { ...dto, createdBy: actor ?? null },
    });
  }

  async update(id: number, dto: UpdateCustomerDto, actor?: string) {
    await this.findOne(id);
    if (dto.customerCode !== undefined) {
      const dup = await this.db.findFirst({ where: { customerCode: dto.customerCode, id: { not: id } } });
      if (dup) throw new BadRequestException('customer_code already exists: ' + dto.customerCode);
    }
    return this.db.update({
      where: { id },
      data: { ...dto, updatedBy: actor ?? null },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.db.delete({ where: { id } });
  }
}
