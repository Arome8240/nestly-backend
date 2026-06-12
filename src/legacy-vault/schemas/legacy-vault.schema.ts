import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LegacyVaultDocument = LegacyVault & Document;

export type Relation =
  | 'Partner'
  | 'Child'
  | 'Parent'
  | 'Sibling'
  | 'Friend'
  | 'Charity';

export type Cadence = '3 months' | '6 months' | '12 months';

export class Beneficiary {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  relation: Relation;

  @Prop({ default: 0 })
  avatarIdx: number;

  @Prop({ required: true })
  pct: number;

  @Prop()
  color: string;
}

@Schema({ timestamps: true })
export class LegacyVault {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  userId: Types.ObjectId;

  @Prop({ default: 'draft' })
  status: 'draft' | 'active';

  @Prop({ default: 0 })
  amount: number;

  @Prop()
  lastCheckIn: Date;

  @Prop({ default: '6 months' })
  cadence: Cadence;

  @Prop([String])
  trustees: string[];

  @Prop({ type: [Beneficiary], default: [] })
  beneficiaries: Beneficiary[];
}

export const LegacyVaultSchema = SchemaFactory.createForClass(LegacyVault);
