import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdateMaterialVendorDto {
  @IsOptional()
  @IsInt()
  materialId?: number;

  @IsOptional()
  @IsInt()
  vendorId?: number;

  @IsOptional()
  @IsNumber()
  @IsOptional()
  rate?: number;

  @IsOptional()
  @IsString()
  @IsOptional()
  currency?: string;

  @IsOptional()
  @IsNumber()
  @IsOptional()
  moq?: number;

  @IsOptional()
  @IsInt()
  @IsOptional()
  leadTimeDays?: number;
}
