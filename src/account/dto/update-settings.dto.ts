import { IsBoolean, IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateSettingsDto {
  @IsOptional()
  @IsIn(['daily', 'weekly', 'monthly'])
  autoSaveSchedule?: string;

  @IsOptional()
  @IsBoolean()
  notificationsEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  biometricEnabled?: boolean;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  region?: string;
}

export class AddBankAccountDto {
  @IsString()
  bankName: string;

  @IsString()
  lastFour: string;

  @IsIn(['checking', 'savings'])
  accountType: 'checking' | 'savings';

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}
