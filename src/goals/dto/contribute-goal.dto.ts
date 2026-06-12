import { IsIn, IsNumber, IsOptional, Min } from 'class-validator';

export class ContributeGoalDto {
  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsOptional()
  @IsIn(['manual', 'auto'])
  source?: 'manual' | 'auto';
}
