import mongoose from 'mongoose';
import { MATCH_STATUS, MATCH_TYPES } from '../constants/index.js';

const matchSchema = new mongoose.Schema(
  {
    matchCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    matchType: {
      type: String,
      enum: Object.values(MATCH_TYPES),
      required: true,
      index: true,
    },
    seriesId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Series',
      default: null,
      index: true,
    },
    opponentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Opponent',
      default: null,
    },
    teamAName: {
      type: String,
      default: 'KSC Team A',
      trim: true,
    },
    teamBName: {
      type: String,
      default: 'KSC Team B',
      trim: true,
    },
    teamAPlayers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Player',
      },
    ],
    teamBPlayers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Player',
      },
    ],
    externalSquadNames: [
      {
        type: String,
        trim: true,
      },
    ],
    venue: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      default: '',
      trim: true,
    },
    matchDate: {
      type: Date,
      required: true,
      index: true,
    },
    matchFormat: {
      type: String,
      default: 'T20',
      trim: true,
    },
    overs: {
      type: Number,
      default: 20,
      min: 1,
    },
    toss: {
      wonBy: { type: String, default: '' },
      decision: { type: String, enum: ['Bat', 'Bowl', ''], default: '' },
    },
    status: {
      type: String,
      enum: Object.values(MATCH_STATUS),
      default: MATCH_STATUS.UPCOMING,
      index: true,
    },
    result: {
      winner: { type: String, default: '' },
      summary: { type: String, default: '' },
      playerOfMatchId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Player',
        default: null,
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export const Match = mongoose.model('Match', matchSchema);
