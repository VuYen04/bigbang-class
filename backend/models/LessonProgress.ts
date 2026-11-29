import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ILessonProgress extends Document {
  student: Types.ObjectId;
  course: Types.ObjectId;
  lesson: Types.ObjectId;
  isCompleted: boolean;
  completedAt?: Date;
  lastViewedAt: Date;
  notes: string;
}

const lessonProgressSchema = new Schema<ILessonProgress>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lesson: { type: Schema.Types.ObjectId, ref: 'Lesson', required: true, index: true },
    isCompleted: { type: Boolean, default: false },
    completedAt: { type: Date },
    lastViewedAt: { type: Date, default: Date.now },
    notes: { type: String, default: '', maxlength: 5000 },
  },
  { timestamps: true },
);

lessonProgressSchema.index({ student: 1, lesson: 1 }, { unique: true });

export const LessonProgress = mongoose.model<ILessonProgress>('LessonProgress', lessonProgressSchema);
