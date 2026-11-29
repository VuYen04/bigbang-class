import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IUserSetting extends Document {
  user: Types.ObjectId;
  theme: 'light' | 'dark';
  notificationPreferences: {
    assignments: boolean;
    grades: boolean;
    announcements: boolean;
    discussions: boolean;
  };
  language: 'en' | 'vi';
  updatedAt: Date;
}

const userSettingSchema = new Schema<IUserSetting>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    notificationPreferences: {
      assignments: { type: Boolean, default: true },
      grades: { type: Boolean, default: true },
      announcements: { type: Boolean, default: true },
      discussions: { type: Boolean, default: true },
    },
    language: { type: String, enum: ['en', 'vi'], default: 'vi' },
  },
  { timestamps: true },
);

export const UserSetting = mongoose.model<IUserSetting>('UserSetting', userSettingSchema);
