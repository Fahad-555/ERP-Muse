import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SupplierInvoicesService } from './supplier-invoices.service.js';
import { CreateSupplierInvoiceDto } from './dto/create-supplier-invoice.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { actorOf } from '../common/utils/approval.js';

@Controller('supplier-invoices')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SupplierInvoicesController {
  constructor(private readonly service: SupplierInvoicesService) {}

  @Get()
  list(@Query() q: Record<string, string>) {
    return this.service.list(q);
  }

  @Get(':id')
  getOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles('ADMIN', 'MANAGER')
  create(@Body() dto: CreateSupplierInvoiceDto, @CurrentUser() user: unknown) {
    return this.service.create(dto, actorOf(user));
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: Partial<CreateSupplierInvoiceDto>,
    @CurrentUser() user: unknown,
  ) {
    return this.service.update(id, dto, actorOf(user));
  }

  @Delete(':id')
  @Roles('ADMIN', 'MANAGER')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }

  @Post(':id/match')
  @Roles('ADMIN', 'MANAGER')
  match(@Param('id', ParseIntPipe) id: number) {
    return this.service.match(id);
  }

  @Post(':id/approve')
  @Roles('ADMIN', 'MANAGER', 'APPROVER')
  approve(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: unknown) {
    return this.service.approve(id, actorOf(user));
  }
}
