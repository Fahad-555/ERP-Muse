import { IsOptional, IsString } from 'class-validator';

export class TransitionDto {
  @IsString()
  @IsOptional()
  remarks?: string;
}
