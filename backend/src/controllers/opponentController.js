import { Opponent } from '../models/Opponent.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  deleteFromCloudinary,
  uploadBufferToCloudinary,
} from '../services/cloudinaryService.js';

const generateOpponentCode = async () => {
  const count = await Opponent.countDocuments();
  let seq = count + 1;
  let code = `KSC-OPP${String(seq).padStart(3, '0')}`;
  while (await Opponent.exists({ opponentCode: code })) {
    seq += 1;
    code = `KSC-OPP${String(seq).padStart(3, '0')}`;
  }
  return code;
};

export const listOpponents = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const filter = {};
  if (q?.trim()) {
    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { teamName: { $regex: escaped, $options: 'i' } },
      { location: { $regex: escaped, $options: 'i' } },
    ];
  }
  const opponents = await Opponent.find(filter).sort({ teamName: 1 });
  res.status(200).json(new ApiResponse(200, { opponents }));
});

export const createOpponent = asyncHandler(async (req, res) => {
  const { teamName, homeGround, location, contactDetails } = req.body;
  if (!teamName?.trim()) {
    throw new ApiError(400, 'Opponent team name is required');
  }

  const opponentCode = await generateOpponentCode();
  const opponent = await Opponent.create({
    opponentCode,
    teamName: teamName.trim(),
    homeGround: homeGround?.trim() || '',
    location: location?.trim() || '',
    contactDetails: contactDetails || {},
  });

  res.status(201).json(new ApiResponse(201, { opponent }, 'Opponent registered'));
});

export const updateOpponent = asyncHandler(async (req, res) => {
  const opponent = await Opponent.findById(req.params.id);
  if (!opponent) throw new ApiError(404, 'Opponent not found');

  const { teamName, homeGround, location, contactDetails } = req.body;
  if (teamName !== undefined) opponent.teamName = teamName.trim();
  if (homeGround !== undefined) opponent.homeGround = homeGround.trim();
  if (location !== undefined) opponent.location = location.trim();
  if (contactDetails !== undefined) opponent.contactDetails = contactDetails;

  await opponent.save();
  res.status(200).json(new ApiResponse(200, { opponent }, 'Opponent updated'));
});

export const uploadOpponentLogo = asyncHandler(async (req, res) => {
  const opponent = await Opponent.findById(req.params.id);
  if (!opponent) throw new ApiError(404, 'Opponent not found');
  if (!req.file) throw new ApiError(400, 'Please select a logo image');

  const { url, publicId } = await uploadBufferToCloudinary(req.file.buffer, 'ksc/opponents');
  if (opponent.logoPublicId) {
    await deleteFromCloudinary(opponent.logoPublicId);
  }

  opponent.logoUrl = url;
  opponent.logoPublicId = publicId;
  await opponent.save();

  res.status(200).json(new ApiResponse(200, { opponent }, 'Opponent logo updated'));
});

export const deleteOpponent = asyncHandler(async (req, res) => {
  const opponent = await Opponent.findById(req.params.id);
  if (!opponent) throw new ApiError(404, 'Opponent not found');

  if (opponent.logoPublicId) {
    await deleteFromCloudinary(opponent.logoPublicId);
  }
  await Opponent.deleteOne({ _id: opponent._id });
  res.status(200).json(new ApiResponse(200, null, 'Opponent deleted'));
});
