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
import { BomsService } from './boms.service.js';
import { CreateBomDto } from './dto/create-bom.dto.js';
import { CreateBomLineDto } from './dto/create-bom-line.dto.js';
import { TransitionDto } from './dto/transition.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { actorOf } from '../common/utils/approval.js';

@Controller('boms')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BomsController {
  constructor(private readonly service: BomsService) {}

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
  create(@Body() dto: CreateBomDto, @CurrentUser() user: unknown) {
    return this.service.create(dto, actorOf(user));
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: { versionLabel?: string },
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
    @Body() dto: CreateBomLineDto,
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
}
