import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Goal, GoalDocument } from '../goals/schemas/goal.schema';

@Injectable()
export class SavingsService {
  constructor(
    @InjectModel(Goal.name) private goalModel: Model<GoalDocument>,
  ) {}

  async getSummary(userId: string) {
    const goals = await this.goalModel
      .find({ userId: new Types.ObjectId(userId), status: 'active' })
      .exec();

    const total = goals.reduce((s, g) => s + g.currentAmount, 0);
    const locked = goals
      .filter((g) => g.locked)
      .reduce((s, g) => s + g.currentAmount, 0);
    const flexible = total - locked;

    const groupCount = 0;
    const lockedCount = goals.filter((g) => g.locked).length;
    const flexibleCount = goals.filter((g) => !g.locked).length;

    const featuredVault = goals
      .filter((g) => g.locked)
      .sort((a, b) => b.currentAmount - a.currentAmount)[0];

    return {
      totalSavings: total,
      locked,
      flexible,
      activeGoalCount: goals.length,
      lockedCount,
      flexibleCount,
      groupCount,
      featuredVault: featuredVault
        ? {
            title: featuredVault.title,
            amount: featuredVault.currentAmount,
            unlockDate: featuredVault.targetDate,
            progress: featuredVault.targetAmount > 0
              ? featuredVault.currentAmount / featuredVault.targetAmount
              : 0,
          }
        : null,
    };
  }
}
