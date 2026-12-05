import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateArticleDto {
  @IsString()
  @IsNotEmpty()
  articleName: string;

  @IsString()
  @IsOptional()
  articleCode?: string;

  @IsString()
  @IsOptional()
  category?: string;
}
