const express = require('express');
const router = express.Router();
const {
  submitCode,
  getMySubmissions,
  getSubmission,
} = require('../controllers/submission.controller');
const { protect } = require('../middleware/auth');
const { submissionLimiter } = require('../middleware/rateLimiter');

// Submit code (rate limited)
router.post('/', protect, submissionLimiter, submitCode);

// Get my submissions for a contest
router.get('/my/:contestId', protect, getMySubmissions);

// Get single submission by ID
router.get('/:id', protect, getSubmission);

module.exports = router;