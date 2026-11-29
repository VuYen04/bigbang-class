import mongoose, { Document, Schema, Types } from 'mongoose';

export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CourseStatus = 'Draft' | 'Published' | 'Archived';

export interface ICourse extends Document {
  title: string;
  slug: string;
  description: string;
  thumbnail: string;
  category: Types.ObjectId;
  teacher: Types.ObjectId;
  level: CourseLevel;
  objectives: string[];
  requirements: string[];
  status: CourseStatus;
  startDate?: Date;
  endDate?: Date;
  maxStudents: number;
  estimatedDuration: string;
  meetingUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const courseSchema = new Schema<ICourse>(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, required: true, maxlength: 3000 },
    thumbnail: { type: String, default: '' },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner', index: true },
    objectives: { type: [String], default: [] },
    requirements: { type: [String], default: [] },
    status: { type: String, enum: ['Draft', 'Published', 'Archived'], default: 'Draft', index: true },
    startDate: { type: Date },
    endDate: { type: Date },
    maxStudents: { type: Number, default: 200, min: 1, max: 5000 },
    estimatedDuration: { type: String, default: '6 weeks' },
    meetingUrl: { type: String, default: '' },
  },
  { timestamps: true },
);

courseSchema.index({ title: 'text', description: 'text' });

export const Course = mongoose.model<ICourse>('Course', courseSchema);
