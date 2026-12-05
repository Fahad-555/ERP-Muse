import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdateAccessoryVendorDto {
  @IsOptional()
  @IsInt()
  accessoryId?: number;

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
