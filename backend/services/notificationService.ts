import { Types } from 'mongoose';
import { Notification, NotificationType } from '../models/Notification';
import { emitToUser } from '../sockets/index';

export async function createAndSendNotification(input: {
  recipient: string | Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  relatedId?: string;
  link?: string;
}) {
  const doc = await Notification.create({
    recipient: input.recipient,
    title: input.title,
    message: input.message,
    type: input.type,
    relatedId: input.relatedId,
    link: input.link,
  });

  emitToUser(input.recipient.toString(), 'notification:new', {
    _id: doc._id.toString(),
    title: doc.title,
    message: doc.message,
    type: doc.type,
    relatedId: doc.relatedId,
    link: doc.link,
    isRead: doc.isRead,
    createdAt: doc.createdAt,
  });

  return doc;
}

export async function broadcastNotificationToUsers(
  recipientIds: Array<string | Types.ObjectId>,
  payload: {
    title: string;
    message: string;
    type: NotificationType;
    relatedId?: string;
    link?: string;
  },
) {
  const uniqueIds = Array.from(new Set(recipientIds.map((id) => id.toString())));
  await Promise.all(
    uniqueIds.map((id) =>
      createAndSendNotification({
        recipient: id,
        ...payload,
      }),
    ),
  );
}
