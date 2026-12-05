import { IsInt, IsNotEmpty, IsOptional } from 'class-validator';

export class UpdateArticleMatrixDto {
  @IsOptional()
  @IsInt()
  articleId?: number;

  @IsOptional()
  @IsInt()
  colorId?: number;

  @IsOptional()
  @IsInt()
  sizeId?: number;
}
