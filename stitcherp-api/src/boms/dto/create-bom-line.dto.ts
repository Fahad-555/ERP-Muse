import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { LineType } from '@prisma/client';

export class CreateBomLineDto {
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
  @IsNotEmpty()
  consumption: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  wastePct?: number;
}
