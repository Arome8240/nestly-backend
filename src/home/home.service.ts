import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Goal, GoalDocument } from '../goals/schemas/goal.schema';
import { Transaction, TransactionDocument } from '../transactions/schemas/transaction.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { StellarService } from '../stellar/stellar.service';

@Injectable()
export class HomeService {
  constructor(
    @InjectModel(Goal.name) private goalModel: Model<GoalDocument>,
    @InjectModel(Transaction.name) private txModel: Model<TransactionDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private stellarService: StellarService,
  ) {}

  async getSummary(userId: string) {
    const uid = new Types.ObjectId(userId);

    const [user, goals, recentTxs, balances] = await Promise.all([
      this.userModel.findById(uid).select('-stellarSecretKey -biometricToken -refreshTokens').exec(),
      this.goalModel.find({ userId: uid, status: 'active' }).exec(),
      this.txModel.find({ userId: uid }).sort({ createdAt: -1 }).limit(4).exec(),
      this.stellarService.getBalances(
        (await this.userModel.findById(uid).select('stellarPublicKey').exec())?.stellarPublicKey ?? '',
      ),
    ]);

    const totalWallet = balances.reduce((s, b) => s + parseFloat(b.balance), 0);
    const lockedGoalsTotal = goals.filter((g) => g.locked).reduce((s, g) => s + g.currentAmount, 0);
    const flexibleGoalsTotal = goals.filter((g) => !g.locked).reduce((s, g) => s + g.currentAmount, 0);
    const totalSavings = lockedGoalsTotal + flexibleGoalsTotal;

    const monthlySparkline = await this.getMonthlySparkline(uid);
    const thisMonthSaved = monthlySparkline[monthlySparkline.length - 1] ?? 0;

    const enrichedGoals = goals.map((g) => {
      const progress = g.targetAmount > 0 ? g.currentAmount / g.targetAmount : 0;
      const daysLeft = Math.max(
        0,
        Math.ceil((g.targetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
      );
      return { ...g.toObject(), progress: Math.min(progress, 1), daysLeft };
    });

    return {
      balance: {
        total: totalSavings,
        locked: lockedGoalsTotal,
        flexible: flexibleGoalsTotal,
        wallet: totalWallet,
      },
      streak: {
        weeks: user?.streakWeeks ?? 0,
        tier: user?.tier ?? 'Starter',
      },
      trend: {
        thisMonth: thisMonthSaved,
        sparkline: monthlySparkline,
      },
      goals: enrichedGoals,
      recentTransactions: recentTxs,
    };
  }

  private async getMonthlySparkline(userId: Types.ObjectId): Promise<number[]> {
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    twelveMonthsAgo.setHours(0, 0, 0, 0);

    const txs = await this.txModel
      .find({
        userId,
        sign: 'credit',
        createdAt: { $gte: twelveMonthsAgo },
      })
      .exec();

    const monthly = new Array(12).fill(0);
    const now = new Date();

    for (const tx of txs) {
      const d = new Date(tx['createdAt']);
      const monthsAgo =
        (now.getFullYear() - d.getFullYear()) * 12 +
        (now.getMonth() - d.getMonth());
      const idx = 11 - monthsAgo;
      if (idx >= 0 && idx < 12) {
        monthly[idx] += tx.amount;
      }
    }

    return monthly;
  }
}
