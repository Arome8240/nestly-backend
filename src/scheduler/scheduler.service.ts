import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Goal, GoalDocument } from '../goals/schemas/goal.schema';
import { GoalsService } from '../goals/goals.service';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    @InjectModel(Goal.name) private goalModel: Model<GoalDocument>,
    private goalsService: GoalsService,
  ) {}

  @Cron(CronExpression.EVERY_WEEK)
  async runWeeklyAutoSaves() {
    this.logger.log('Running weekly auto-saves...');

    const goals = await this.goalModel
      .find({
        status: 'active',
        autoSaveAmount: { $gt: 0 },
        autoSaveFrequency: 'weekly',
      })
      .exec();

    let count = 0;
    for (const goal of goals) {
      try {
        await this.goalsService.contribute(
          goal._id.toString(),
          goal.userId.toString(),
          { amount: goal.autoSaveAmount, source: 'auto' },
        );
        count++;
      } catch (err) {
        this.logger.warn(`Auto-save failed for goal ${goal._id}: ${err}`);
      }
    }

    this.logger.log(`Auto-save complete: ${count}/${goals.length} processed`);
  }
}
