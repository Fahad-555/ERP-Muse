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
import type { CreateColorDto } from './dto/create-colors.dto.js';
import type { UpdateColorDto } from './dto/update-colors.dto.js';

@Injectable()
export class ColorService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.color;
  }

  async list(q: PageQuery) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.q) where.OR = [{ colorName: { contains: q.q, mode: 'insensitive' } }];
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
    if (!row) throw new NotFoundException('Color #' + id + ' not found');
    return row;
  }

  async create(dto: CreateColorDto, actor?: string) {
    const dup = await this.db.findFirst({ where: { colorName: dto.colorName } });
    if (dup) throw new BadRequestException('color_name already exists: ' + dto.colorName);
    return this.db.create({
      data: { ...dto, createdBy: actor ?? null },
    });
  }

  async update(id: number, dto: UpdateColorDto, actor?: string) {
    await this.findOne(id);
    if (dto.colorName !== undefined) {
      const dup = await this.db.findFirst({ where: { colorName: dto.colorName, id: { not: id } } });
      if (dup) throw new BadRequestException('color_name already exists: ' + dto.colorName);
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
