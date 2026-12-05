import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { GrnsService } from './grns.service.js';
import { CreateGrnDto } from './dto/create-grn.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { actorOf } from '../common/utils/approval.js';

@Controller('grns')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GrnsController {
  constructor(private readonly service: GrnsService) {}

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
  create(@Body() dto: CreateGrnDto, @CurrentUser() user: unknown) {
    return this.service.create(dto, actorOf(user));
  }

  @Post(':id/inspect')
  @Roles('ADMIN', 'MANAGER')
  inspect(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: unknown) {
    return this.service.inspect(id, actorOf(user));
  }
}
