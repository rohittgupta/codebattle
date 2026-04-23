const express = require('express');
const router = express.Router();
const {
  createContest,
  getAllContests,
  getContest,
  updateContest,
  deleteContest,
  registerForContest,
  joinPrivateContest,
  getParticipants,
  getMyContests,
} = require('../controllers/contest.controller');
const { protect, optionalAuth } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

// Public routes
router.get('/', getAllContests);

// Protected routes (must be logged in)
router.post('/', protect, validate(schemas.createContest), createContest);
router.get('/my/all', protect, getMyContests);
router.post('/join-private', protect, joinPrivateContest);

// Routes with identifier param (ID or slug)
router.get('/:identifier', optionalAuth, getContest);
router.put('/:id', protect, updateContest);
router.delete('/:id', protect, deleteContest);

// Contest registration
router.post('/:id/register', protect, registerForContest);
router.get('/:id/participants', protect, getParticipants);

module.exports = router;