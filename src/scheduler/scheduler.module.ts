import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Goal, GoalSchema } from '../goals/schemas/goal.schema';
import { SchedulerService } from './scheduler.service';
import { GoalsModule } from '../goals/goals.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Goal.name, schema: GoalSchema }]),
    GoalsModule,
  ],
  providers: [SchedulerService],
})
export class SchedulerModule {}
