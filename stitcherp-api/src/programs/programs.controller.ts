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
import { ProgramsService } from './programs.service.js';
import { CreateProgramDto } from './dto/create-program.dto.js';
import { UpdateProgramDto } from './dto/update-program.dto.js';
import { UpdateComboDto } from './dto/update-combo.dto.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { actorOf } from '../common/utils/approval.js';

@Controller('programs')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProgramsController {
  constructor(private readonly service: ProgramsService) {}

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
  create(@Body() dto: CreateProgramDto, @CurrentUser() user: unknown) {
    return this.service.create(dto, actorOf(user));
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProgramDto,
    @CurrentUser() user: unknown,
  ) {
    return this.service.update(id, dto, actorOf(user));
  }

  @Delete(':id')
  @Roles('ADMIN', 'MANAGER')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }

  @Post(':id/generate-combos')
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  generateCombos(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: unknown,
  ) {
    return this.service.generateCombos(id, actorOf(user));
  }

  @Patch(':id/combos/:comboId')
  @Roles('ADMIN', 'MANAGER', 'MERCHANDISER')
  updateCombo(
    @Param('id', ParseIntPipe) id: number,
    @Param('comboId', ParseIntPipe) comboId: number,
    @Body() dto: UpdateComboDto,
    @CurrentUser() user: unknown,
  ) {
    return this.service.updateCombo(id, comboId, dto, actorOf(user));
  }
}
