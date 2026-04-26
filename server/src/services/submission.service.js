const Submission = require('../models/Submission');
const Problem = require('../models/Problem');
const Contest = require('../models/Contest');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const config = require('../config/environment');

const { broadcastLeaderboardUpdate } = require('../socket/leaderboard');

class SubmissionService {
  // Submit code (with fake 10s delay)
  async submitCode(userId, contestId, problemId, code, language) {
    // 1. Validate contest exists and is live
    const contest = await Contest.findById(contestId);
    if (!contest) {
      throw ApiError.notFound('Contest not found');
    }

    contest.updateStatus();
    if (contest.status !== 'live') {
      throw ApiError.badRequest('Contest is not currently live. Cannot submit.');
    }

    // 2. Validate problem exists and belongs to contest
    const problem = await Problem.findById(problemId);
    if (!problem) {
      throw ApiError.notFound('Problem not found');
    }

    if (problem.contest.toString() !== contestId.toString()) {
      throw ApiError.badRequest('This problem does not belong to this contest');
    }

    // 3. Check user is registered and not flagged/disqualified
    const registration = await Registration.findOne({
      user: userId,
      contest: contestId,
    });

    if (!registration) {
      throw ApiError.forbidden('You are not registered for this contest');
    }

    if (registration.status === 'disqualified') {
      throw ApiError.forbidden('You have been disqualified from this contest');
    }

    if (registration.isFlagged) {
      throw ApiError.forbidden('Your participation has been flagged. Cannot submit.');
    }

    // 4. Check if problem already solved by this user
    const alreadySolved = registration.solvedProblems.some(
      (sp) => sp.problem.toString() === problemId.toString()
    );

    if (alreadySolved) {
      throw ApiError.conflict('You have already solved this problem');
    }

    // 5. Create submission with pending status
    const submission = await Submission.create({
      user: userId,
      contest: contestId,
      problem: problemId,
      code,
      language,
      status: 'pending',
      submittedAt: new Date(),
    });

    // 6. Return submission ID immediately (processing happens after delay)
    return submission;
  }

  // Process submission after fake delay (called via setTimeout)
  async processSubmission(submissionId, io) {
    const submission = await Submission.findById(submissionId)
      .populate('problem', 'points letter title')
      .populate('user', 'username displayName');

    if (!submission) {
      console.error(`Submission ${submissionId} not found for processing`);
      return;
    }

    // FAKE COMPILER: Always accept
    submission.status = 'accepted';
    submission.points = submission.problem.points;
    submission.processedAt = new Date();
    await submission.save();

    // Update Registration — add score and mark problem solved
    const registration = await Registration.findOne({
      user: submission.user._id,
      contest: submission.contest,
    });

    if (registration) {
      // Check if not already solved (double check)
      const alreadySolved = registration.solvedProblems.some(
        (sp) => sp.problem.toString() === submission.problem._id.toString()
      );

      if (!alreadySolved) {
        // Calculate penalty time (minutes from contest start)
        const contest = await Contest.findById(submission.contest);
        const penaltyMinutes = Math.floor(
          (submission.submittedAt.getTime() - contest.startTime.getTime()) / 60000
        );

        registration.solvedProblems.push({
          problem: submission.problem._id,
          solvedAt: submission.processedAt,
          points: submission.points,
        });
        registration.totalScore += submission.points;
        registration.problemsSolved += 1;
        registration.penaltyTime += penaltyMinutes;

        if (registration.status === 'registered') {
          registration.status = 'participating';
        }

        await registration.save();
      }

      // Update problem solved count
      await Problem.findByIdAndUpdate(submission.problem._id, {
        $inc: { solvedBy: 1 },
      });
    }

    // Emit socket events
    if (io) {
      // Notify the user about their result
      console.log(`📡 Emitting submission_result to room user:${submission.user._id}`);
      io.to(`user:${submission.user._id.toString()}`).emit('submission_result', {
        submissionId: submission._id,
        problemId: submission.problem._id,
        problemLetter: submission.problem.letter,
        problemTitle: submission.problem.title,
        status: submission.status,
        points: submission.points,
        processedAt: submission.processedAt,
      });

      // Notify everyone in the contest about leaderboard update
      console.log(`📡 Emitting leaderboard_update to room contest:${submission.contest}`);
      io.to(`contest:${submission.contest.toString()}`).emit('leaderboard_update', {
        userId: submission.user._id,
        username: submission.user.username,
        displayName: submission.user.displayName,
        problemLetter: submission.problem.letter,
        points: submission.points,
        totalScore: registration ? registration.totalScore : 0,
      });

      // Notify admin room
      io.to(`contest:${submission.contest}:admin`).emit('admin_activity', {
        type: 'submit',
        userId: submission.user._id,
        username: submission.user.username,
        message: `${submission.user.displayName} solved Problem ${submission.problem.letter} (+${submission.points}pts)`,
        timestamp: new Date().toISOString(),
      });

      // Broadcast full leaderboard update to everyone
      await broadcastLeaderboardUpdate(io, submission.contest.toString());
    }


    return submission;
  }

  // Get user's submissions for a contest
  async getMySubmissions(userId, contestId) {
    const submissions = await Submission.find({
      user: userId,
      contest: contestId,
    })
      .populate('problem', 'letter title points difficulty')
      .sort('-submittedAt')
      .lean();

    return submissions;
  }

  // Get submission by ID
  async getSubmissionById(submissionId, userId) {
    const submission = await Submission.findById(submissionId)
      .populate('problem', 'letter title points difficulty')
      .populate('user', 'username displayName')
      .lean();

    if (!submission) {
      throw ApiError.notFound('Submission not found');
    }

    // Users can only view their own submissions (unless admin)
    if (submission.user._id.toString() !== userId.toString()) {
      throw ApiError.forbidden('You can only view your own submissions');
    }

    return submission;
  }

  // Auto-submit all unsolved problems for a user (on violation)
  async autoSubmitAll(userId, contestId, io) {
    const contest = await Contest.findById(contestId).populate('problems');
    if (!contest) return;

    const registration = await Registration.findOne({
      user: userId,
      contest: contestId,
    });
    if (!registration) return;

    // Get already solved problem IDs
    const solvedProblemIds = registration.solvedProblems.map(
      (sp) => sp.problem.toString()
    );

    // For each unsolved problem, create an auto-submission
    const unsolvedProblems = contest.problems.filter(
      (p) => !solvedProblemIds.includes(p._id.toString())
    );

    const autoSubmissions = [];

    for (const problem of unsolvedProblems) {
      const submission = await Submission.create({
        user: userId,
        contest: contestId,
        problem: problem._id,
        code: '// Auto-submitted due to proctoring violation',
        language: 'javascript',
        status: 'wrong_answer',
        points: 0,
        submittedAt: new Date(),
        processedAt: new Date(),
        isAutoSubmitted: true,
      });

      autoSubmissions.push(submission);
    }

    // Update registration
    registration.isAutoSubmitted = true;
    registration.autoSubmittedAt = new Date();
    registration.status = 'disqualified';
    await registration.save();

    // Emit socket events
    if (io) {
      io.to(`user:${userId}`).emit('user_auto_submitted', {
        contestId,
        reason: 'Proctoring violation — all solutions auto-submitted',
      });

      io.to(`contest:${contestId}:admin`).emit('admin_activity', {
        type: 'auto_submit',
        userId,
        message: `User auto-submitted and disqualified due to proctoring violation`,
        timestamp: new Date().toISOString(),
      });
    }

    return autoSubmissions;
  }
}

module.exports = new SubmissionService();