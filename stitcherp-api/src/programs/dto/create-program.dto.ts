import {
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateProgramDto {
  @IsInt()
  @IsNotEmpty()
  customerId: number;

  @IsString()
  @IsNotEmpty()
  brand: string;

  @IsString()
  @IsNotEmpty()
  threadCount: string;

  @IsString()
  @IsNotEmpty()
  weave: string;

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
  @IsNotEmpty()
  pmgrId: number;

  @IsInt()
  @IsNotEmpty()
  lmgrId: number;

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
