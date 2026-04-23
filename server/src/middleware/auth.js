const jwt = require('jsonwebtoken');
const config = require('../config/environment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');

// Protect routes — user must be logged in
const protect = asyncHandler(async (req, res, next) => {
  let token;

  // 1. Get token from httpOnly cookie (primary method)
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  // 2. Fallback: check Authorization header (for API testing with Postman)
  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // 3. No token found
  if (!token) {
    throw ApiError.unauthorized('Not logged in. Please log in to access this resource.');
  }

  // 4. Verify token
  let decoded;
  try {
    decoded = jwt.verify(token, config.JWT_SECRET);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired token. Please log in again.');
  }

  // 5. Check if user still exists (maybe deleted after token was issued)
  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw ApiError.unauthorized('User belonging to this token no longer exists.');
  }

  // 6. Attach user to request object — available in all subsequent middleware/controllers
  req.user = user;

  next();
});

// Restrict to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      throw ApiError.unauthorized('Not logged in.');
    }

    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden(`Role '${req.user.role}' is not authorized to access this resource.`);
    }

    next();
  };
};

// Optional auth — doesn't block, just attaches user if token exists
const optionalAuth = asyncHandler(async (req, res, next) => {
  let token;

  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, config.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (user) {
        req.user = user;
      }
    } catch (err) {
      // Token invalid — just continue without user
    }
  }

  next();
});

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRE,
  });
};

// Set token in httpOnly cookie and send response
const sendTokenResponse = (res, statusCode, user, message = 'Success') => {
  const token = generateToken(user._id);

  res
    .status(statusCode)
    .cookie('token', token, config.COOKIE_OPTIONS)
    .json({
      success: true,
      statusCode,
      message,
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          displayName: user.displayName,
          rating: user.rating,
          role: user.role,
        },
      },
    });
};

module.exports = {
  protect,
  authorize,
  optionalAuth,
  generateToken,
  sendTokenResponse,
};