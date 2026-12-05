import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { PaymentMethod } from '@prisma/client';

export class CreateVendorPaymentDto {
  @IsInt()
  @IsNotEmpty()
  supInvId: number;

  @IsInt()
  @IsNotEmpty()
  vendorId: number;

  @IsDateString()
  @IsNotEmpty()
  paymentDate: string;

  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  amount: number;

  @IsEnum(PaymentMethod)
  @IsNotEmpty()
  paymentMethod: PaymentMethod;

  @IsString()
  @IsOptional()
  reference?: string;
}
