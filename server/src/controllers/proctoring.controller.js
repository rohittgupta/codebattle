const proctoringService = require('../services/proctoring.service');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Log a warning (1st tab switch / fullscreen exit)
// @route   POST /api/proctoring/warning
// @access  Private
const logWarning = asyncHandler(async (req, res) => {
  const { contestId, violationType } = req.body;

  if (!contestId || !violationType) {
    throw ApiError.badRequest('contestId and violationType are required');
  }

  const validTypes = ['tab_switch', 'fullscreen_exit', 'window_blur'];
  if (!validTypes.includes(violationType)) {
    throw ApiError.badRequest(`violationType must be one of: ${validTypes.join(', ')}`);
  }

  const io = req.app.get('io');

  const result = await proctoringService.logWarning(
    req.user.id,
    contestId,
    violationType,
    io
  );

  if (result.alreadyDisqualified) {
    return ApiResponse.send(res, 200, 'User is already disqualified', {
      alreadyDisqualified: true,
    });
  }

  ApiResponse.send(res, 200, result.message, {
    warningCount: result.warningCount,
    maxWarnings: result.maxWarnings,
    timeoutSeconds: 10,
  });
});

// @desc    Log a violation (2nd offense — auto-submit + flag)
// @route   POST /api/proctoring/violation
// @access  Private
const logViolation = asyncHandler(async (req, res) => {
  const { contestId, violationType } = req.body;

  if (!contestId || !violationType) {
    throw ApiError.badRequest('contestId and violationType are required');
  }

  const io = req.app.get('io');

  const result = await proctoringService.handleViolation(
    req.user.id,
    contestId,
    violationType,
    io
  );

  if (result.alreadyDisqualified) {
    return ApiResponse.send(res, 200, 'User is already disqualified', {
      alreadyDisqualified: true,
    });
  }

  ApiResponse.send(res, 200, result.message, {
    flagged: result.flagged,
    disqualified: result.disqualified,
    reason: result.reason,
  });
});

module.exports = {
  logWarning,
  logViolation,
};