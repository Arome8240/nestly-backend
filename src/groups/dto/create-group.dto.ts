import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateGroupDto {
  @IsString()
  name: string;

  @IsIn(['rotating', 'joint'])
  type: 'rotating' | 'joint';

  @IsOptional()
  @IsNumber()
  @Min(1)
  poolTarget?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  totalRounds?: number;

  @IsOptional()
  @IsIn(['USDC', 'USDT', 'PYUSD'])
  asset?: string;
}

export class ContributeGroupDto {
  @IsNumber()
  @Min(0.01)
  amount: number;
}

export class InviteMemberDto {
  @IsString()
  userId: string;

  @IsString()
  name: string;
}
