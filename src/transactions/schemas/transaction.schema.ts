import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type TransactionDocument = Transaction & Document;

export type TxType =
  | 'auto_save'
  | 'manual_save'
  | 'withdrawal'
  | 'deposit'
  | 'group_contribution'
  | 'group_payout'
  | 'streak_bonus'
  | 'referral_bonus';

@Schema({ timestamps: true })
export class Transaction {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  type: TxType;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true })
  sign: 'credit' | 'debit';

  @Prop({ required: true })
  title: string;

  @Prop()
  subtitle: string;

  @Prop()
  stellarTxHash: string;

  @Prop({ type: Types.ObjectId, refPath: 'relatedModel' })
  relatedId: Types.ObjectId;

  @Prop({ enum: ['Goal', 'Group', null] })
  relatedModel: string;

  @Prop({ default: 'USDC' })
  asset: string;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);
