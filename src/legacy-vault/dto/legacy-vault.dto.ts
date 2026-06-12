import {
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreateLegacyVaultDto {
  @IsOptional()
  @IsIn(['3 months', '6 months', '12 months'])
  cadence?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  trustees?: string[];
}

export class AddBeneficiaryDto {
  @IsString()
  name: string;

  @IsIn(['Partner', 'Child', 'Parent', 'Sibling', 'Friend', 'Charity'])
  relation: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  pct: number;

  @IsOptional()
  @IsNumber()
  avatarIdx?: number;
}

export class UpdateBeneficiaryDto {
  @IsNumber()
  @Min(0)
  @Max(100)
  pct: number;
}
