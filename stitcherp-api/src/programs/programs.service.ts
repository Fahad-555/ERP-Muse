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
import type { CreateProgramDto } from './dto/create-program.dto.js';
import type { UpdateProgramDto } from './dto/update-program.dto.js';
import type { UpdateComboDto } from './dto/update-combo.dto.js';

function buildProgramName(
  customerCode: string,
  brand: string,
  threadCount: string,
  weave: string,
): string {
  return `${customerCode} ${brand} ${threadCount} ${weave}`;
}

function assertDeliveryNotPast(deliveryDate: string | Date | undefined): void {
  if (!deliveryDate) return;
  const d = new Date(deliveryDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (d < today) {
    throw new BadRequestException('deliveryDate must be today or later');
  }
}

@Injectable()
export class ProgramsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: PageQuery & { status?: string; customerId?: string }) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.q) {
      where.OR = [
        { programName: { contains: q.q, mode: 'insensitive' } },
        { brand: { contains: q.q, mode: 'insensitive' } },
      ];
    }
    if (q.status) where.status = q.status;
    if (q.customerId) where.customerId = Number(q.customerId);
    const [data, total] = await Promise.all([
      this.prisma.program.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
        include: { customer: true },
      }),
      this.prisma.program.count({ where }),
    ]);
    return pageResponse(data, total, page, limit);
  }

  async findOne(id: number) {
    const row = await this.prisma.program.findUnique({
      where: { id },
      include: {
        customer: true,
        programArticles: { include: { article: true } },
        programColors: { include: { color: true } },
        programSizes: { include: { size: true } },
        articleCombos: {
          include: { article: true, color: true, size: true },
        },
      },
    });
    if (!row) throw new NotFoundException('Program #' + id + ' not found');
    return row;
  }

  async create(dto: CreateProgramDto, actor?: string) {
    assertDeliveryNotPast(dto.deliveryDate);
    const customer = await this.prisma.customer.findUnique({
      where: { id: dto.customerId },
    });
    if (!customer)
      throw new NotFoundException('Customer #' + dto.customerId + ' not found');
    const pmgr = await this.prisma.employee.findUnique({
      where: { id: dto.pmgrId },
    });
    if (!pmgr)
      throw new NotFoundException('Employee (pmgr) #' + dto.pmgrId + ' not found');
    const lmgr = await this.prisma.employee.findUnique({
      where: { id: dto.lmgrId },
    });
    if (!lmgr)
      throw new NotFoundException('Employee (lmgr) #' + dto.lmgrId + ' not found');
    const programName = buildProgramName(
      customer.customerCode,
      dto.brand,
      dto.threadCount,
      dto.weave,
    );
    const dup = await this.prisma.program.findFirst({
      where: { programName },
    });
    if (dup)
      throw new BadRequestException(
        'A program with this name already exists: ' + programName,
      );
    const program = await this.prisma.program.create({
      data: {
        customerId: dto.customerId,
        programName,
        brand: dto.brand,
        threadCount: dto.threadCount,
        weave: dto.weave,
        season: dto.season ?? null,
        saleOrderNo: dto.saleOrderNo ?? null,
        deliveryDate: dto.deliveryDate ? new Date(dto.deliveryDate) : null,
        currency: dto.currency ?? 'PKR',
        remarks: dto.remarks ?? null,
        pmgrId: dto.pmgrId,
        lmgrId: dto.lmgrId,
        createdBy: actor ?? null,
      },
    });
    if (dto.articleIds?.length) {
      await this.prisma.programArticle.createMany({
        data: dto.articleIds.map((articleId) => ({
          programId: program.id,
          articleId,
        })),
        skipDuplicates: true,
      });
    }
    if (dto.colorIds?.length) {
      await this.prisma.programColor.createMany({
        data: dto.colorIds.map((colorId) => ({ programId: program.id, colorId })),
        skipDuplicates: true,
      });
    }
    if (dto.sizeIds?.length) {
      await this.prisma.programSize.createMany({
        data: dto.sizeIds.map((sizeId) => ({ programId: program.id, sizeId })),
        skipDuplicates: true,
      });
    }
    return program;
  }

  async update(id: number, dto: UpdateProgramDto, actor?: string) {
    const existing = await this.findOne(id);
    assertDeliveryNotPast(dto.deliveryDate);
    let programName: string | undefined;
    if (dto.brand || dto.threadCount || dto.weave) {
      const customer = existing.customer as { customerCode: string };
      programName = buildProgramName(
        customer.customerCode,
        dto.brand ?? existing.brand,
        dto.threadCount ?? existing.threadCount,
        dto.weave ?? existing.weave,
      );
      if (programName !== existing.programName) {
        const dup = await this.prisma.program.findFirst({
          where: { programName, id: { not: id } },
        });
        if (dup)
          throw new BadRequestException(
            'A program with this name already exists: ' + programName,
          );
      }
    }
    const { articleIds, colorIds, sizeIds, deliveryDate, status, ...rest } = dto;
    void articleIds;
    void colorIds;
    void sizeIds;
    return this.prisma.program.update({
      where: { id },
      data: {
        ...rest,
        ...(programName ? { programName } : {}),
        ...(deliveryDate ? { deliveryDate: new Date(deliveryDate) } : {}),
        ...(status ? { status: status as 'Active' | 'Inactive' } : {}),
        updatedBy: actor ?? null,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.program.delete({ where: { id } });
  }

  /**
   * Cartesian product of the program's articles x colors x sizes, filtered
   * to valid st_article_matrix triples only. SKU is
   * `${ArticleName}.${ColorName}.${SizeName}`. Combos that already exist
   * are skipped.
   */
  async generateCombos(programId: number, actor?: string) {
    const program = await this.findOne(programId);
    const articles = (program.programArticles as Array<{ article: { id: number; articleName: string } }>).map(
      (pa) => pa.article,
    );
    const colors = (program.programColors as Array<{ color: { id: number; colorName: string } }>).map(
      (pc) => pc.color,
    );
    const sizes = (program.programSizes as Array<{ size: { id: number; sizeName: string } }>).map(
      (ps) => ps.size,
    );
    if (!articles.length || !colors.length || !sizes.length) {
      throw new BadRequestException(
        'Program needs at least one article, color and size before combos can be generated',
      );
    }
    const matrix = await this.prisma.articleMatrix.findMany({
      where: {
        articleId: { in: articles.map((a) => a.id) },
        colorId: { in: colors.map((c) => c.id) },
        sizeId: { in: sizes.map((s) => s.id) },
      },
    });
    const valid = new Set(
      matrix.map((m) => `${m.articleId}:${m.colorId}:${m.sizeId}`),
    );
    const existing = await this.prisma.articleCombo.findMany({
      where: { programId },
      select: { articleId: true, colorId: true, sizeId: true },
    });
    const existingKeys = new Set(
      existing.map((e) => `${e.articleId}:${e.colorId}:${e.sizeId}`),
    );
    let created = 0;
    let skipped = 0;
    for (const a of articles) {
      for (const c of colors) {
        for (const s of sizes) {
          const key = `${a.id}:${c.id}:${s.id}`;
          if (!valid.has(key) || existingKeys.has(key)) {
            skipped++;
            continue;
          }
          await this.prisma.articleCombo.create({
            data: {
              programId,
              articleId: a.id,
              colorId: c.id,
              sizeId: s.id,
              // sku_code is globally UNIQUE in the Oracle DDL, so scope it
              // per program — two programs may share the same article/color/size.
              skuCode: `${programId}-${a.articleName}.${c.colorName}.${s.sizeName}`,
              orderQty: 0,
              unitPrice: 0,
              createdBy: actor ?? null,
            },
          });
          created++;
        }
      }
    }
    return { programId, created, skipped };
  }

  async updateCombo(
    programId: number,
    comboId: number,
    dto: UpdateComboDto,
    actor?: string,
  ) {
    if (dto.orderQty !== undefined && dto.orderQty < 0)
      throw new BadRequestException('orderQty must be >= 0');
    if (dto.unitPrice !== undefined && dto.unitPrice < 0)
      throw new BadRequestException('unitPrice must be >= 0');
    const combo = await this.prisma.articleCombo.findUnique({
      where: { id: comboId },
    });
    if (!combo || combo.programId !== programId)
      throw new NotFoundException('Combo #' + comboId + ' not found');
    return this.prisma.articleCombo.update({
      where: { id: comboId },
      data: { ...dto, updatedBy: actor ?? null },
    });
  }
}
