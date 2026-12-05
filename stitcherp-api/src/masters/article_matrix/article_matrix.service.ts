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
import type { CreateArticleMatrixDto } from './dto/create-article_matrix.dto.js';
import type { UpdateArticleMatrixDto } from './dto/update-article_matrix.dto.js';

@Injectable()
export class ArticleMatrixService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.articleMatrix;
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
    if (!row) throw new NotFoundException('ArticleMatrix #' + id + ' not found');
    return row;
  }

  async create(dto: CreateArticleMatrixDto, actor?: string) {
    const dup = await this.db.findFirst({ where: { articleId: dto.articleId, colorId: dto.colorId, sizeId: dto.sizeId } });
    if (dup) throw new BadRequestException('article/color/size triple already exists');
    return this.db.create({
      data: { ...dto, createdBy: actor ?? null },
    });
  }

  async update(id: number, dto: UpdateArticleMatrixDto, actor?: string) {
    await this.findOne(id);
    const dup = await this.db.findFirst({ where: { articleId: dto.articleId, colorId: dto.colorId, sizeId: dto.sizeId, id: { not: id } } });
    if (dup) throw new BadRequestException('article/color/size triple already exists');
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
