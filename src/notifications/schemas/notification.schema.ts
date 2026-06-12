import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type NotificationDocument = Notification & Document;

@Schema({ timestamps: true })
export class Notification {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  body: string;

  @Prop({ required: true })
  icon: string;

  @Prop()
  iconBg: string;

  @Prop()
  iconColor: string;

  @Prop({ default: false })
  read: boolean;

  @Prop()
  type: string;

  @Prop({ type: Types.ObjectId })
  relatedId: Types.ObjectId;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
