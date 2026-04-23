const Registration = require('../models/Registration');
const Contest = require('../models/Contest');
const ApiError = require('../utils/ApiError');

class LeaderboardService {
  // Get live leaderboard for a contest
  async getLeaderboard(contestId) {
    const contest = await Contest.findById(contestId)
      .populate('problems', 'letter title points')
      .lean();

    if (!contest) {
      throw ApiError.notFound('Contest not found');
    }

    // Get all registrations sorted by score (desc) then penalty (asc)
    const registrations = await Registration.find({ contest: contestId })
      .populate('user', 'username displayName rating')
      .populate('solvedProblems.problem', 'letter points')
      .sort({ totalScore: -1, penaltyTime: 1 })
      .lean();

    // Build leaderboard with ranks
    const leaderboard = registrations.map((reg, index) => {
      // Build problem status map
      const problemStatus = {};

      for (const problem of contest.problems) {
        const solved = reg.solvedProblems.find(
          (sp) => sp.problem && sp.problem._id.toString() === problem._id.toString()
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

    return {
      contest: {
        id: contest._id,
        title: contest.title,
        status: contest.status,
        problems: contest.problems.map((p) => ({
          letter: p.letter,
          title: p.title,
          points: p.points,
        })),
      },
      leaderboard,
      totalParticipants: leaderboard.length,
    };
  }

  // Get a specific user's rank and stats in a contest
  async getUserRank(contestId, userId) {
    const leaderboardData = await this.getLeaderboard(contestId);

    const userEntry = leaderboardData.leaderboard.find(
      (entry) => entry.user.id.toString() === userId.toString()
    );

    if (!userEntry) {
      throw ApiError.notFound('User not found in this contest leaderboard');
    }

    return userEntry;
  }
}

module.exports = new LeaderboardService();