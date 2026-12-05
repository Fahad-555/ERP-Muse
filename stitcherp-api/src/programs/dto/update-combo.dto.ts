import { IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateComboDto {
  @IsNumber()
  @Min(0)
  @IsOptional()
  orderQty?: number;

  @IsNumber()
  @Min(0)
  @IsOptional()
  unitPrice?: number;
}
