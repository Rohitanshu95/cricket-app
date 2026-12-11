import { Announcement } from '../models/Announcement.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listAnnouncements = asyncHandler(async (req, res) => {
  const { category } = req.query;
  const filter = {};
  if (category && category !== 'All') filter.category = category;

  const announcements = await Announcement.find(filter).sort({
    isPinned: -1,
    createdAt: -1,
  });
  res.status(200).json(new ApiResponse(200, { announcements }));
});

export const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, message, category, isPinned } = req.body;
  if (!title?.trim() || !message?.trim()) {
    throw new ApiError(400, 'Title and message are required');
  }

  const announcement = await Announcement.create({
    title: title.trim(),
    message: message.trim(),
    category: category || 'General',
    isPinned: Boolean(isPinned),
    createdBy: {
      displayName: req.user?.displayName || 'KSC Admin',
      userId: req.user?.sub || '',
    },
  });

  res.status(201).json(new ApiResponse(201, { announcement }, 'Announcement published'));
});

export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const deleted = await Announcement.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Announcement not found');
  res.status(200).json(new ApiResponse(200, null, 'Announcement deleted'));
});
