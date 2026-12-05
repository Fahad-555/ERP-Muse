import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateSizeDto {
  @IsOptional()
  @IsString()
  sizeName?: string;

  @IsOptional()
  @IsInt()
  @IsOptional()
  sortOrder?: number;
}
