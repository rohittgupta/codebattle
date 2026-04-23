const Registration = require('../models/Registration');
const ActivityLog = require('../models/ActivityLog');
const Contest = require('../models/Contest');
const ApiError = require('../utils/ApiError');
const submissionService = require('./submission.service');

class ProctoringService {
  // Log a warning (first tab switch / fullscreen exit)
  async logWarning(userId, contestId, violationType, io) {
    // Get registration
    const registration = await Registration.findOne({
      user: userId,
      contest: contestId,
    });

    if (!registration) {
      throw ApiError.notFound('Registration not found');
    }

    if (registration.status === 'disqualified') {
      return { alreadyDisqualified: true };
    }

    // Increment warning count
    registration.warnings += 1;
    await registration.save();

    // Log activity
    await ActivityLog.create({
      contest: contestId,
      user: userId,
      type: 'warning',
      message: `Warning #${registration.warnings}: ${violationType} detected`,
      metadata: {
        warningCount: registration.warnings,
        violationType,
      },
    });

    // Emit to admin
    if (io) {
      io.to(`contest:${contestId}:admin`).emit('admin_activity', {
        type: 'warning',
        userId,
        message: `Warning #${registration.warnings}: ${violationType}`,
        timestamp: new Date().toISOString(),
        metadata: { warningCount: registration.warnings },
      });

      io.to(`contest:${contestId}:admin`).emit('admin_user_status', {
        userId,
        warnings: registration.warnings,
        isFlagged: registration.isFlagged,
        status: registration.status,
      });
    }

    return {
      warningCount: registration.warnings,
      maxWarnings: 1, // configured in contest settings
      message: `Warning ${registration.warnings} issued. Return to fullscreen within 10 seconds.`,
    };
  }

  // Handle violation (second offense — flag + auto-submit)
  async handleViolation(userId, contestId, violationType, io) {
    const registration = await Registration.findOne({
      user: userId,
      contest: contestId,
    });

    if (!registration) {
      throw ApiError.notFound('Registration not found');
    }

    if (registration.status === 'disqualified') {
      return { alreadyDisqualified: true };
    }

    // Flag the user
    registration.isFlagged = true;
    registration.flagReason = `Auto-flagged: ${violationType} (after warning)`;
    registration.flaggedAt = new Date();
    registration.status = 'disqualified';
    await registration.save();

    // Log activity
    await ActivityLog.create({
      contest: contestId,
      user: userId,
      type: 'flag',
      message: `User flagged and disqualified: ${violationType}`,
      metadata: {
        violationType,
        autoFlagged: true,
      },
    });

    // Auto-submit all remaining problems
    await submissionService.autoSubmitAll(userId, contestId, io);

    // Log auto-submit activity
    await ActivityLog.create({
      contest: contestId,
      user: userId,
      type: 'auto_submit',
      message: 'All remaining problems auto-submitted due to violation',
      metadata: {
        violationType,
      },
    });

    // Emit to admin
    if (io) {
      io.to(`contest:${contestId}:admin`).emit('admin_activity', {
        type: 'flag',
        userId,
        message: `User FLAGGED and DISQUALIFIED: ${violationType}`,
        timestamp: new Date().toISOString(),
      });

      io.to(`contest:${contestId}:admin`).emit('admin_user_status', {
        userId,
        warnings: registration.warnings,
        isFlagged: true,
        status: 'disqualified',
      });
    }

    return {
      flagged: true,
      disqualified: true,
      reason: violationType,
      message: 'You have been flagged and disqualified due to proctoring violation.',
    };
  }

  // Log general activity (join, leave, disconnect, etc.)
  async logActivity(userId, contestId, type, message, metadata = {}) {
    const log = await ActivityLog.create({
      contest: contestId,
      user: userId,
      type,
      message,
      metadata,
    });

    return log;
  }

  // Admin: manually flag a user
  async manualFlag(userId, contestId, reason, adminId) {
    const contest = await Contest.findById(contestId);
    if (!contest) {
      throw ApiError.notFound('Contest not found');
    }

    // Verify admin is the contest creator
    if (contest.creator.toString() !== adminId.toString()) {
      throw ApiError.forbidden('Only the contest creator can flag users');
    }

    const registration = await Registration.findOne({
      user: userId,
      contest: contestId,
    });

    if (!registration) {
      throw ApiError.notFound('User is not registered for this contest');
    }

    registration.isFlagged = true;
    registration.flagReason = `Manual flag by admin: ${reason}`;
    registration.flaggedAt = new Date();
    registration.status = 'disqualified';
    await registration.save();

    // Log activity
    await ActivityLog.create({
      contest: contestId,
      user: userId,
      type: 'flag',
      message: `Manually flagged by admin: ${reason}`,
      metadata: {
        adminId,
        reason,
        manual: true,
      },
    });

    return registration;
  }

  // Get all activity logs for a contest
  async getContestActivity(contestId, query = {}) {
    const { type, page = 1, limit = 50 } = query;

    const filter = { contest: contestId };
    if (type) {
      filter.type = type;
    }

    const skip = (page - 1) * limit;

    const logs = await ActivityLog.find(filter)
      .populate('user', 'username displayName')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await ActivityLog.countDocuments(filter);

    return {
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  // Get activity for a specific user in a contest
  async getUserActivity(userId, contestId) {
    const logs = await ActivityLog.find({
      user: userId,
      contest: contestId,
    })
      .sort({ timestamp: -1 })
      .lean();

    const registration = await Registration.findOne({
      user: userId,
      contest: contestId,
    })
      .populate('user', 'username displayName rating')
      .lean();

    return {
      user: registration ? registration.user : null,
      registration: registration
        ? {
            status: registration.status,
            warnings: registration.warnings,
            isFlagged: registration.isFlagged,
            flagReason: registration.flagReason,
            totalScore: registration.totalScore,
            problemsSolved: registration.problemsSolved,
          }
        : null,
      activity: logs,
    };
  }
}

module.exports = new ProctoringService();