import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument, UserTier } from './schemas/user.schema';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async getProfile(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .select('-stellarSecretKey -biometricToken -refreshTokens')
      .exec();
    if (!user) throw new NotFoundException('User not found');

    const memberSince = new Date(user['createdAt']).getFullYear().toString();

    return {
      ...user.toObject(),
      memberSince,
      tier: this.computeTier(user.streakWeeks, user.goalsHit),
    };
  }

  async update(userId: string, dto: UpdateUserDto) {
    const user = await this.userModel
      .findByIdAndUpdate(userId, dto, { new: true })
      .select('-stellarSecretKey -biometricToken -refreshTokens')
      .exec();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateStreak(userId: string): Promise<void> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) return;

    const now = new Date();
    const last = user.lastContributionDate;
    const daysSinceLast = last
      ? (now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
      : null;

    let streakWeeks = user.streakWeeks;
    if (daysSinceLast === null || daysSinceLast > 14) {
      streakWeeks = 1;
    } else if (daysSinceLast >= 7) {
      streakWeeks += 1;
    }

    const tier = this.computeTier(streakWeeks, user.goalsHit);
    await this.userModel.updateOne(
      { _id: userId },
      { streakWeeks, lastContributionDate: now, tier },
    );
  }

  async incrementGoalsHit(userId: string): Promise<void> {
    await this.userModel.updateOne({ _id: userId }, { $inc: { goalsHit: 1 } });
  }

  private computeTier(streakWeeks: number, goalsHit: number): UserTier {
    if (streakWeeks >= 52 || goalsHit >= 10) return 'Vault Keeper';
    if (streakWeeks >= 26 || goalsHit >= 5) return 'Committed';
    if (streakWeeks >= 8 || goalsHit >= 2) return 'Steady';
    return 'Starter';
  }
}
