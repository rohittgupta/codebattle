const validator = require('validator');
const ApiError = require('../utils/ApiError');

// Reusable validation middleware factory
// Usage: validate(validationSchema) where schema defines rules per field

const validate = (schema) => {
  return (req, res, next) => {
    const errors = [];

    for (const [field, rules] of Object.entries(schema)) {
      const value = req.body[field];

      for (const rule of rules) {
        const error = rule(value, field);
        if (error) {
          errors.push(error);
          break; // Stop at first error for this field
        }
      }
    }

    if (errors.length > 0) {
      // console.log('🔍 VALIDATION DEBUG:');
      // console.log('  Body received:', JSON.stringify(req.body, null, 2));
      // console.log('  Errors:', errors);
      return next(new ApiError(400, 'Validation failed', errors));
    }

    next();
  };
};

// ===== VALIDATION RULES (reusable) =====

const rules = {
  // Field is required
  required: (value, field) => {
    if (value === undefined || value === null || value === '') {
      return `${field} is required`;
    }
    return null;
  },

  // Must be a string
  isString: (value, field) => {
    if (value !== undefined && typeof value !== 'string') {
      return `${field} must be a string`;
    }
    return null;
  },

  // Minimum length
  minLength: (min) => (value, field) => {
    if (value && value.length < min) {
      return `${field} must be at least ${min} characters`;
    }
    return null;
  },

  // Maximum length
  maxLength: (max) => (value, field) => {
    if (value && value.length > max) {
      return `${field} must not exceed ${max} characters`;
    }
    return null;
  },

  // Must be valid email
  isEmail: (value, field) => {
    if (value && !validator.isEmail(value)) {
      return `${field} must be a valid email address`;
    }
    return null;
  },

  // Must be alphanumeric (with underscores)
  isAlphanumeric: (value, field) => {
    if (value && !/^[a-zA-Z0-9_]+$/.test(value)) {
      return `${field} must contain only letters, numbers, and underscores`;
    }
    return null;
  },

  // Must be one of allowed values
  isIn: (allowedValues) => (value, field) => {
    if (value && !allowedValues.includes(value)) {
      return `${field} must be one of: ${allowedValues.join(', ')}`;
    }
    return null;
  },

  // Must be a valid date
  // Accepts ISO 8601 and datetime-local format (YYYY-MM-DDTHH:mm)
  isDate: (value, field) => {
    if (value) {
      const dateStr = String(value);
      const isValid = validator.isISO8601(dateStr) || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dateStr);
      if (!isValid) {
        return `${field} must be a valid date`;
      }
    }
    return null;
  },

  // Must be a positive number (also accepts numeric strings from form selects)
  isPositiveNumber: (value, field) => {
    if (value !== undefined) {
      const num = Number(value);
      if (isNaN(num) || num <= 0) {
        return `${field} must be a positive number`;
      }
    }
    return null;
  },

  // Must be a valid MongoDB ObjectId
  isMongoId: (value, field) => {
    if (value && !validator.isMongoId(String(value))) {
      return `${field} must be a valid ID`;
    }
    return null;
  },
};

// ===== PRE-BUILT VALIDATION SCHEMAS =====

const schemas = {
  register: {
    username: [rules.required, rules.isString, rules.minLength(3), rules.maxLength(30), rules.isAlphanumeric],
    email: [rules.required, rules.isString, rules.isEmail],
    password: [rules.required, rules.isString, rules.minLength(6), rules.maxLength(128)],
    displayName: [rules.required, rules.isString, rules.minLength(2), rules.maxLength(50)],
  },

  login: {
    email: [rules.required, rules.isString, rules.isEmail],
    password: [rules.required, rules.isString],
  },

  createContest: {
    title: [rules.required, rules.isString, rules.minLength(3), rules.maxLength(100)],
    description: [rules.required, rules.isString, rules.minLength(10), rules.maxLength(2000)],
    startTime: [rules.required, rules.isDate],
    duration: [rules.required, rules.isPositiveNumber],
    visibility: [rules.required, rules.isIn(['public', 'private'])],
  },

  createProblem: {
    title: [rules.required, rules.isString, rules.minLength(3), rules.maxLength(100)],
    description: [rules.required, rules.isString, rules.minLength(10)],
    points: [rules.required, rules.isPositiveNumber],
    difficulty: [rules.required, rules.isIn(['easy', 'medium', 'hard'])],
  },

  submitCode: {
    code: [rules.required, rules.isString],
    language: [rules.required, rules.isIn(['cpp', 'python', 'java', 'javascript'])],
  },
};

module.exports = {
  validate,
  rules,
  schemas,
};