const mongoose = require('mongoose');

const sampleIOSchema = new mongoose.Schema(
  {
    input: {
      type: String,
      required: [true, 'Sample input is required'],
    },
    output: {
      type: String,
      required: [true, 'Sample output is required'],
    },
    explanation: {
      type: String,
      default: '',
    },
  },
  { _id: false } // Don't create separate IDs for sub-documents
);

const problemSchema = new mongoose.Schema(
  {
    contest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      required: [true, 'Problem must belong to a contest'],
      index: true,
    },

    letter: {
      type: String,
      required: [true, 'Problem letter is required'],
      match: [/^[A-Z]$/, 'Letter must be a single uppercase letter (A-Z)'],
      // e.g., A, B, C, D, E
    },

    title: {
      type: String,
      required: [true, 'Problem title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },

    description: {
      type: String,
      required: [true, 'Problem description is required'],
      trim: true,
    },

    constraints: {
      type: String,
      default: '',
      // e.g., "1 ≤ n ≤ 1000\nTime Limit: 2 seconds"
    },

    sampleInputs: {
      type: [sampleIOSchema],
      validate: {
        validator: function (v) {
          return v.length >= 1;
        },
        message: 'At least one sample input/output is required',
      },
    },

    points: {
      type: Number,
      required: [true, 'Points value is required'],
      min: [50, 'Points must be at least 50'],
      max: [5000, 'Points cannot exceed 5000'],
    },

    difficulty: {
      type: String,
      enum: {
        values: ['easy', 'medium', 'hard'],
        message: 'Difficulty must be easy, medium, or hard',
      },
      required: [true, 'Difficulty is required'],
    },

    solvedBy: {
      type: Number,
      default: 0,
    },

    attemptedBy: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index — each letter must be unique within a contest
problemSchema.index({ contest: 1, letter: 1 }, { unique: true });

const Problem = mongoose.model('Problem', problemSchema);

module.exports = Problem;