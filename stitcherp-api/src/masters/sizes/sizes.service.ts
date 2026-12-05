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
import type { CreateSizeDto } from './dto/create-sizes.dto.js';
import type { UpdateSizeDto } from './dto/update-sizes.dto.js';

@Injectable()
export class SizeService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.size;
  }

  async list(q: PageQuery) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.q) where.OR = [{ sizeName: { contains: q.q, mode: 'insensitive' } }];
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
    if (!row) throw new NotFoundException('Size #' + id + ' not found');
    return row;
  }

  async create(dto: CreateSizeDto, actor?: string) {
    const dup = await this.db.findFirst({ where: { sizeName: dto.sizeName } });
    if (dup) throw new BadRequestException('size_name already exists: ' + dto.sizeName);
    return this.db.create({
      data: { ...dto, createdBy: actor ?? null },
    });
  }

  async update(id: number, dto: UpdateSizeDto, actor?: string) {
    await this.findOne(id);
    if (dto.sizeName !== undefined) {
      const dup = await this.db.findFirst({ where: { sizeName: dto.sizeName, id: { not: id } } });
      if (dup) throw new BadRequestException('size_name already exists: ' + dto.sizeName);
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
