import mongoose, { Document, Schema } from 'mongoose';

export type UserRole = 'admin' | 'teacher' | 'student';
export type UserStatus = 'active' | 'blocked';

export interface IUser extends Document {
  fullName: string;
  email: string;
  password: string;
  avatar: string;
  role: UserRole;
  status: UserStatus;
  bio: string;
  phone: string;
  lastActiveAt: Date;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  refreshTokenHashes: string[];
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    password: { type: String, required: true, select: false },
    avatar: { type: String, default: '' },
    role: { type: String, enum: ['admin', 'teacher', 'student'], default: 'student', index: true },
    status: { type: String, enum: ['active', 'blocked'], default: 'active', index: true },
    bio: { type: String, default: '', maxlength: 500 },
    phone: { type: String, default: '', maxlength: 30 },
    lastActiveAt: { type: Date, default: Date.now },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    refreshTokenHashes: { type: [String], default: [], select: false },
  },
  { timestamps: true },
);

userSchema.index({ fullName: 'text', email: 'text' });

export const User = mongoose.model<IUser>('User', userSchema);
