import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PurchaseRequisitionsService } from './purchase-requisitions.service.js';
import { CreatePrDto } from './dto/create-pr.dto.js';
import { CreatePrLineDto } from './dto/create-pr-line.dto.js';
import { TransitionDto } from './dto/transition.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { actorOf } from '../common/utils/approval.js';

@Controller('purchase-requisitions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PurchaseRequisitionsController {
  constructor(private readonly service: PurchaseRequisitionsService) {}

  @Get()
  list(@Query() q: Record<string, string>) {
    return this.service.list(q);
  }

  @Get(':id')
  getOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  create(@Body() dto: CreatePrDto, @CurrentUser() user: unknown) {
    return this.service.create(dto, actorOf(user));
  }

  @Delete(':id')
  @Roles('ADMIN', 'MANAGER')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }

  @Post(':id/lines')
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  addLine(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreatePrLineDto,
    @CurrentUser() user: unknown,
  ) {
    return this.service.addLine(id, dto, actorOf(user));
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

  @Post(':id/convert-to-po')
  @Roles('ADMIN', 'MANAGER')
  convertToPo(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: unknown) {
    return this.service.convertToPo(id, actorOf(user));
  }
}
