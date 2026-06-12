import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class DepositDto {
  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsIn(['USDC', 'USDT', 'PYUSD'])
  asset: string;

  @IsOptional()
  @IsString()
  memo?: string;
}
