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
import type { CreateEmployeeDto } from './dto/create-employees.dto.js';
import type { UpdateEmployeeDto } from './dto/update-employees.dto.js';

@Injectable()
export class EmployeeService {
  constructor(private readonly prisma: PrismaService) {}

  private get db() {
    return this.prisma.employee;
  }

  async list(q: PageQuery) {
    const { page, limit, skip } = parsePagination(q);
    const where: Record<string, unknown> = {};
    if (q.q) where.OR = [{ empName: { contains: q.q, mode: 'insensitive' } }, { email: { contains: q.q, mode: 'insensitive' } }];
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
    if (!row) throw new NotFoundException('Employee #' + id + ' not found');
    return row;
  }

  async create(dto: CreateEmployeeDto, actor?: string) {
    const dup = await this.db.findFirst({ where: { email: dto.email } });
    if (dup) throw new BadRequestException('email already exists: ' + dto.email);
    return this.db.create({
      data: { ...dto, createdBy: actor ?? null },
    });
  }

  async update(id: number, dto: UpdateEmployeeDto, actor?: string) {
    await this.findOne(id);
    if (dto.email !== undefined) {
      const dup = await this.db.findFirst({ where: { email: dto.email, id: { not: id } } });
      if (dup) throw new BadRequestException('email already exists: ' + dto.email);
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
