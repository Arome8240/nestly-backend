import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BankAccountDocument = BankAccount & Document;

@Schema({ timestamps: true })
export class BankAccount {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  bankName: string;

  @Prop({ required: true })
  lastFour: string;

  @Prop({ required: true })
  accountType: 'checking' | 'savings';

  @Prop({ default: false })
  isPrimary: boolean;
}

export const BankAccountSchema = SchemaFactory.createForClass(BankAccount);
