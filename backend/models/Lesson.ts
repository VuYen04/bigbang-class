import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMaterialItem {
  _id?: Types.ObjectId;
  name: string;
  url: string;
  fileType: string;
  size: number;
  sourceType: 'upload' | 'external' | 'youtube';
}

export interface ILesson extends Document {
  course: Types.ObjectId;
  chapter: Types.ObjectId;
  title: string;
  description: string;
  content: string;
  videoUrl: string;
  materials: IMaterialItem[];
  duration: number; // minutes
  order: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const materialSchema = new Schema<IMaterialItem>(
  {
    name: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    fileType: { type: String, default: 'link' },
    size: { type: Number, default: 0 },
    sourceType: { type: String, enum: ['upload', 'external', 'youtube'], default: 'upload' },
  },
  { _id: true },
);

const lessonSchema = new Schema<ILesson>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    chapter: { type: Schema.Types.ObjectId, ref: 'Chapter', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', maxlength: 1000 },
    content: { type: String, default: '' },
    videoUrl: { type: String, default: '' },
    materials: { type: [materialSchema], default: [] },
    duration: { type: Number, default: 15, min: 1 },
    order: { type: Number, required: true, default: 1, min: 1 },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

lessonSchema.index({ chapter: 1, order: 1 });

export const Lesson = mongoose.model<ILesson>('Lesson', lessonSchema);
