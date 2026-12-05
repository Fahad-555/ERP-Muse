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
import type { CreateVendorDto } from './dto/create-vendors.dto.js';
import type { UpdateVendorDto } from './dto/update-vendors.dto.js';

@Injectable()
export class VendorService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.vendor;
  }

  async list(q: PageQuery) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.q) where.OR = [{ vendorName: { contains: q.q, mode: 'insensitive' } }, { contactPerson: { contains: q.q, mode: 'insensitive' } }];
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
    if (!row) throw new NotFoundException('Vendor #' + id + ' not found');
    return row;
  }

  async create(dto: CreateVendorDto, actor?: string) {
    const dup = await this.db.findFirst({ where: { vendorName: dto.vendorName } });
    if (dup) throw new BadRequestException('vendor_name already exists: ' + dto.vendorName);
    return this.db.create({
      data: { ...dto, createdBy: actor ?? null },
    });
  }

  async update(id: number, dto: UpdateVendorDto, actor?: string) {
    await this.findOne(id);
    if (dto.vendorName !== undefined) {
      const dup = await this.db.findFirst({ where: { vendorName: dto.vendorName, id: { not: id } } });
      if (dup) throw new BadRequestException('vendor_name already exists: ' + dto.vendorName);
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
