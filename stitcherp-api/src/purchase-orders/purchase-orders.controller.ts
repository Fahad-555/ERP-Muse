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
import { PurchaseOrdersService } from './purchase-orders.service.js';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto.js';
import { CreatePoLineDto } from './dto/create-po-line.dto.js';
import { LoadFromBomDto } from './dto/load-from-bom.dto.js';
import { CreateSplitDto } from './dto/create-split.dto.js';
import { TransitionDto } from './dto/transition.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { actorOf } from '../common/utils/approval.js';

@Controller('purchase-orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PurchaseOrdersController {
  constructor(private readonly service: PurchaseOrdersService) {}

  @Get()
  list(@Query() q: Record<string, string>) {
    return this.service.list(q);
  }

  @Get(':id')
  getOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Get(':id/totals')
  getTotals(@Param('id', ParseIntPipe) id: number) {
    return this.service.getTotals(id);
  }

  @Post()
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  create(@Body() dto: CreatePurchaseOrderDto, @CurrentUser() user: unknown) {
    return this.service.create(dto, actorOf(user));
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: Partial<CreatePurchaseOrderDto>,
    @CurrentUser() user: unknown,
  ) {
    return this.service.update(id, dto, actorOf(user));
  }

  @Delete(':id')
  @Roles('ADMIN', 'MANAGER')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }

  @Get(':id/lines')
  listLines(@Param('id', ParseIntPipe) id: number) {
    return this.service.listLines(id);
  }

  @Post(':id/lines')
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  addLine(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreatePoLineDto,
    @CurrentUser() user: unknown,
  ) {
    return this.service.addLine(id, dto, actorOf(user));
  }

  @Post(':id/load-from-bom')
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  loadFromBom(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: LoadFromBomDto,
    @CurrentUser() user: unknown,
  ) {
    return this.service.loadFromBom(id, dto, actorOf(user));
  }

  @Post(':id/lines/:lineId/splits')
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  addSplit(
    @Param('id', ParseIntPipe) id: number,
    @Param('lineId', ParseIntPipe) lineId: number,
    @Body() dto: CreateSplitDto,
    @CurrentUser() user: unknown,
  ) {
    return this.service.addSplit(id, lineId, dto, actorOf(user));
  }

  @Post(':id/submit')
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  submit(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TransitionDto,
    @CurrentUser() user: unknown,
  ) {
    return this.service.submit(id, actorOf(user), dto?.remarks);
  }

  @Post(':id/approve')
  @Roles('ADMIN', 'MANAGER', 'APPROVER')
  approve(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TransitionDto,
    @CurrentUser() user: unknown,
  ) {
    return this.service.approve(id, actorOf(user), dto?.remarks);
  }

  @Post(':id/reject')
  @Roles('ADMIN', 'MANAGER', 'APPROVER')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TransitionDto,
    @CurrentUser() user: unknown,
  ) {
    return this.service.reject(id, actorOf(user), dto?.remarks);
  }
}
