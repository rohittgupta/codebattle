const submissionService = require('../services/submission.service');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const ActivityLog = require('../models/ActivityLog');
const config = require('../config/environment');

// @desc    Submit code for a problem
// @route   POST /api/submissions
// @access  Private (registered users only)
const submitCode = asyncHandler(async (req, res) => {
  const { contestId, problemId, code, language } = req.body;

  if (!contestId || !problemId || !code || !language) {
    throw ApiError.badRequest('contestId, problemId, code, and language are required');
  }

  // Create submission (status = pending)
  const submission = await submissionService.submitCode(
    req.user.id,
    contestId,
    problemId,
    code,
    language
  );

  // Log activity
  await ActivityLog.create({
    contest: contestId,
    user: req.user.id,
    type: 'submit',
    message: `Submitted code for problem (${language}) — processing...`,
    metadata: {
      submissionId: submission._id,
      language,
      problemId,
    },
  });

  // Emit to admin that submission is being processed
  const io = req.app.get('io');
  if (io) {
    io.to(`contest:${contestId}:admin`).emit('admin_activity', {
      type: 'submit',
      userId: req.user.id,
      username: req.user.username,
      message: `${req.user.displayName} submitted code — judging...`,
      timestamp: new Date().toISOString(),
    });

    // Notify user that submission is being judged
    io.to(`user:${req.user.id}`).emit('submission_judging', {
      submissionId: submission._id,
      problemId,
      message: 'Your solution is being judged...',
    });
  }

  // FAKE COMPILER: Process after 10-second delay
  setTimeout(async () => {
    try {
      await submissionService.processSubmission(submission._id, io);
    } catch (error) {
      console.error('Error processing submission:', error.message);
    }
  }, config.CONTEST.SUBMISSION_DELAY);

  // Respond immediately with pending status
  ApiResponse.send(res, 202, 'Submission received. Judging in progress...', {
    submission: {
      id: submission._id,
      status: 'pending',
      submittedAt: submission.submittedAt,
      estimatedJudgeTime: `${config.CONTEST.SUBMISSION_DELAY / 1000} seconds`,
    },
  });
});

// @desc    Get my submissions for a contest
// @route   GET /api/submissions/my/:contestId
// @access  Private
const getMySubmissions = asyncHandler(async (req, res) => {
  const { contestId } = req.params;

  const submissions = await submissionService.getMySubmissions(
    req.user.id,
    contestId
  );

  ApiResponse.send(res, 200, 'Submissions retrieved', { submissions });
});

// @desc    Get single submission by ID
// @route   GET /api/submissions/:id
// @access  Private (own submissions only)
const getSubmission = asyncHandler(async (req, res) => {
  const submission = await submissionService.getSubmissionById(
    req.params.id,
    req.user.id
  );

  ApiResponse.send(res, 200, 'Submission retrieved', { submission });
});

module.exports = {
  submitCode,
  getMySubmissions,
  getSubmission,
};