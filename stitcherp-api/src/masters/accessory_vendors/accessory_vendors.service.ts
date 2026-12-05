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
import type { CreateAccessoryVendorDto } from './dto/create-accessory_vendors.dto.js';
import type { UpdateAccessoryVendorDto } from './dto/update-accessory_vendors.dto.js';

@Injectable()
export class AccessoryVendorService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.accessoryVendor;
  }

  async list(q: PageQuery) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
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
    if (!row) throw new NotFoundException('AccessoryVendor #' + id + ' not found');
    return row;
  }

  async create(dto: CreateAccessoryVendorDto, actor?: string) {
    const dup = await this.db.findFirst({ where: { accessoryId: dto.accessoryId, vendorId: dto.vendorId } });
    if (dup) throw new BadRequestException('accessory/vendor pair already exists');
    return this.db.create({
      data: { ...dto, createdBy: actor ?? null },
    });
  }

  async update(id: number, dto: UpdateAccessoryVendorDto, actor?: string) {
    await this.findOne(id);
    const dup = await this.db.findFirst({ where: { accessoryId: dto.accessoryId, vendorId: dto.vendorId, id: { not: id } } });
    if (dup) throw new BadRequestException('accessory/vendor pair already exists');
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
