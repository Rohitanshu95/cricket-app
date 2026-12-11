import mongoose from 'mongoose';
import { SERIES_STATUS } from '../constants/index.js';

const seriesSchema = new mongoose.Schema(
  {
    seriesCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    seriesName: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      default: null,
    },
    matchFormat: {
      type: String,
      default: 'T20',
      trim: true,
    },
    defaultOvers: {
      type: Number,
      default: 20,
      min: 1,
    },
    status: {
      type: String,
      enum: Object.values(SERIES_STATUS),
      default: SERIES_STATUS.UPCOMING,
      index: true,
    },
    teamsLocked: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export const Series = mongoose.model('Series', seriesSchema);
