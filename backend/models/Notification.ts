import mongoose, { Document, Schema, Types } from 'mongoose';

export type NotificationType =
  | 'assignment'
  | 'grade'
  | 'announcement'
  | 'enrollment'
  | 'discussion'
  | 'system';

export interface INotification extends Document {
  recipient: Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  relatedId?: string;
  link?: string;
  isRead: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, maxlength: 600 },
    type: {
      type: String,
      enum: ['assignment', 'grade', 'announcement', 'enrollment', 'discussion', 'system'],
      default: 'system',
    },
    relatedId: { type: String },
    link: { type: String },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
