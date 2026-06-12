import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateGoalDto {
  @IsString()
  title: string;

  @IsIn(['travel', 'home', 'vehicle', 'education', 'emergency', 'other'])
  category: string;

  @IsString()
  icon: string;

  @IsIn(['pur', 'gold', 'em', 'blue'])
  tint: string;

  @IsNumber()
  @Min(1)
  targetAmount: number;

  @IsDateString()
  targetDate: string;

  @IsBoolean()
  locked: boolean;

  @IsOptional()
  @IsNumber()
  autoSaveAmount?: number;

  @IsOptional()
  @IsString()
  autoSaveFrequency?: string;

  @IsOptional()
  @IsIn(['USDC', 'USDT', 'PYUSD'])
  heldInAsset?: string;

  @IsOptional()
  @IsString()
  linkedBankAccount?: string;
}
