import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IReportItem {
  user: Types.ObjectId;
  reason: string;
  createdAt: Date;
}

export interface IDiscussion extends Document {
  course: Types.ObjectId;
  author: Types.ObjectId;
  title: string;
  content: string;
  likes: Types.ObjectId[];
  reports: IReportItem[];
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const discussionSchema = new Schema<IDiscussion>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true, maxlength: 5000 },
    likes: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    reports: {
      type: [
        {
          user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
          reason: { type: String, required: true, maxlength: 400 },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    isPinned: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Discussion = mongoose.model<IDiscussion>('Discussion', discussionSchema);
