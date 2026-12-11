import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['Match Schedule', 'Series', 'Team Division', 'Result', 'General'],
      default: 'General',
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      displayName: { type: String, default: 'KSC Admin' },
      userId: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

export const Announcement = mongoose.model('Announcement', announcementSchema);
