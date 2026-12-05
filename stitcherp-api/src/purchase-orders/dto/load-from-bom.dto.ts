import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class BomLineVendorDto {
  @IsInt()
  @IsNotEmpty()
  bomLineId: number;

  @IsInt()
  @IsNotEmpty()
  vendorId: number;
}

export class LoadFromBomDto {
  @IsInt()
  @IsNotEmpty()
  bomId: number;

  @IsInt()
  @IsOptional()
  vendorId?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  totalSoQty?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BomLineVendorDto)
  @IsOptional()
  lineVendors?: BomLineVendorDto[];
}
