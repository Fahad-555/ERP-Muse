import { IsInt, IsNotEmpty, IsNumber, Min } from 'class-validator';

export class CreateSplitDto {
  @IsInt()
  @IsNotEmpty()
  vendorId: number;

  @IsNumber()
  @Min(0)
  @IsNotEmpty()
  splitQty: number;
}
