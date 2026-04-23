const express = require('express');
const router = express.Router();
const {
  getLeaderboard,
  getMyRank,
} = require('../controllers/leaderboard.controller');
const { protect, optionalAuth } = require('../middleware/auth');

// Public — anyone can view leaderboard
router.get('/:contestId', getLeaderboard);

// Private — get my rank
router.get('/:contestId/my-rank', protect, getMyRank);

module.exports = router;