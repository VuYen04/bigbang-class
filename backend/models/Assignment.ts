import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAssignmentAttachment {
  name: string;
  url: string;
  fileType: string;
  size: number;
}

export interface IAssignment extends Document {
  course: Types.ObjectId;
  title: string;
  description: string;
  attachments: IAssignmentAttachment[];
  openDate?: Date;
  dueDate: Date;
  maxScore: number;
  allowLateSubmission: boolean;
  status: 'Draft' | 'Published' | 'Closed';
  createdAt: Date;
  updatedAt: Date;
}

const assignmentSchema = new Schema<IAssignment>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 5000 },
    attachments: {
      type: [
        {
          name: { type: String, required: true },
          url: { type: String, required: true },
          fileType: { type: String, default: 'file' },
          size: { type: Number, default: 0 },
        },
      ],
      default: [],
    },
    openDate: { type: Date },
    dueDate: { type: Date, required: true, index: true },
    maxScore: { type: Number, required: true, default: 100, min: 1, max: 1000 },
    allowLateSubmission: { type: Boolean, default: true },
    status: { type: String, enum: ['Draft', 'Published', 'Closed'], default: 'Published', index: true },
  },
  { timestamps: true },
);

export const Assignment = mongoose.model<IAssignment>('Assignment', assignmentSchema);
