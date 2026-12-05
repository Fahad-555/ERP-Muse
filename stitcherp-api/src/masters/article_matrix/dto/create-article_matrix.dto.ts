import { IsInt, IsNotEmpty } from 'class-validator';

export class CreateArticleMatrixDto {
  @IsInt()
  @IsNotEmpty()
  articleId: number;

  @IsInt()
  @IsNotEmpty()
  colorId: number;

  @IsInt()
  @IsNotEmpty()
  sizeId: number;
}
