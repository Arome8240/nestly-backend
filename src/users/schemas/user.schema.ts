import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

export type UserTier = 'Starter' | 'Steady' | 'Committed' | 'Vault Keeper';

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true })
  phone: string;

  @Prop()
  name: string;

  @Prop()
  email: string;

  @Prop({ default: 'Starter' })
  tier: UserTier;

  @Prop({ default: 0 })
  streakWeeks: number;

  @Prop()
  lastContributionDate: Date;

  @Prop({ default: 0 })
  goalsHit: number;

  @Prop()
  stellarPublicKey: string;

  @Prop()
  stellarSecretKey: string;

  @Prop({ default: 'USD' })
  currency: string;

  @Prop({ default: 'US' })
  region: string;

  @Prop({ default: 'weekly' })
  autoSaveSchedule: string;

  @Prop({ default: true })
  biometricEnabled: boolean;

  @Prop({ default: true })
  notificationsEnabled: boolean;

  @Prop()
  biometricToken: string;

  @Prop([String])
  refreshTokens: string[];
}

export const UserSchema = SchemaFactory.createForClass(User);
