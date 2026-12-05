import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateColorDto {
  @IsString()
  @IsNotEmpty()
  colorName: string;

  @IsString()
  @IsOptional()
  hexCode?: string;
}
