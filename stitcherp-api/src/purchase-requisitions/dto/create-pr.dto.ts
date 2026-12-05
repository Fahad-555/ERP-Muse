import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreatePrDto {
  @IsInt()
  @IsNotEmpty()
  programId: number;

  @IsString()
  @IsOptional()
  requestedBy?: string;

  @IsDateString()
  @IsNotEmpty()
  requestDate: string;
}
