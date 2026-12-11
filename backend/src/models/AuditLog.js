import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    entityType: {
      type: String,
      enum: ['Delivery', 'Match', 'Innings'],
      required: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      index: true,
    },
    action: { type: String, required: true },
    originalValue: { type: mongoose.Schema.Types.Mixed, required: true },
    updatedValue: { type: mongoose.Schema.Types.Mixed, required: true },
    modifiedBy: {
      userId: { type: String, default: '' },
      displayName: { type: String, default: 'Scorer' },
      role: { type: String, default: '' },
    },
    reason: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
