const express = require('express');
const router = express.Router();
const {
  createProblem,
  getProblems,
  getProblem,
  updateProblem,
  deleteProblem,
} = require('../controllers/problem.controller');
const { protect } = require('../middleware/auth');
const { validate, schemas } = require('../middleware/validate');

// All problem routes are nested under a contestId

// Get all problems for a contest
router.get('/:contestId', protect, getProblems);

// Get single problem
router.get('/:contestId/:problemId', protect, getProblem);

// Create problem (contest creator only)
router.post('/:contestId', protect, validate(schemas.createProblem), createProblem);

// Update problem (contest creator only)
router.put('/:contestId/:problemId', protect, updateProblem);

// Delete problem (contest creator only)
router.delete('/:contestId/:problemId', protect, deleteProblem);

module.exports = router;