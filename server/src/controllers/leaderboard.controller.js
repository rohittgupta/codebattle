const leaderboardService = require('../services/leaderboard.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get live leaderboard for a contest
// @route   GET /api/leaderboard/:contestId
// @access  Public (anyone can view leaderboard)
const getLeaderboard = asyncHandler(async (req, res) => {
  const { contestId } = req.params;

  const leaderboardData = await leaderboardService.getLeaderboard(contestId);

  ApiResponse.send(res, 200, 'Leaderboard retrieved', leaderboardData);
});

// @desc    Get my rank in a contest
// @route   GET /api/leaderboard/:contestId/my-rank
// @access  Private
const getMyRank = asyncHandler(async (req, res) => {
  const { contestId } = req.params;

  const rankData = await leaderboardService.getUserRank(contestId, req.user.id);

  ApiResponse.send(res, 200, 'Your rank retrieved', rankData);
});

module.exports = {
  getLeaderboard,
  getMyRank,
};