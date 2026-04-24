const contestService = require('../services/contest.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Create new contest
// @route   POST /api/contests
// @access  Private
const createContest = asyncHandler(async (req, res) => {
  // console.log('📦 Request body:', JSON.stringify(req.body, null, 2));
  const contest = await contestService.createContest(req.user.id, req.body);

  ApiResponse.send(res, 201, 'Contest created successfully', { contest });
});

// @desc    Get all public contests
// @route   GET /api/contests
// @access  Public
const getAllContests = asyncHandler(async (req, res) => {
  const result = await contestService.getAllContests(req.query);

  ApiResponse.send(res, 200, 'Contests retrieved', result);
});

// @desc    Get single contest by ID or slug
// @route   GET /api/contests/:identifier
// @access  Public (but private contests hide invite code)
const getContest = asyncHandler(async (req, res) => {
  const contest = await contestService.getContestById(req.params.identifier);

  // If user is not the creator, hide invite code
  let contestData;
  if (req.user && contest.creator._id.toString() === req.user.id.toString()) {
    contestData = contest; // Creator sees everything
  } else {
    contestData = contest.toPublicJSON ? contest.toPublicJSON() : contest;
  }

  ApiResponse.send(res, 200, 'Contest retrieved', { contest: contestData });
});

// @desc    Update contest
// @route   PUT /api/contests/:id
// @access  Private (creator only)
const updateContest = asyncHandler(async (req, res) => {
  const contest = await contestService.updateContest(
    req.params.id,
    req.user.id,
    req.body
  );

  ApiResponse.send(res, 200, 'Contest updated successfully', { contest });
});

// @desc    Delete contest
// @route   DELETE /api/contests/:id
// @access  Private (creator only)
const deleteContest = asyncHandler(async (req, res) => {
  const result = await contestService.deleteContest(req.params.id, req.user.id);

  ApiResponse.send(res, 200, result.message);
});

// @desc    Register for a public contest
// @route   POST /api/contests/:id/register
// @access  Private
const registerForContest = asyncHandler(async (req, res) => {
  const registration = await contestService.registerForContest(
    req.params.id,
    req.user.id
  );

  // Emit socket event
  const io = req.app.get('io');
  if (io) {
    io.to(`contest:${req.params.id}`).emit('participant_joined', {
      userId: req.user.id,
      username: req.user.username,
      displayName: req.user.displayName,
    });

    io.to(`contest:${req.params.id}:admin`).emit('admin_activity', {
      type: 'join',
      userId: req.user.id,
      username: req.user.username,
      message: `${req.user.displayName} registered for the contest`,
      timestamp: new Date().toISOString(),
    });
  }

  ApiResponse.send(res, 201, 'Registered successfully', { registration });
});

// @desc    Join private contest via invite code
// @route   POST /api/contests/join-private
// @access  Private
const joinPrivateContest = asyncHandler(async (req, res) => {
  const { inviteCode } = req.body;

  if (!inviteCode) {
    throw require('../utils/ApiError').badRequest('Invite code is required');
  }

  const result = await contestService.joinPrivateContest(
    inviteCode,
    req.user.id
  );

  // Emit socket event
  const io = req.app.get('io');
  if (io) {
    io.to(`contest:${result.contest._id}`).emit('participant_joined', {
      userId: req.user.id,
      username: req.user.username,
      displayName: req.user.displayName,
    });
  }

  ApiResponse.send(res, 201, 'Joined private contest successfully', {
    registration: result.registration,
    contest: result.contest.toPublicJSON(),
  });
});

// @desc    Get contest participants
// @route   GET /api/contests/:id/participants
// @access  Private (registered users)
const getParticipants = asyncHandler(async (req, res) => {
  const participants = await contestService.getParticipants(req.params.id);

  ApiResponse.send(res, 200, 'Participants retrieved', { participants });
});

// @desc    Get my contests (created + participating)
// @route   GET /api/contests/my/all
// @access  Private
const getMyContests = asyncHandler(async (req, res) => {
  const contests = await contestService.getMyContests(req.user.id);

  ApiResponse.send(res, 200, 'Your contests retrieved', contests);
});

module.exports = {
  createContest,
  getAllContests,
  getContest,
  updateContest,
  deleteContest,
  registerForContest,
  joinPrivateContest,
  getParticipants,
  getMyContests,
};