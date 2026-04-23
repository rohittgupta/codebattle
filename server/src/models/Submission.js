const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Submission must have a user'],
      index: true,
    },

    contest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      required: [true, 'Submission must belong to a contest'],
      index: true,
    },

    problem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: [true, 'Submission must be for a problem'],
      index: true,
    },

    code: {
      type: String,
      required: [true, 'Code is required'],
      maxlength: [50000, 'Code cannot exceed 50000 characters'],
    },

    language: {
      type: String,
      required: [true, 'Programming language is required'],
      enum: {
        values: ['cpp', 'python', 'java', 'javascript'],
        message: 'Language must be cpp, python, java, or javascript',
      },
    },

    status: {
      type: String,
      enum: {
        values: ['pending', 'accepted', 'wrong_answer'],
        message: 'Status must be pending, accepted, or wrong_answer',
      },
      default: 'pending',
    },

    points: {
      type: Number,
      default: 0,
    },

    submittedAt: {
      type: Date,
      default: Date.now,
    },

    processedAt: {
      type: Date,
      default: null,
    },

    // Was this submission auto-submitted due to violation?
    isAutoSubmitted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for querying user's submissions in a contest
submissionSchema.index({ user: 1, contest: 1 });
submissionSchema.index({ user: 1, contest: 1, problem: 1 });

const Submission = mongoose.model('Submission', submissionSchema);

module.exports = Submission;