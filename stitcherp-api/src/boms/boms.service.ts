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
import {
  assertApproverNotSubmitter,
  assertStatus,
  recordApproval,
} from '../common/utils/approval.js';
import type { CreateBomDto } from './dto/create-bom.dto.js';
import type { CreateBomLineDto } from './dto/create-bom-line.dto.js';

@Injectable()
export class BomsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: PageQuery & { programId?: string; status?: string }) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.programId) where.programId = Number(q.programId);
    if (q.status) where.approvalStatus = q.status;
    const [data, total] = await Promise.all([
      this.prisma.bom.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'desc' },
        include: { program: true, article: true, lines: true },
      }),
      this.prisma.bom.count({ where }),
    ]);
    return pageResponse(data, total, page, limit);
  }

  async findOne(id: number) {
    const row = await this.prisma.bom.findUnique({
      where: { id },
      include: {
        program: true,
        article: true,
        lines: { include: { material: true, accessory: true } },
      },
    });
    if (!row) throw new NotFoundException('BOM #' + id + ' not found');
    return row;
  }

  async create(dto: CreateBomDto, actor?: string) {
    const program = await this.prisma.program.findUnique({
      where: { id: dto.programId },
    });
    if (!program)
      throw new NotFoundException('Program #' + dto.programId + ' not found');
    if (dto.articleId) {
      const article = await this.prisma.article.findUnique({
        where: { id: dto.articleId },
      });
      if (!article)
        throw new NotFoundException('Article #' + dto.articleId + ' not found');
    }
    const latest = await this.prisma.bom.findFirst({
      where: { programId: dto.programId, articleId: dto.articleId ?? null },
      orderBy: { versionNo: 'desc' },
    });
    const versionNo = (latest ? Number(latest.versionNo) : 0) + 1;
    return this.prisma.bom.create({
      data: {
        programId: dto.programId,
        articleId: dto.articleId ?? null,
        versionNo,
        versionLabel: dto.versionLabel ?? `v${versionNo}`,
        approvalStatus: 'Draft',
        createdBy: actor ?? null,
      },
    });
  }

  async update(id: number, dto: { versionLabel?: string }, actor?: string) {
    const bom = await this.findOne(id);
    assertStatus(String(bom.approvalStatus), ['Draft'], 'BOM');
    return this.prisma.bom.update({
      where: { id },
      data: { versionLabel: dto.versionLabel, updatedBy: actor ?? null },
    });
  }

  async remove(id: number) {
    const bom = await this.findOne(id);
    assertStatus(String(bom.approvalStatus), ['Draft'], 'BOM');
    return this.prisma.bom.delete({ where: { id } });
  }

  async addLine(bomId: number, dto: CreateBomLineDto, actor?: string) {
    const bom = await this.findOne(bomId);
    assertStatus(String(bom.approvalStatus), ['Draft'], 'BOM');
    const hasMaterial = dto.materialId !== undefined && dto.materialId !== null;
    const hasAccessory =
      dto.accessoryId !== undefined && dto.accessoryId !== null;
    if (hasMaterial === hasAccessory) {
      throw new BadRequestException(
        'Exactly one of materialId / accessoryId must be provided',
      );
    }
    if (Number(dto.consumption) <= 0)
      throw new BadRequestException('consumption must be > 0');
    const waste = dto.wastePct ?? 0;
    if (waste < 0 || waste > 100)
      throw new BadRequestException('wastePct must be between 0 and 100');
    const dupWhere: Record<string, unknown> = {
      bomId,
      lineType: dto.lineType,
    };
    if (hasMaterial) dupWhere.materialId = dto.materialId;
    if (hasAccessory) dupWhere.accessoryId = dto.accessoryId;
    const dup = await this.prisma.bomLine.findFirst({ where: dupWhere });
    if (dup)
      throw new BadRequestException('Duplicate line on this BOM');
    return this.prisma.bomLine.create({
      data: {
        bomId,
        lineType: dto.lineType,
        materialId: dto.materialId ?? null,
        accessoryId: dto.accessoryId ?? null,
        consumption: dto.consumption,
        wastePct: waste,
        createdBy: actor ?? null,
      },
    });
  }

  async listLines(bomId: number) {
    await this.findOne(bomId);
    return this.prisma.bomLine.findMany({
      where: { bomId },
      include: { material: true, accessory: true },
      orderBy: { id: 'asc' },
    });
  }

  async submit(id: number, actor: string, remarks?: string) {
    const bom = await this.findOne(id);
    assertStatus(String(bom.approvalStatus), ['Draft'], 'BOM');
    const updated = await this.prisma.bom.update({
      where: { id },
      data: {
        approvalStatus: 'Submitted',
        submittedBy: actor,
        submittedAt: new Date(),
        updatedBy: actor,
      },
    });
    await recordApproval(this.prisma, {
      entityType: 'BOM',
      entityId: id,
      action: 'Submitted',
      actor,
      remarks,
    });
    return updated;
  }

  async approve(id: number, actor: string, remarks?: string) {
    const bom = await this.findOne(id);
    assertStatus(String(bom.approvalStatus), ['Submitted'], 'BOM');
    assertApproverNotSubmitter(bom.submittedBy, actor);
    const updated = await this.prisma.bom.update({
      where: { id },
      data: {
        approvalStatus: 'Approved',
        approvedBy: actor,
        approvedAt: new Date(),
        updatedBy: actor,
      },
    });
    await recordApproval(this.prisma, {
      entityType: 'BOM',
      entityId: id,
      action: 'Approved',
      actor,
      remarks,
    });
    return updated;
  }

  async reject(id: number, actor: string, remarks?: string) {
    if (!remarks?.trim()) throw new BadRequestException('Rejection reason is required');
    const bom = await this.findOne(id);
    assertStatus(String(bom.approvalStatus), ['Submitted'], 'BOM');
    assertApproverNotSubmitter(bom.submittedBy, actor);
    const updated = await this.prisma.bom.update({
      where: { id },
      data: { approvalStatus: 'Rejected', updatedBy: actor },
    });
    await recordApproval(this.prisma, {
      entityType: 'BOM',
      entityId: id,
      action: 'Rejected',
      actor,
      remarks,
    });
    return updated;
  }
}
