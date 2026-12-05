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
import { MaterialVendorService } from './material_vendors.service.js';
import { CreateMaterialVendorDto } from './dto/create-material_vendors.dto.js';
import { UpdateMaterialVendorDto } from './dto/update-material_vendors.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { actorOf } from '../../common/utils/approval.js';

@Controller('material-vendors')
@UseGuards(JwtAuthGuard, RolesGuard)
export class MaterialVendorController {
  constructor(private readonly service: MaterialVendorService) {}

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
  create(@Body() dto: CreateMaterialVendorDto, @CurrentUser() user: unknown) {
    return this.service.create(dto, actorOf(user));
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMaterialVendorDto,
    @CurrentUser() user: unknown,
  ) {
    return this.service.update(id, dto, actorOf(user));
  }

  @Delete(':id')
  @Roles('ADMIN', 'MANAGER')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
