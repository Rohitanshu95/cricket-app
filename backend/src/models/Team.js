import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    seriesId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Series',
      required: true,
      index: true,
    },
    teamName: {
      type: String,
      enum: ['Team A', 'Team B'],
      required: true,
    },
    displayName: {
      type: String,
      trim: true,
      default: function () {
        return this.teamName;
      },
    },
    players: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Player',
      },
    ],
    captainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      default: null,
    },
    isLocked: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

teamSchema.index({ seriesId: 1, teamName: 1 }, { unique: true });

export const Team = mongoose.model('Team', teamSchema);
