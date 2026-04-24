const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { sendTokenResponse } = require('../middleware/auth');
const { csrfTokenGenerator } = require('../middleware/csrf');

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { username, email, password, displayName } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({
    $or: [{ email }, { username }],
  });

  if (existingUser) {
    if (existingUser.email === email) {
      throw ApiError.conflict('Email already registered');
    }
    if (existingUser.username === username) {
      throw ApiError.conflict('Username already taken');
    }
  }

  // Create user
  const user = await User.create({
    username,
    email,
    password,
    displayName,
  });

  // Send token in httpOnly cookie
  sendTokenResponse(res, 201, user, 'Registration successful');
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validate email and password provided
  if (!email || !password) {
    throw ApiError.badRequest('Please provide email and password');
  }

  // Find user and explicitly select password (since it's select: false in schema)
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  // Check password
  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  // Send token in httpOnly cookie
  sendTokenResponse(res, 200, user, 'Login successful');
});

// @desc    Logout user (clear cookie)
// @route   POST /api/auth/logout
// @access  Private
// const logout = asyncHandler(async (req, res) => {
//   // Clear the token cookie
//   res.cookie('token', 'none', {
//     expires: new Date(Date.now() + 5 * 1000), // Expires in 5 seconds
//     httpOnly: true,
//     sameSite: 'strict',
//   });

//   ApiResponse.send(res, 200, 'Logged out successfully');
// });
const logout = asyncHandler(async (req, res) => {
  res.cookie('token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    path: '/',
    maxAge: 0,
  });

  ApiResponse.send(res, 200, 'Logged out successfully');
});


// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  // req.user is set by the protect middleware
  const user = await User.findById(req.user.id)
    .populate('contestsCreated', 'title slug status startTime')
    .populate('contestsParticipated', 'title slug status startTime');

  // Return consistent format with 'id' (matching login/register response)
  const userData = user.toJSON();
  userData.id = userData._id;

  ApiResponse.send(res, 200, 'User profile retrieved', { user: userData });
});

// @desc    Get CSRF token
// @route   GET /api/auth/csrf-token
// @access  Public
const getCsrfToken = csrfTokenGenerator;

module.exports = {
  register,
  login,
  logout,
  getMe,
  getCsrfToken,
};