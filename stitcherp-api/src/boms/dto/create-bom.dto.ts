import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateBomDto {
  @IsInt()
  @IsNotEmpty()
  programId: number;

  @IsInt()
  @IsOptional()
  articleId?: number;

  @IsString()
  @IsOptional()
  versionLabel?: string;
}
