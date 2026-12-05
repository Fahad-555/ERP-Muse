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
import type { CreateMaterialDto } from './dto/create-materials.dto.js';
import type { UpdateMaterialDto } from './dto/update-materials.dto.js';

@Injectable()
export class MaterialService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.material;
  }

  async list(q: PageQuery) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.q) where.OR = [{ itemCode: { contains: q.q, mode: 'insensitive' } }, { description: { contains: q.q, mode: 'insensitive' } }];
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
    if (!row) throw new NotFoundException('Material #' + id + ' not found');
    return row;
  }

  async create(dto: CreateMaterialDto, actor?: string) {
    const dup = await this.db.findFirst({ where: { itemCode: dto.itemCode } });
    if (dup) throw new BadRequestException('item_code already exists: ' + dto.itemCode);
    return this.db.create({
      data: { ...dto, createdBy: actor ?? null },
    });
  }

  async update(id: number, dto: UpdateMaterialDto, actor?: string) {
    await this.findOne(id);
    if (dto.itemCode !== undefined) {
      const dup = await this.db.findFirst({ where: { itemCode: dto.itemCode, id: { not: id } } });
      if (dup) throw new BadRequestException('item_code already exists: ' + dto.itemCode);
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
