// Wraps async controller functions to catch errors automatically
// Without this, we'd need try-catch in EVERY controller

const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = asyncHandler;