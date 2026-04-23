const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    contest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      required: [true, 'Activity must belong to a contest'],
      index: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Activity must have a user'],
      index: true,
    },

    type: {
      type: String,
      enum: {
        values: [
          'join',            // User joined the contest
          'leave',           // User left / disconnected
          'submit',          // User submitted code
          'warning',         // Tab switch warning issued
          'flag',            // User flagged (manual or auto)
          'tab_switch',      // Tab switch detected
          'fullscreen_exit', // Fullscreen exit detected
          'auto_submit',     // Auto-submitted due to violation
          'disconnect',      // Socket disconnected
          'reconnect',       // Socket reconnected
        ],
        message: 'Invalid activity type',
      },
      required: true,
      index: true,
    },

    message: {
      type: String,
      required: [true, 'Activity message is required'],
      maxlength: 500,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
      // Can store additional data like:
      // { problemId: "...", language: "cpp" } for submissions
      // { warningCount: 1 } for warnings
      // { reason: "tab_switch" } for flags
    },

    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false, // We use our own timestamp field
  }
);

// Compound index for querying activity in a contest
activityLogSchema.index({ contest: 1, timestamp: -1 });
activityLogSchema.index({ contest: 1, user: 1, timestamp: -1 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

module.exports = ActivityLog;