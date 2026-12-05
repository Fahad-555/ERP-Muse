import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApprovalsService } from './approvals.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class ApprovalsController {
  constructor(private readonly service: ApprovalsService) {}

  @Get('approvals/pending')
  pending() {
    return this.service.pending();
  }

  @Get('approval-history')
  history(@Query() q: Record<string, string>) {
    return this.service.history(q);
  }
}
