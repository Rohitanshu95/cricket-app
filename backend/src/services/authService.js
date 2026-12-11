import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ROLES } from '../constants/index.js';
import { Player } from '../models/Player.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';

let cachedCommonPasswordHash = null;

const getCommonPasswordHash = async () => {
  if (!cachedCommonPasswordHash) {
    cachedCommonPasswordHash = await bcrypt.hash(env.commonPlayerPassword, 10);
  }
  return cachedCommonPasswordHash;
};

const ROLE_KEY_MAP = {
  superadmin: ROLES.SUPER_ADMIN,
  admin: ROLES.ADMIN,
  scorer: ROLES.SCORER,
};

export const seedStaffAccounts = async () => {
  if (!env.adminAuthConfiguration) return;

  const entries = env.adminAuthConfiguration
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean);

  for (const entry of entries) {
    const [rawUsername, rawPassword] = entry.split(':');
    if (!rawUsername || !rawPassword) continue;

    const username = rawUsername.trim().toLowerCase();
    const role = ROLE_KEY_MAP[username] || ROLES.ADMIN;
    const passwordHash = await bcrypt.hash(rawPassword.trim(), 10);
    const existing = await User.findOne({ username });

    if (!existing) {
      await User.create({
        username,
        displayName: role,
        passwordHash,
        role,
        isActive: true,
      });
    } else {
      existing.passwordHash = passwordHash;
      existing.role = role;
      await existing.save();
    }
  }
};

export const signAuthToken = (payload) =>
  jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const authenticatePlayer = async ({ playerName, password }) => {
  if (!playerName?.trim() || !password) {
    throw new ApiError(400, 'Player name and common password are required');
  }

  const normalizedName = playerName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const player = await Player.findOne({
    playerName: { $regex: `^${normalizedName}$`, $options: 'i' },
  });

  if (!player) {
    throw new ApiError(401, 'Registered player not found');
  }

  if (player.status !== 'Active') {
    throw new ApiError(403, 'Player account is inactive. Contact Admin.');
  }

  const commonHash = await getCommonPasswordHash();
  const isValid = await bcrypt.compare(password, commonHash);
  if (!isValid) {
    throw new ApiError(401, 'Invalid common password');
  }

  const userPayload = {
    sub: player._id.toString(),
    role: ROLES.PLAYER,
    displayName: player.playerName,
    playerId: player._id.toString(),
    playerCode: player.playerCode,
    profilePhotoUrl: player.profilePhotoUrl,
  };

  return {
    token: signAuthToken(userPayload),
    user: userPayload,
  };
};

export const authenticateStaff = async ({ username, password }) => {
  if (!username?.trim() || !password) {
    throw new ApiError(400, 'Username and password are required');
  }

  const user = await User.findOne({ username: username.trim().toLowerCase() });
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const userPayload = {
    sub: user._id.toString(),
    role: user.role,
    displayName: user.displayName,
    username: user.username,
    playerId: user.playerId ? user.playerId.toString() : null,
  };

  return {
    token: signAuthToken(userPayload),
    user: userPayload,
  };
};
