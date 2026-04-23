const Problem = require('../models/Problem');
const Contest = require('../models/Contest');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { indexToLetter } = require('../utils/helpers');

// @desc    Add problem to contest
// @route   POST /api/problems/:contestId
// @access  Private (contest creator only)
const createProblem = asyncHandler(async (req, res) => {
  const { contestId } = req.params;

  // Verify contest exists and user is creator
  const contest = await Contest.findById(contestId);
  if (!contest) {
    throw ApiError.notFound('Contest not found');
  }

  if (contest.creator.toString() !== req.user.id.toString()) {
    throw ApiError.forbidden('Only the contest creator can add problems');
  }

  if (contest.status === 'live' || contest.status === 'ended') {
    throw ApiError.badRequest('Cannot add problems to a live or ended contest');
  }

  // Auto-assign letter based on existing problems count
  const existingCount = await Problem.countDocuments({ contest: contestId });

  if (existingCount >= 26) {
    throw ApiError.badRequest('Maximum 26 problems (A-Z) per contest');
  }

  const letter = indexToLetter(existingCount);

  // Create problem
  const problem = await Problem.create({
    ...req.body,
    contest: contestId,
    letter,
  });

  // Add problem to contest's problems array
  await Contest.findByIdAndUpdate(contestId, {
    $push: { problems: problem._id },
  });

  ApiResponse.send(res, 201, `Problem ${letter} added successfully`, { problem });
});

// @desc    Get all problems for a contest
// @route   GET /api/problems/:contestId
// @access  Private (registered users only, only during/after contest)
const getProblems = asyncHandler(async (req, res) => {
  const { contestId } = req.params;

  const contest = await Contest.findById(contestId);
  if (!contest) {
    throw ApiError.notFound('Contest not found');
  }

  // Update status
  contest.updateStatus();

  // If contest hasn't started, only creator can see problems
  if (contest.status === 'upcoming' || contest.status === 'draft') {
    if (!req.user || contest.creator.toString() !== req.user.id.toString()) {
      throw ApiError.forbidden('Problems are only visible after the contest starts');
    }
  }

  // If contest is live/ended, check if user is registered
  if (contest.status === 'live') {
    if (!req.user) {
      throw ApiError.unauthorized('Please log in to view problems');
    }

    const isRegistered = await Registration.findOne({
      user: req.user.id,
      contest: contestId,
    });

    const isCreator = contest.creator.toString() === req.user.id.toString();

    if (!isRegistered && !isCreator) {
      throw ApiError.forbidden('You must be registered to view problems');
    }
  }

  const problems = await Problem.find({ contest: contestId })
    .sort({ letter: 1 })
    .lean();

  ApiResponse.send(res, 200, 'Problems retrieved', { problems });
});

// @desc    Get single problem
// @route   GET /api/problems/:contestId/:problemId
// @access  Private (registered users only)
const getProblem = asyncHandler(async (req, res) => {
  const { contestId, problemId } = req.params;

  const contest = await Contest.findById(contestId);
  if (!contest) {
    throw ApiError.notFound('Contest not found');
  }

  // Same access checks as getProblems
  contest.updateStatus();

  if (contest.status === 'upcoming' || contest.status === 'draft') {
    if (!req.user || contest.creator.toString() !== req.user.id.toString()) {
      throw ApiError.forbidden('Problems are only visible after the contest starts');
    }
  }

  if (contest.status === 'live') {
    if (!req.user) {
      throw ApiError.unauthorized('Please log in to view this problem');
    }

    const isRegistered = await Registration.findOne({
      user: req.user.id,
      contest: contestId,
    });

    const isCreator = contest.creator.toString() === req.user.id.toString();

    if (!isRegistered && !isCreator) {
      throw ApiError.forbidden('You must be registered to view this problem');
    }
  }

  const problem = await Problem.findOne({
    _id: problemId,
    contest: contestId,
  }).lean();

  if (!problem) {
    throw ApiError.notFound('Problem not found');
  }

  ApiResponse.send(res, 200, 'Problem retrieved', { problem });
});

// @desc    Update problem
// @route   PUT /api/problems/:contestId/:problemId
// @access  Private (contest creator only)
const updateProblem = asyncHandler(async (req, res) => {
  const { contestId, problemId } = req.params;

  const contest = await Contest.findById(contestId);
  if (!contest) {
    throw ApiError.notFound('Contest not found');
  }

  if (contest.creator.toString() !== req.user.id.toString()) {
    throw ApiError.forbidden('Only the contest creator can update problems');
  }

  if (contest.status === 'live' || contest.status === 'ended') {
    throw ApiError.badRequest('Cannot update problems in a live or ended contest');
  }

  const allowedFields = ['title', 'description', 'constraints', 'sampleInputs', 'points', 'difficulty'];
  const updateData = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updateData[field] = req.body[field];
    }
  }

  const problem = await Problem.findOneAndUpdate(
    { _id: problemId, contest: contestId },
    updateData,
    { new: true, runValidators: true }
  );

  if (!problem) {
    throw ApiError.notFound('Problem not found');
  }

  ApiResponse.send(res, 200, 'Problem updated successfully', { problem });
});

// @desc    Delete problem
// @route   DELETE /api/problems/:contestId/:problemId
// @access  Private (contest creator only)
const deleteProblem = asyncHandler(async (req, res) => {
  const { contestId, problemId } = req.params;

  const contest = await Contest.findById(contestId);
  if (!contest) {
    throw ApiError.notFound('Contest not found');
  }

  if (contest.creator.toString() !== req.user.id.toString()) {
    throw ApiError.forbidden('Only the contest creator can delete problems');
  }

  if (contest.status === 'live' || contest.status === 'ended') {
    throw ApiError.badRequest('Cannot delete problems from a live or ended contest');
  }

  const problem = await Problem.findOneAndDelete({
    _id: problemId,
    contest: contestId,
  });

  if (!problem) {
    throw ApiError.notFound('Problem not found');
  }

  // Remove from contest's problems array
  await Contest.findByIdAndUpdate(contestId, {
    $pull: { problems: problemId },
  });

  // Re-assign letters to remaining problems
  const remainingProblems = await Problem.find({ contest: contestId }).sort({ letter: 1 });
  for (let i = 0; i < remainingProblems.length; i++) {
    remainingProblems[i].letter = indexToLetter(i);
    await remainingProblems[i].save();
  }

  ApiResponse.send(res, 200, 'Problem deleted successfully');
});

module.exports = {
  createProblem,
  getProblems,
  getProblem,
  updateProblem,
  deleteProblem,
};