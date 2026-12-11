import mongoose from 'mongoose';

const seriesParticipantSchema = new mongoose.Schema(
  {
    seriesId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Series',
      required: true,
      index: true,
    },
    playerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      required: true,
    },
    assignedTeam: {
      type: String,
      enum: ['Team A', 'Team B', null],
      default: null,
    },
    rating: {
      type: Number,
      default: 50,
      min: 1,
      max: 100,
    },
  },
  { timestamps: true }
);

seriesParticipantSchema.index({ seriesId: 1, playerId: 1 }, { unique: true });

export const SeriesParticipant = mongoose.model('SeriesParticipant', seriesParticipantSchema);
