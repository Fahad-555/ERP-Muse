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
import type { CreateArticleDto } from './dto/create-articles.dto.js';
import type { UpdateArticleDto } from './dto/update-articles.dto.js';

@Injectable()
export class ArticleService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.article;
  }

  async list(q: PageQuery) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.q) where.OR = [{ articleName: { contains: q.q, mode: 'insensitive' } }, { articleCode: { contains: q.q, mode: 'insensitive' } }];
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
    if (!row) throw new NotFoundException('Article #' + id + ' not found');
    return row;
  }

  async create(dto: CreateArticleDto, actor?: string) {
    const dup = await this.db.findFirst({ where: { articleName: dto.articleName } });
    if (dup) throw new BadRequestException('article_name already exists: ' + dto.articleName);
    return this.db.create({
      data: { ...dto, createdBy: actor ?? null },
    });
  }

  async update(id: number, dto: UpdateArticleDto, actor?: string) {
    await this.findOne(id);
    if (dto.articleName !== undefined) {
      const dup = await this.db.findFirst({ where: { articleName: dto.articleName, id: { not: id } } });
      if (dup) throw new BadRequestException('article_name already exists: ' + dto.articleName);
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
