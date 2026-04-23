const proctoringService = require('../services/proctoring.service');
const contestService = require('../services/contest.service');
const Registration = require('../models/Registration');
const Contest = require('../models/Contest');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

// Middleware: verify user is contest creator
const verifyContestAdmin = async (contestId, userId) => {
  const contest = await Contest.findById(contestId);
  if (!contest) {
    throw ApiError.notFound('Contest not found');
  }
  if (contest.creator.toString() !== userId.toString()) {
    throw ApiError.forbidden('Only the contest creator can access admin panel');
  }
  return contest;
};

// @desc    Get all activity logs for a contest
// @route   GET /api/admin/:contestId/activity
// @access  Private (contest creator only)
const getActivity = asyncHandler(async (req, res) => {
  const { contestId } = req.params;
  await verifyContestAdmin(contestId, req.user.id);

  const activityData = await proctoringService.getContestActivity(
    contestId,
    req.query
  );

  ApiResponse.send(res, 200, 'Activity logs retrieved', activityData);
});

// @desc    Get all users and their status in a contest
// @route   GET /api/admin/:contestId/users
// @access  Private (contest creator only)
const getUsers = asyncHandler(async (req, res) => {
  const { contestId } = req.params;
  await verifyContestAdmin(contestId, req.user.id);

  const registrations = await Registration.find({ contest: contestId })
    .populate('user', 'username displayName rating email')
    .sort({ totalScore: -1, penaltyTime: 1 })
    .lean();

  // Build summary stats
  const stats = {
    total: registrations.length,
    participating: registrations.filter((r) => r.status === 'participating').length,
    finished: registrations.filter((r) => r.status === 'finished').length,
    disqualified: registrations.filter((r) => r.status === 'disqualified').length,
    flagged: registrations.filter((r) => r.isFlagged).length,
    registered: registrations.filter((r) => r.status === 'registered').length,
  };

  ApiResponse.send(res, 200, 'Users retrieved', {
    users: registrations,
    stats,
  });
});

// @desc    Get specific user's activity in a contest
// @route   GET /api/admin/:contestId/users/:userId
// @access  Private (contest creator only)
const getUserActivity = asyncHandler(async (req, res) => {
  const { contestId, userId } = req.params;
  await verifyContestAdmin(contestId, req.user.id);

  const userActivity = await proctoringService.getUserActivity(userId, contestId);

  ApiResponse.send(res, 200, 'User activity retrieved', userActivity);
});

// @desc    Manually flag a user
// @route   POST /api/admin/:contestId/flag/:userId
// @access  Private (contest creator only)
const flagUser = asyncHandler(async (req, res) => {
  const { contestId, userId } = req.params;
  const { reason } = req.body;

  if (!reason) {
    throw ApiError.badRequest('Reason for flagging is required');
  }

  await verifyContestAdmin(contestId, req.user.id);

  const registration = await proctoringService.manualFlag(
    userId,
    contestId,
    reason,
    req.user.id
  );

  // Emit socket events
  const io = req.app.get('io');
  if (io) {
    io.to(`user:${userId}`).emit('user_flagged', {
      contestId,
      reason: `Flagged by admin: ${reason}`,
    });

    io.to(`contest:${contestId}:admin`).emit('admin_activity', {
      type: 'flag',
      userId,
      message: `Admin manually flagged user: ${reason}`,
      timestamp: new Date().toISOString(),
    });

    io.to(`contest:${contestId}:admin`).emit('admin_user_status', {
      userId,
      warnings: registration.warnings,
      isFlagged: true,
      status: 'disqualified',
    });
  }

  ApiResponse.send(res, 200, 'User flagged successfully', { registration });
});

// @desc    Get admin dashboard stats
// @route   GET /api/admin/:contestId/stats
// @access  Private (contest creator only)
const getAdminStats = asyncHandler(async (req, res) => {
  const { contestId } = req.params;
  const contest = await verifyContestAdmin(contestId, req.user.id);

  const registrations = await Registration.find({ contest: contestId }).lean();

  const stats = {
    contest: {
      title: contest.title,
      status: contest.updateStatus(),
      startTime: contest.startTime,
      endTime: contest.endTime,
      timeRemaining: contest.getTimeRemaining(),
    },
    participants: {
      total: registrations.length,
      online: 0, // Will be updated via socket
      participating: registrations.filter((r) => r.status === 'participating').length,
      registered: registrations.filter((r) => r.status === 'registered').length,
      disqualified: registrations.filter((r) => r.status === 'disqualified').length,
      flagged: registrations.filter((r) => r.isFlagged).length,
    },
    submissions: {
      totalSolved: registrations.reduce((sum, r) => sum + r.problemsSolved, 0),
      averageScore:
        registrations.length > 0
          ? Math.round(
              registrations.reduce((sum, r) => sum + r.totalScore, 0) /
                registrations.length
            )
          : 0,
    },
    warnings: {
      total: registrations.reduce((sum, r) => sum + r.warnings, 0),
      usersWithWarnings: registrations.filter((r) => r.warnings > 0).length,
    },
  };

  ApiResponse.send(res, 200, 'Admin stats retrieved', stats);
});

module.exports = {
  getActivity,
  getUsers,
  getUserActivity,
  flagUser,
  getAdminStats,
};