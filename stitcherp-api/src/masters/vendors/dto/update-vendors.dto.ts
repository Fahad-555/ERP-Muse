import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateVendorDto {
  @IsOptional()
  @IsString()
  vendorName?: string;

  @IsOptional()
  @IsString()
  @IsOptional()
  contactPerson?: string;

  @IsOptional()
  @IsEmail()
  @IsOptional()
  email?: string;

  @IsOptional()
  @IsString()
  @IsOptional()
  phone?: string;

  @IsOptional()
  @IsString()
  @IsOptional()
  address?: string;

  @IsOptional()
  @IsString()
  @IsOptional()
  paymentTerms?: string;
}
