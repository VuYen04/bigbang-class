import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ICourseAnnouncement extends Document {
  course: Types.ObjectId;
  teacher: Types.ObjectId;
  title: string;
  content: string;
  relatedLesson?: Types.ObjectId;
  relatedAssignment?: Types.ObjectId;
  meetingUrl?: string;
  scheduledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const courseAnnouncementSchema = new Schema<ICourseAnnouncement>(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    content: { type: String, required: true, maxlength: 3000 },
    relatedLesson: { type: Schema.Types.ObjectId, ref: 'Lesson' },
    relatedAssignment: { type: Schema.Types.ObjectId, ref: 'Assignment' },
    meetingUrl: { type: String, default: '' },
    scheduledAt: { type: Date },
  },
  { timestamps: true },
);

export const CourseAnnouncement = mongoose.model<ICourseAnnouncement>(
  'CourseAnnouncement',
  courseAnnouncementSchema,
);
