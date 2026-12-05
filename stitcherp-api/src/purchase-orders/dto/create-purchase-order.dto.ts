import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreatePurchaseOrderDto {
  @IsInt()
  @IsNotEmpty()
  programId: number;

  @IsInt()
  @IsNotEmpty()
  customerId: number;

  @IsString()
  @IsOptional()
  saleOrderNo?: string;

  @IsDateString()
  @IsNotEmpty()
  poDate: string;

  @IsDateString()
  @IsOptional()
  deliveryDate?: string;

  @IsString()
  @IsOptional()
  currency?: string;
}
