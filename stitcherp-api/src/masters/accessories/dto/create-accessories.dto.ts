import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { AccType } from '@prisma/client';

export class CreateAccessoryDto {
  @IsEnum(AccType)
  @IsNotEmpty()
  accType: AccType;

  @IsString()
  @IsNotEmpty()
  itemCode: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsString()
  @IsNotEmpty()
  uom: string;

  @IsString()
  @IsOptional()
  specJson?: string;

  @IsString()
  @IsOptional()
  isActive?: string;
}
