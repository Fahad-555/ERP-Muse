import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { LineType } from '@prisma/client';

export class CreatePoLineDto {
  @IsEnum(LineType)
  @IsNotEmpty()
  lineType: LineType;

  @IsInt()
  @IsOptional()
  materialId?: number;

  @IsInt()
  @IsOptional()
  accessoryId?: number;

  @IsString()
  @IsOptional()
  uom?: string;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsNumber()
  @Min(0)
  @IsOptional()
  consumption?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  totalSoQty?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  freeStock?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  allocStock?: number;

  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  poQty: number;

  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  rate: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  moq?: number;

  @IsInt()
  @IsNotEmpty()
  vendorId: number;
}
