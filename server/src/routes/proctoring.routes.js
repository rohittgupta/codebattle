const express = require('express');
const router = express.Router();
const {
  logWarning,
  logViolation,
} = require('../controllers/proctoring.controller');
const { protect } = require('../middleware/auth');

// Log a warning (1st offense)
router.post('/warning', protect, logWarning);

// Log a violation (2nd offense — flag + auto-submit)
router.post('/violation', protect, logViolation);

module.exports = router;