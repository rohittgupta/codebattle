const { v4: uuidv4 } = require('uuid');
const slugify = require('slugify');
const crypto = require('crypto');

// Generate a unique invite code for private contests
const generateInviteCode = () => {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
  // Output example: "A3F2B1C4"
};

// Generate a unique share link slug
const generateShareSlug = (title) => {
  const base = slugify(title, { lower: true, strict: true });
  const uniquePart = uuidv4().split('-')[0]; // first segment of uuid
  return `${base}-${uniquePart}`;
  // Output example: "weekly-challenge-42-a3f2b1c4"
};

// Generate a unique contest ID for URLs
const generateContestId = () => {
  return uuidv4().split('-').slice(0, 2).join('');
  // Output example: "a3f2b1c4e5d6"
};

// Convert problem index to letter (0 -> A, 1 -> B, etc.)
const indexToLetter = (index) => {
  return String.fromCharCode(65 + index);
};

// Convert letter to index (A -> 0, B -> 1, etc.)
const letterToIndex = (letter) => {
  return letter.charCodeAt(0) - 65;
};

// Calculate time remaining in milliseconds
const getTimeRemaining = (endTime) => {
  const now = new Date().getTime();
  const end = new Date(endTime).getTime();
  return Math.max(0, end - now);
};

// Format milliseconds to HH:MM:SS
const formatTime = (ms) => {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

// Sanitize user input — extra layer beyond middleware
const sanitizeInput = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/[<>]/g, '') // Remove angle brackets
    .trim();
};

module.exports = {
  generateInviteCode,
  generateShareSlug,
  generateContestId,
  indexToLetter,
  letterToIndex,
  getTimeRemaining,
  formatTime,
  sanitizeInput,
};