import {
  IsArray,
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
} from 'class-validator';

export class UpdateProgramDto {
  @IsString()
  @IsOptional()
  brand?: string;

  @IsString()
  @IsOptional()
  threadCount?: string;

  @IsString()
  @IsOptional()
  weave?: string;

  @IsString()
  @IsOptional()
  season?: string;

  @IsString()
  @IsOptional()
  saleOrderNo?: string;

  @IsDateString()
  @IsOptional()
  deliveryDate?: string;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsString()
  @IsOptional()
  remarks?: string;

  @IsInt()
  @IsOptional()
  pmgrId?: number;

  @IsInt()
  @IsOptional()
  lmgrId?: number;

  @IsString()
  @IsOptional()
  status?: string;

  @IsArray()
  @IsInt({ each: true })
  @IsOptional()
  articleIds?: number[];

  @IsArray()
  @IsInt({ each: true })
  @IsOptional()
  colorIds?: number[];

  @IsArray()
  @IsInt({ each: true })
  @IsOptional()
  sizeIds?: number[];
}
