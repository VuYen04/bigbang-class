import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IComment extends Document {
  discussion: Types.ObjectId;
  author: Types.ObjectId;
  content: string;
  parentComment?: Types.ObjectId;
  likes: Types.ObjectId[];
  reports: { user: Types.ObjectId; reason: string; createdAt: Date }[];
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    discussion: { type: Schema.Types.ObjectId, ref: 'Discussion', required: true, index: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, maxlength: 3000 },
    parentComment: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },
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
  },
  { timestamps: true },
);

export const Comment = mongoose.model<IComment>('Comment', commentSchema);
