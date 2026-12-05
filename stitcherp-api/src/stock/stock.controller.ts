import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { StockService } from './stock.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';

@Controller('stock-ledger')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StockController {
  constructor(private readonly service: StockService) {}

  @Get()
  list(@Query() q: Record<string, string>) {
    return this.service.listLedger(q);
  }

  @Get('balance')
  balance(@Query() q: Record<string, string>) {
    return this.service.balance(q);
  }
}
