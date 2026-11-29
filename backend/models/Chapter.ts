import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IChapter extends Document {
  course: Types.ObjectId;
  title: string;
  description: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const chapterSchema = new Schema<IChapter>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, default: '', maxlength: 1000 },
    order: { type: Number, required: true, default: 1, min: 1 },
  },
  { timestamps: true },
);

chapterSchema.index({ course: 1, order: 1 });

export const Chapter = mongoose.model<IChapter>('Chapter', chapterSchema);
