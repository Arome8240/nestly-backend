import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Transaction, TransactionDocument } from '../transactions/schemas/transaction.schema';
import { StellarService } from '../stellar/stellar.service';

@Injectable()
export class WalletService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Transaction.name) private txModel: Model<TransactionDocument>,
    private stellarService: StellarService,
  ) {}

  async getWallet(userId: string) {
    const user = await this.userModel.findById(userId).exec();
    if (!user) throw new NotFoundException('User not found');

    const balances = await this.stellarService.getBalances(
      user.stellarPublicKey,
    );

    const totalAvailable = balances.reduce(
      (sum, b) => sum + parseFloat(b.balance),
      0,
    );

    const holdings = balances.map((b) => {
      const amount = parseFloat(b.balance);
      const share =
        totalAvailable > 0
          ? `${Math.round((amount / totalAvailable) * 100)}%`
          : '0%';
      return {
        symbol: b.asset,
        name: this.assetName(b.asset),
        share,
        amount,
        ...this.assetBranding(b.asset),
      };
    });

    return {
      availableBalance: totalAvailable,
      currency: 'USD',
      insured: true,
      holdings,
      disclaimer:
        'All balances are held in regulated USD stablecoins, redeemable 1:1.',
    };
  }

  async getAddress(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .select('stellarPublicKey')
      .exec();
    if (!user) throw new NotFoundException('User not found');
    return { address: user.stellarPublicKey };
  }

  async deposit(userId: string, amount: number, asset: string, memo?: string) {
    await this.txModel.create({
      userId: new Types.ObjectId(userId),
      type: 'deposit',
      amount,
      sign: 'credit',
      title: 'Deposit',
      subtitle: memo ?? 'External deposit',
      asset,
    });
    return { message: 'Deposit recorded', amount, asset };
  }

  async withdraw(
    userId: string,
    amount: number,
    asset: string,
    destinationAddress: string,
  ) {
    const user = await this.userModel.findById(userId).exec();
    if (!user) throw new NotFoundException('User not found');

    const txHash = await this.stellarService.sendPayment(
      user.stellarSecretKey,
      destinationAddress,
      asset,
      amount.toFixed(7),
      'Nestly withdrawal',
    );

    await this.txModel.create({
      userId: new Types.ObjectId(userId),
      type: 'withdrawal',
      amount,
      sign: 'debit',
      title: 'Withdraw to bank',
      subtitle: destinationAddress,
      stellarTxHash: txHash,
      asset,
    });

    return { txHash, amount, asset };
  }

  private assetName(code: string): string {
    return { USDC: 'USD Coin', USDT: 'Tether USD', PYUSD: 'PayPal USD' }[code] ?? code;
  }

  private assetBranding(code: string) {
    return (
      {
        USDC: { symbolBg: '#E5EEFF', symbolColor: '#2B5BD7' },
        USDT: { symbolBg: '#DCF0E5', symbolColor: '#0B5D3E' },
        PYUSD: { symbolBg: '#ECE7FF', symbolColor: '#5E4FCD' },
      }[code] ?? { symbolBg: '#F1F4F0', symbolColor: '#1B3A2F' }
    );
  }
}
