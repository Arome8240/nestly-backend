import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type GoalContributionDocument = GoalContribution & Document;

@Schema({ timestamps: true })
export class GoalContribution {
  @Prop({ type: Types.ObjectId, ref: 'Goal', required: true })
  goalId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  amount: number;

  @Prop()
  stellarTxHash: string;

  @Prop({ default: 'manual' })
  source: 'manual' | 'auto';
}

export const GoalContributionSchema =
  SchemaFactory.createForClass(GoalContribution);
