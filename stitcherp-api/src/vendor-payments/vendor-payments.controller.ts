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
import { VendorPaymentsService } from './vendor-payments.service.js';
import { CreateVendorPaymentDto } from './dto/create-vendor-payment.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { actorOf } from '../common/utils/approval.js';

@Controller('vendor-payments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class VendorPaymentsController {
  constructor(private readonly service: VendorPaymentsService) {}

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
  create(@Body() dto: CreateVendorPaymentDto, @CurrentUser() user: unknown) {
    return this.service.create(dto, actorOf(user));
  }

  @Delete(':id')
  @Roles('ADMIN', 'MANAGER')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }

  @Post(':id/approve')
  @Roles('ADMIN', 'MANAGER', 'APPROVER')
  approve(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: { remarks?: string },
    @CurrentUser() user: unknown,
  ) {
    return this.service.approve(id, actorOf(user), dto?.remarks);
  }
}
