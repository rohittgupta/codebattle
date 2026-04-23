const express = require('express');
const router = express.Router();
const {
  getActivity,
  getUsers,
  getUserActivity,
  flagUser,
  getAdminStats,
} = require('../controllers/admin.controller');
const { protect } = require('../middleware/auth');

// All admin routes require authentication
// Contest creator verification happens inside each controller

// Admin dashboard stats
router.get('/:contestId/stats', protect, getAdminStats);

// Activity logs
router.get('/:contestId/activity', protect, getActivity);

// Users management
router.get('/:contestId/users', protect, getUsers);
router.get('/:contestId/users/:userId', protect, getUserActivity);

// Flag user
router.post('/:contestId/flag/:userId', protect, flagUser);

module.exports = router;