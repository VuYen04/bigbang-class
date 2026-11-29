import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISubmissionFile {
  name: string;
  url: string;
  fileType: string;
  size: number;
}

export interface ISubmission extends Document {
  assignment: Types.ObjectId;
  student: Types.ObjectId;
  content: string;
  files: ISubmissionFile[];
  submittedAt: Date;
  status: 'Submitted' | 'Late' | 'Graded' | 'Returned';
  score?: number;
  feedback: string;
  gradedBy?: Types.ObjectId;
  gradedAt?: Date;
  attemptNumber: number;
}

const submissionSchema = new Schema<ISubmission>(
  {
    assignment: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true, index: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    content: { type: String, default: '', maxlength: 10000 },
    files: {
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
    submittedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['Submitted', 'Late', 'Graded', 'Returned'], default: 'Submitted', index: true },
    score: { type: Number, min: 0 },
    feedback: { type: String, default: '', maxlength: 3000 },
    gradedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    gradedAt: { type: Date },
    attemptNumber: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true },
);

submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

export const Submission = mongoose.model<ISubmission>('Submission', submissionSchema);
