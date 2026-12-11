import mongoose from 'mongoose';

const inningsSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      index: true,
    },
    inningsNumber: {
      type: Number,
      enum: [1, 2],
      required: true,
    },
    battingTeamName: {
      type: String,
      required: true,
      trim: true,
    },
    bowlingTeamName: {
      type: String,
      required: true,
      trim: true,
    },
    totalRuns: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    legalBalls: { type: Number, default: 0 },
    extras: {
      wides: { type: Number, default: 0 },
      noBalls: { type: Number, default: 0 },
      byes: { type: Number, default: 0 },
      legByes: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    isCompleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

inningsSchema.index({ matchId: 1, inningsNumber: 1 }, { unique: true });

export const Innings = mongoose.model('Innings', inningsSchema);
