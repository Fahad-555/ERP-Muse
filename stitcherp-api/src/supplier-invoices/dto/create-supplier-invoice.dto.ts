import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateSupplierInvoiceDto {
  @IsString()
  @IsNotEmpty()
  invoiceNo: string;

  @IsInt()
  @IsNotEmpty()
  poId: number;

  @IsInt()
  @IsOptional()
  grnId?: number;

  @IsInt()
  @IsNotEmpty()
  vendorId: number;

  @IsDateString()
  @IsNotEmpty()
  invoiceDate: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  totalAmount: number;
}
