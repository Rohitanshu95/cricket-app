import mongoose from 'mongoose';
import { PLAYING_ROLES } from '../constants/index.js';

const playerSchema = new mongoose.Schema(
  {
    playerCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    playerName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    profilePhotoUrl: {
      type: String,
      default: '',
    },
    profilePhotoPublicId: {
      type: String,
      default: '',
    },
    jerseyNumber: {
      type: Number,
      default: null,
    },
    playingRole: {
      type: String,
      enum: PLAYING_ROLES,
      default: 'All-rounder',
    },
    joiningDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
      index: true,
    },
    contactDetails: {
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

export const Player = mongoose.model('Player', playerSchema);
