const mongoose = require('mongoose');
const { generateInviteCode, generateShareSlug } = require('../utils/helpers');

const contestSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Contest title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },

    slug: {
      type: String,
      unique: true,
      index: true,
    },

    description: {
      type: String,
      required: [true, 'Contest description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },

    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Contest must have a creator'],
      index: true,
    },

    visibility: {
      type: String,
      enum: {
        values: ['public', 'private'],
        message: 'Visibility must be either public or private',
      },
      default: 'public',
    },

    inviteCode: {
      type: String,
      default: null,
      // Only set for private contests
    },

    shareLink: {
      type: String,
      unique: true,
    },

    startTime: {
      type: Date,
      required: [true, 'Start time is required'],
    },

    endTime: {
      type: Date,
    },

    duration: {
      type: Number, // in minutes
      required: [true, 'Duration is required'],
      min: [10, 'Duration must be at least 10 minutes'],
      max: [480, 'Duration cannot exceed 8 hours'],
    },

    problems: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Problem',
      },
    ],

    registeredUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    status: {
      type: String,
      enum: {
        values: ['draft', 'upcoming', 'live', 'ended'],
        message: 'Status must be draft, upcoming, live, or ended',
      },
      default: 'upcoming',
      index: true,
    },

    settings: {
      fullscreenRequired: {
        type: Boolean,
        default: true,
      },
      tabSwitchWarnings: {
        type: Number,
        default: 1,   // Number of warnings before auto-submit
      },
      warningTimeout: {
        type: Number,
        default: 10,   // Seconds to return after warning
      },
      autoSubmitOnViolation: {
        type: Boolean,
        default: true,
      },
    },

    participantCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// ===== MIDDLEWARE =====

// Auto-generate slug, shareLink, inviteCode, and endTime before saving
contestSchema.pre('save', function (next) {
  // Generate slug from title if new
  if (this.isNew || this.isModified('title')) {
    this.slug = generateShareSlug(this.title);
    this.shareLink = this.slug;
  }

  // Generate invite code for private contests
  if (this.visibility === 'private' && !this.inviteCode) {
    this.inviteCode = generateInviteCode();
  }

  // Calculate endTime from startTime + duration
  if (this.isModified('startTime') || this.isModified('duration')) {
    this.endTime = new Date(this.startTime.getTime() + this.duration * 60 * 1000);
  }

  // next();
});

// ===== INSTANCE METHODS =====

// Check if contest is currently live
contestSchema.methods.isLive = function () {
  const now = new Date();
  return now >= this.startTime && now <= this.endTime;
};

// Check if contest hasn't started yet
contestSchema.methods.isUpcoming = function () {
  return new Date() < this.startTime;
};

// Check if contest has ended
contestSchema.methods.hasEnded = function () {
  return new Date() > this.endTime;
};

// Check if a user is registered
contestSchema.methods.isUserRegistered = function (userId) {
  return this.registeredUsers.some(
    (id) => id.toString() === userId.toString()
  );
};

// Get time remaining in milliseconds
contestSchema.methods.getTimeRemaining = function () {
  const now = new Date().getTime();
  const end = new Date(this.endTime).getTime();
  return Math.max(0, end - now);
};

// Update status based on current time
contestSchema.methods.updateStatus = function () {
  const now = new Date();

  if (now < this.startTime) {
    this.status = 'upcoming';
  } else if (now >= this.startTime && now <= this.endTime) {
    this.status = 'live';
  } else {
    this.status = 'ended';
  }

  return this.status;
};

// Remove sensitive data for non-creators
contestSchema.methods.toPublicJSON = function () {
  const contest = this.toObject();
  delete contest.inviteCode; // Don't expose invite code publicly
  delete contest.__v;
  return contest;
};

const Contest = mongoose.model('Contest', contestSchema);

module.exports = Contest;