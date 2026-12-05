import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateColorDto {
  @IsOptional()
  @IsString()
  colorName?: string;

  @IsOptional()
  @IsString()
  @IsOptional()
  hexCode?: string;
}
