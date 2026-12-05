import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdateMaterialDto {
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
  materialType?: string;

  @IsOptional()
  @IsNumber()
  @IsOptional()
  consumption?: number;

  @IsOptional()
  @IsNumber()
  @IsOptional()
  rate?: number;

  @IsOptional()
  @IsNumber()
  @IsOptional()
  moq?: number;

  @IsOptional()
  @IsString()
  @IsOptional()
  isActive?: string;
}
