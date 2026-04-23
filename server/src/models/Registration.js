const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Registration must have a user'],
      index: true,
    },

    contest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      required: [true, 'Registration must be for a contest'],
      index: true,
    },

    registeredAt: {
      type: Date,
      default: Date.now,
    },

    warnings: {
      type: Number,
      default: 0,
      min: 0,
    },

    isFlagged: {
      type: Boolean,
      default: false,
      index: true,
    },

    flagReason: {
      type: String,
      default: null,
      // e.g., "Tab switch violation", "Fullscreen exit", "Manual flag by admin"
    },

    flaggedAt: {
      type: Date,
      default: null,
    },

    isAutoSubmitted: {
      type: Boolean,
      default: false,
    },

    autoSubmittedAt: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: {
        values: ['registered', 'participating', 'finished', 'disqualified'],
        message: 'Status must be registered, participating, finished, or disqualified',
      },
      default: 'registered',
    },

    // Track total score for this user in this contest
    totalScore: {
      type: Number,
      default: 0,
    },

    // Track number of problems solved
    problemsSolved: {
      type: Number,
      default: 0,
    },

    // Track penalty time (total time of accepted submissions from contest start)
    penaltyTime: {
      type: Number,
      default: 0, // in minutes
    },

    // Track which problems are solved
    solvedProblems: [
      {
        problem: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Problem',
        },
        solvedAt: {
          type: Date,
        },
        points: {
          type: Number,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Compound unique index — one registration per user per contest
registrationSchema.index({ user: 1, contest: 1 }, { unique: true });

// Index for leaderboard sorting
registrationSchema.index({ contest: 1, totalScore: -1, penaltyTime: 1 });

const Registration = mongoose.model('Registration', registrationSchema);

module.exports = Registration;