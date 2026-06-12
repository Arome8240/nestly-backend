import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Goal, GoalDocument } from './schemas/goal.schema';
import {
  GoalContribution,
  GoalContributionDocument,
} from './schemas/goal-contribution.schema';
import { Transaction, TransactionDocument } from '../transactions/schemas/transaction.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { CreateGoalDto } from './dto/create-goal.dto';
import { ContributeGoalDto } from './dto/contribute-goal.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { UsersService } from '../users/users.service';
import { StellarService } from '../stellar/stellar.service';

@Injectable()
export class GoalsService {
  constructor(
    @InjectModel(Goal.name) private goalModel: Model<GoalDocument>,
    @InjectModel(GoalContribution.name)
    private contributionModel: Model<GoalContributionDocument>,
    @InjectModel(Transaction.name)
    private txModel: Model<TransactionDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private notifService: NotificationsService,
    private usersService: UsersService,
    private stellarService: StellarService,
  ) {}

  async findAll(userId: string) {
    const goals = await this.goalModel
      .find({ userId: new Types.ObjectId(userId) })
      .exec();

    return goals.map((g) => this.enrichGoal(g));
  }

  async findOne(id: string, userId: string) {
    const goal = await this.goalModel.findById(id).exec();
    if (!goal) throw new NotFoundException('Goal not found');
    if (goal.userId.toString() !== userId) throw new ForbiddenException();

    const contributions = await this.getWeeklyContributions(id);
    return { ...this.enrichGoal(goal), contributions };
  }

  async create(userId: string, dto: CreateGoalDto) {
    const goal = await this.goalModel.create({
      userId: new Types.ObjectId(userId),
      ...(dto as any),
    });
    return this.enrichGoal(goal);
  }

  async update(id: string, userId: string, dto: Partial<CreateGoalDto>) {
    const goal = await this.goalModel.findById(id).exec();
    if (!goal) throw new NotFoundException('Goal not found');
    if (goal.userId.toString() !== userId) throw new ForbiddenException();

    Object.assign(goal, dto);
    await goal.save();
    return this.enrichGoal(goal);
  }

  async remove(id: string, userId: string) {
    const goal = await this.goalModel.findById(id).exec();
    if (!goal) throw new NotFoundException('Goal not found');
    if (goal.userId.toString() !== userId) throw new ForbiddenException();
    await goal.deleteOne();
    return { message: 'Goal deleted' };
  }

  async contribute(id: string, userId: string, dto: ContributeGoalDto) {
    const goal = await this.goalModel.findById(id).exec();
    if (!goal) throw new NotFoundException('Goal not found');
    if (goal.userId.toString() !== userId) throw new ForbiddenException();

    // Execute Stellar payment to the goal's escrow (user sends to themselves as a tagged payment)
    let stellarTxHash: string | undefined;
    const user = await this.userModel.findById(userId).select('stellarSecretKey stellarPublicKey').exec();
    if (user?.stellarSecretKey) {
      try {
        stellarTxHash = await this.stellarService.sendPayment(
          user.stellarSecretKey,
          user.stellarPublicKey,
          goal.heldInAsset ?? 'USDC',
          dto.amount.toFixed(7),
          `goal:${goal._id}`,
        );
      } catch {
        // Non-blocking: DB record is the source of truth if Stellar fails
      }
    }

    goal.currentAmount += dto.amount;
    const completed = goal.currentAmount >= goal.targetAmount;
    if (completed) goal.status = 'completed';
    await goal.save();

    await this.contributionModel.create({
      goalId: goal._id,
      userId: new Types.ObjectId(userId),
      amount: dto.amount,
      source: dto.source ?? 'manual',
      stellarTxHash,
    });

    await this.txModel.create({
      userId: new Types.ObjectId(userId),
      type: dto.source === 'auto' ? 'auto_save' : 'manual_save',
      amount: dto.amount,
      sign: 'credit',
      title: `${goal.title} · contribution`,
      subtitle: `${goal.title} goal`,
      relatedId: goal._id,
      relatedModel: 'Goal',
      asset: goal.heldInAsset,
      stellarTxHash,
    });

    const streakBefore = (await this.userModel.findById(userId).select('streakWeeks').exec())?.streakWeeks ?? 0;
    await this.usersService.updateStreak(userId);
    const streakAfter = (await this.userModel.findById(userId).select('streakWeeks').exec())?.streakWeeks ?? 0;

    // Award streak bonus at 4w, 8w, 12w, 26w, 52w milestones
    const STREAK_MILESTONES = [4, 8, 12, 26, 52];
    if (streakAfter > streakBefore && STREAK_MILESTONES.includes(streakAfter)) {
      const bonusAmount = streakAfter >= 26 ? 25 : streakAfter >= 12 ? 15 : 12;
      await this.txModel.create({
        userId: new Types.ObjectId(userId),
        type: 'streak_bonus',
        amount: bonusAmount,
        sign: 'credit',
        title: `Streak bonus`,
        subtitle: `${streakAfter}-week streak reward`,
        asset: 'USDC',
      });
      await this.notifService.create(userId, {
        title: `You hit a ${streakAfter}-week streak 🔥`,
        body: `You earned a $${bonusAmount} streak bonus.`,
        icon: 'flame-outline',
        iconBg: '#F6EED9',
        iconColor: '#C9A961',
        type: 'streak_bonus',
      });
    }

    if (completed) {
      await this.usersService.incrementGoalsHit(userId);
      await this.notifService.create(userId, {
        title: `Goal complete! 🎉`,
        body: `You hit your "${goal.title}" target.`,
        icon: 'checkmark-circle-outline',
        iconBg: '#DCF0E5',
        iconColor: '#0B5D3E',
        type: 'goal_complete',
        relatedId: goal._id as Types.ObjectId,
      });
    }

    return this.enrichGoal(goal);
  }

  async getWeeklyContributions(goalId: string) {
    const sixWeeksAgo = new Date();
    sixWeeksAgo.setDate(sixWeeksAgo.getDate() - 42);

    const contribs = await this.contributionModel
      .find({
        goalId: new Types.ObjectId(goalId),
        createdAt: { $gte: sixWeeksAgo },
      })
      .sort({ createdAt: 1 })
      .exec();

    const weeks: Record<string, number> = {};
    for (const c of contribs) {
      const d = new Date(c['createdAt']);
      const weekStart = new Date(d);
      weekStart.setDate(d.getDate() - d.getDay());
      const key = `W${Math.ceil((d.getDate()) / 7)}`;
      weeks[key] = (weeks[key] ?? 0) + c.amount;
    }

    return Object.entries(weeks).map(([label, value]) => ({ label, value }));
  }

  private enrichGoal(goal: GoalDocument) {
    const progress =
      goal.targetAmount > 0 ? goal.currentAmount / goal.targetAmount : 0;
    const now = new Date();
    const daysLeft = Math.max(
      0,
      Math.ceil(
        (goal.targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
      ),
    );
    return {
      ...goal.toObject(),
      progress: Math.min(progress, 1),
      daysLeft,
    };
  }
}
