import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { AccType } from '@prisma/client';

export class UpdateAccessoryDto {
  @IsOptional()
  @IsEnum(AccType)
  accType?: AccType;

  @IsOptional()
  @IsString()
  itemCode?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  uom?: string;

  @IsOptional()
  @IsString()
  @IsOptional()
  specJson?: string;

  @IsOptional()
  @IsString()
  @IsOptional()
  isActive?: string;
}
