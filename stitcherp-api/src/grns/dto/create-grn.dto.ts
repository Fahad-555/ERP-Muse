import {
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateGrnLineDto {
  @IsInt()
  @IsNotEmpty()
  poLineId: number;

  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  qtyReceived: number;

  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  qtyAccepted: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  qtyRejected?: number;

  @IsString()
  @IsOptional()
  remarks?: string;
}

export class CreateGrnDto {
  @IsInt()
  @IsNotEmpty()
  poId: number;

  @IsInt()
  @IsNotEmpty()
  vendorId: number;

  @IsDateString()
  @IsNotEmpty()
  receiptDate: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateGrnLineDto)
  @IsNotEmpty()
  lines: CreateGrnLineDto[];
}
