import { Types } from 'mongoose';
import { ActivityLog } from '../models/ActivityLog';

export async function logActivity(input: {
  user: string | Types.ObjectId;
  action: string;
  description: string;
  targetType: string;
  targetId?: string;
}) {
  try {
    await ActivityLog.create({
      user: input.user,
      action: input.action,
      description: input.description,
      targetType: input.targetType,
      targetId: input.targetId,
    });
  } catch (err) {
    console.error('[ActivityLog]', err);
  }
}
