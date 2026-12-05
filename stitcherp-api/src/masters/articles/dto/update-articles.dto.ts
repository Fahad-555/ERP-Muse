import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateArticleDto {
  @IsOptional()
  @IsString()
  articleName?: string;

  @IsOptional()
  @IsString()
  @IsOptional()
  articleCode?: string;

  @IsOptional()
  @IsString()
  @IsOptional()
  category?: string;
}
