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
import type { CreateMaterialVendorDto } from './dto/create-material_vendors.dto.js';
import type { UpdateMaterialVendorDto } from './dto/update-material_vendors.dto.js';

@Injectable()
export class MaterialVendorService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.materialVendor;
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
    if (!row) throw new NotFoundException('MaterialVendor #' + id + ' not found');
    return row;
  }

  async create(dto: CreateMaterialVendorDto, actor?: string) {
    const dup = await this.db.findFirst({ where: { materialId: dto.materialId, vendorId: dto.vendorId } });
    if (dup) throw new BadRequestException('material/vendor pair already exists');
    return this.db.create({
      data: { ...dto, createdBy: actor ?? null },
    });
  }

  async update(id: number, dto: UpdateMaterialVendorDto, actor?: string) {
    await this.findOne(id);
    const dup = await this.db.findFirst({ where: { materialId: dto.materialId, vendorId: dto.vendorId, id: { not: id } } });
    if (dup) throw new BadRequestException('material/vendor pair already exists');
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
