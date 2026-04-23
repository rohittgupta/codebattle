const Registration = require('../models/Registration');
const Contest = require('../models/Contest');

const setupLeaderboard = (io, socket) => {
  // ===== REQUEST LEADERBOARD UPDATE =====
  // Client can request a fresh leaderboard anytime
  socket.on('request_leaderboard', async (data) => {
    try {
      const { contestId } = data;

      if (!contestId) {
        return socket.emit('error', { message: 'contestId is required' });
      }

      const leaderboard = await buildLeaderboard(contestId);

      socket.emit('leaderboard_data', {
        contestId,
        leaderboard,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in request_leaderboard:', error.message);
      socket.emit('error', { message: 'Failed to fetch leaderboard' });
    }
  });
};

// Build full leaderboard data for a contest
const buildLeaderboard = async (contestId) => {
  const contest = await Contest.findById(contestId)
    .populate('problems', 'letter title points')
    .lean();

  if (!contest) return [];

  const registrations = await Registration.find({ contest: contestId })
    .populate('user', 'username displayName rating')
    .populate('solvedProblems.problem', 'letter points')
    .sort({ totalScore: -1, penaltyTime: 1 })
    .lean();

  const leaderboard = registrations.map((reg, index) => {
    // Build per-problem status
    const problemStatus = {};

    for (const problem of contest.problems) {
      const solved = reg.solvedProblems.find(
        (sp) =>
          sp.problem &&
          sp.problem._id.toString() === problem._id.toString()
      );

      if (solved) {
        problemStatus[problem.letter] = {
          status: 'solved',
          points: solved.points,
          solvedAt: solved.solvedAt,
        };
      } else {
        problemStatus[problem.letter] = {
          status: 'unsolved',
          points: 0,
        };
      }
    }

    return {
      rank: index + 1,
      user: {
        id: reg.user._id,
        username: reg.user.username,
        displayName: reg.user.displayName,
        rating: reg.user.rating,
      },
      totalScore: reg.totalScore,
      problemsSolved: reg.problemsSolved,
      penaltyTime: reg.penaltyTime,
      isFlagged: reg.isFlagged,
      status: reg.status,
      problems: problemStatus,
    };
  });

  return leaderboard;
};

// Broadcast leaderboard update to entire contest room
// Called from submission.service.js after processing a submission
const broadcastLeaderboardUpdate = async (io, contestId) => {
  try {
    const leaderboard = await buildLeaderboard(contestId);

    io.to(`contest:${contestId}`).emit('leaderboard_data', {
      contestId,
      leaderboard,
      timestamp: new Date().toISOString(),
    });

    // Also send to admin
    io.to(`contest:${contestId}:admin`).emit('admin_leaderboard_update', {
      contestId,
      leaderboard,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error broadcasting leaderboard:', error.message);
  }
};

module.exports = {
  setupLeaderboard,
  buildLeaderboard,
  broadcastLeaderboardUpdate,
};