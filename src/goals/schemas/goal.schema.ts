import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type GoalDocument = Goal & Document;

export type GoalCategory =
  | 'travel'
  | 'home'
  | 'vehicle'
  | 'education'
  | 'emergency'
  | 'other';

export type GoalTint = 'pur' | 'gold' | 'em' | 'blue';

@Schema({ timestamps: true })
export class Goal {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  category: GoalCategory;

  @Prop({ required: true })
  icon: string;

  @Prop({ required: true })
  tint: GoalTint;

  @Prop({ required: true })
  targetAmount: number;

  @Prop({ default: 0 })
  currentAmount: number;

  @Prop({ required: true })
  targetDate: Date;

  @Prop({ default: false })
  locked: boolean;

  @Prop({ default: 'active' })
  status: 'active' | 'completed' | 'paused';

  @Prop()
  autoSaveAmount: number;

  @Prop({ default: 'weekly' })
  autoSaveFrequency: string;

  @Prop({ default: 'USDC' })
  heldInAsset: string;

  @Prop()
  linkedBankAccount: string;
}

export const GoalSchema = SchemaFactory.createForClass(Goal);
