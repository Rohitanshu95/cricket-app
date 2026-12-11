import mongoose from 'mongoose';

const deliverySchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      index: true,
    },
    inningsId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Innings',
      required: true,
      index: true,
    },
    inningsNumber: {
      type: Number,
      enum: [1, 2],
      required: true,
    },
    overNumber: { type: Number, required: true, min: 0 },
    ballInOver: { type: Number, required: true, min: 1 },
    batsmanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      default: null,
    },
    batsmanName: { type: String, required: true, trim: true },
    nonStrikerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      default: null,
    },
    nonStrikerName: { type: String, default: '', trim: true },
    bowlerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      default: null,
    },
    bowlerName: { type: String, required: true, trim: true },
    runsOffBat: { type: Number, default: 0, min: 0, max: 6 },
    extraType: {
      type: String,
      enum: ['none', 'wide', 'no-ball', 'bye', 'leg-bye'],
      default: 'none',
    },
    extraRuns: { type: Number, default: 0, min: 0 },
    totalRunsOnBall: { type: Number, default: 0, min: 0 },
    isLegalDelivery: { type: Boolean, default: true },
    isWicket: { type: Boolean, default: false },
    wicketType: {
      type: String,
      enum: ['', 'Bowled', 'Caught', 'LBW', 'Run Out', 'Stumped', 'Hit Wicket'],
      default: '',
    },
    dismissedPlayerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player',
      default: null,
    },
    dismissedPlayerName: { type: String, default: '', trim: true },
    bowlerCredited: { type: Boolean, default: false },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export const Delivery = mongoose.model('Delivery', deliverySchema);
