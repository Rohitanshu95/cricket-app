import {
  advanceInningsOrComplete,
  correctDelivery,
  getMatchScorecard,
  recordDelivery,
  undoLastDelivery,
} from '../services/scoringEngine.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const postDelivery = asyncHandler(async (req, res) => {
  const result = await recordDelivery(req.params.id, req.body, req.user);
  res.status(201).json(new ApiResponse(201, result, 'Delivery recorded'));
});

export const patchDelivery = asyncHandler(async (req, res) => {
  const { reason, ...updates } = req.body;
  const scorecard = await correctDelivery(
    req.params.id,
    req.params.deliveryId,
    updates,
    reason,
    req.user
  );
  res.status(200).json(new ApiResponse(200, { scorecard }, 'Delivery corrected'));
});

export const nextInnings = asyncHandler(async (req, res) => {
  const scorecard = await advanceInningsOrComplete(req.params.id, req.body);
  res.status(200).json(new ApiResponse(200, { scorecard }, 'Match innings updated'));
});

export const fetchScorecard = asyncHandler(async (req, res) => {
  const scorecard = await getMatchScorecard(req.params.id);
  res.status(200).json(new ApiResponse(200, { scorecard }));
});

export const deleteLastDelivery = asyncHandler(async (req, res) => {
  const scorecard = await undoLastDelivery(req.params.id, req.user);
  res.status(200).json(new ApiResponse(200, { scorecard }, 'Last delivery undone'));
});
