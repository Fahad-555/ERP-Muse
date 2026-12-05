import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSizeDto {
  @IsString()
  @IsNotEmpty()
  sizeName: string;

  @IsInt()
  @IsOptional()
  sortOrder?: number;
}
