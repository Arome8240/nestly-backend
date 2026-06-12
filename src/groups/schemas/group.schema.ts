import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type GroupDocument = Group & Document;

export class GroupMember {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ default: false })
  paid: boolean;

  @Prop({ default: 0 })
  owes: number;

  @Prop({ default: false })
  isNext: boolean;

  @Prop({ default: 0 })
  payoutOrder: number;
}

@Schema({ timestamps: true })
export class Group {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  creatorId: Types.ObjectId;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  type: 'rotating' | 'joint';

  @Prop({ default: 0 })
  poolAmount: number;

  @Prop()
  poolTarget: number;

  @Prop({ default: 1 })
  currentRound: number;

  @Prop()
  totalRounds: number;

  @Prop()
  nextPayoutDate: Date;

  @Prop({ default: 'active' })
  status: 'active' | 'completed' | 'paused';

  @Prop({ type: [GroupMember], default: [] })
  members: GroupMember[];

  @Prop({ default: 'USDC' })
  asset: string;
}

export const GroupSchema = SchemaFactory.createForClass(Group);
