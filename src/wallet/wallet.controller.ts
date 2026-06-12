import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { WalletService } from './wallet.service';
import { WithdrawDto } from './dto/withdraw.dto';
import { DepositDto } from './dto/deposit.dto';

@ApiTags('wallet')
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
  constructor(private readonly service: WalletService) {}

  @Get()
  @ApiOperation({ summary: 'Get wallet balance and holdings' })
  getWallet(@CurrentUser() user: any) {
    return this.service.getWallet(user._id.toString());
  }

  @Get('address')
  @ApiOperation({ summary: 'Get Stellar public key (wallet address)' })
  getAddress(@CurrentUser() user: any) {
    return this.service.getAddress(user._id.toString());
  }

  @Post('deposit')
  @ApiOperation({ summary: 'Record an inbound deposit' })
  deposit(@CurrentUser() user: any, @Body() dto: DepositDto) {
    return this.service.deposit(user._id.toString(), dto.amount, dto.asset, dto.memo);
  }

  @Post('withdraw')
  @ApiOperation({ summary: 'Withdraw stablecoin to external address' })
  withdraw(@CurrentUser() user: any, @Body() dto: WithdrawDto) {
    return this.service.withdraw(
      user._id.toString(),
      dto.amount,
      dto.asset,
      dto.destinationAddress,
    );
  }
}
