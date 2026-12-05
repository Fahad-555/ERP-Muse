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
import { AccessoryVendorService } from './accessory_vendors.service.js';
import { CreateAccessoryVendorDto } from './dto/create-accessory_vendors.dto.js';
import { UpdateAccessoryVendorDto } from './dto/update-accessory_vendors.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { actorOf } from '../../common/utils/approval.js';

@Controller('accessory-vendors')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AccessoryVendorController {
  constructor(private readonly service: AccessoryVendorService) {}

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
  create(@Body() dto: CreateAccessoryVendorDto, @CurrentUser() user: unknown) {
    return this.service.create(dto, actorOf(user));
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAccessoryVendorDto,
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
