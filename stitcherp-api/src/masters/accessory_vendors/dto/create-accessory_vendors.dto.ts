import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateAccessoryVendorDto {
  @IsInt()
  @IsNotEmpty()
  accessoryId: number;

  @IsInt()
  @IsNotEmpty()
  vendorId: number;

  @IsNumber()
  @IsOptional()
  rate?: number;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsNumber()
  @IsOptional()
  moq?: number;

  @IsInt()
  @IsOptional()
  leadTimeDays?: number;
}
