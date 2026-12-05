import { IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { LineType } from '@prisma/client';

export class CreatePrLineDto {
  @IsEnum(LineType)
  @IsNotEmpty()
  lineType: LineType;

  @IsInt()
  @IsOptional()
  materialId?: number;

  @IsInt()
  @IsOptional()
  accessoryId?: number;

  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  qtyRequired: number;

  @IsString()
  @IsOptional()
  uom?: string;
}
