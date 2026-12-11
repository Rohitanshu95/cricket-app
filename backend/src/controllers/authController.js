import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticatePlayer, authenticateStaff } from '../services/authService.js';

export const login = asyncHandler(async (req, res) => {
  const { loginType = 'player', playerName, username, password } = req.body;

  const result =
    loginType === 'staff'
      ? await authenticateStaff({ username, password })
      : await authenticatePlayer({ playerName: playerName || username, password });

  res.status(200).json(new ApiResponse(200, result, 'Login successful'));
});

export const logout = asyncHandler(async (_req, res) => {
  res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, { user: req.user }, 'Session active'));
});
