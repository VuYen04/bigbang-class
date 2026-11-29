import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISystemConfig extends Document {
  key: string;
  allowTeacherSelfRegister: boolean;
  maintenanceMode: boolean;
  maxUploadSizeMb: number;
  platformNotice: string;
  updatedBy?: Types.ObjectId;
  updatedAt: Date;
}

const systemConfigSchema = new Schema<ISystemConfig>(
  {
    key: { type: String, default: 'global', unique: true },
    allowTeacherSelfRegister: { type: Boolean, default: false },
    maintenanceMode: { type: Boolean, default: false },
    maxUploadSizeMb: { type: Number, default: 25, min: 1, max: 100 },
    platformNotice: { type: String, default: '' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

export const SystemConfig = mongoose.model<ISystemConfig>('SystemConfig', systemConfigSchema);
