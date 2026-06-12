import { IsIn, IsNumber, IsString, Min } from 'class-validator';

export class WithdrawDto {
  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsIn(['USDC', 'USDT', 'PYUSD'])
  asset: string;

  @IsString()
  destinationAddress: string;
}
