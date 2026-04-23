const Registration = require('../models/Registration');
const ActivityLog = require('../models/ActivityLog');
const Contest = require('../models/Contest');
const submissionService = require('../services/submission.service');

const setupProctoring = (io, socket) => {
  // ===== TAB SWITCH DETECTED =====
  socket.on('tab_switch', async (data) => {
    try {
      const { contestId } = data;
      const userId = socket.userId;

      if (!contestId) {
        return socket.emit('error', { message: 'contestId is required' });
      }

      console.log(`⚠️  Tab switch detected: ${socket.user.username} in contest ${contestId}`);

      // Get registration
      const registration = await Registration.findOne({
        user: userId,
        contest: contestId,
      });

      if (!registration) return;

      // Already disqualified — ignore
      if (registration.status === 'disqualified') {
        return socket.emit('already_disqualified', {
          message: 'You are already disqualified',
        });
      }

      // Log the tab switch activity
      await ActivityLog.create({
        contest: contestId,
        user: userId,
        type: 'tab_switch',
        message: `Tab switch detected (Warning count: ${registration.warnings})`,
        metadata: {
          currentWarnings: registration.warnings,
        },
      });

      // Check warning count
      if (registration.warnings === 0) {
        // FIRST OFFENSE → Issue warning
        registration.warnings = 1;
        await registration.save();

        // Log warning
        await ActivityLog.create({
          contest: contestId,
          user: userId,
          type: 'warning',
          message: `Warning #1 issued: Tab switch. 10 seconds to return.`,
          metadata: { warningCount: 1, violationType: 'tab_switch' },
        });

        // Notify user — show warning overlay with 10s countdown
        socket.emit('warning_issued', {
          contestId,
          warningCount: 1,
          maxWarnings: 1,
          timeoutSeconds: 10,
          message: 'Tab switch detected! Return to fullscreen within 10 seconds or you will be disqualified.',
        });

        // Notify admin
        io.to(`contest:${contestId}:admin`).emit('admin_activity', {
          type: 'warning',
          userId,
          username: socket.user.username,
          message: `⚠️ WARNING issued to ${socket.user.displayName}: Tab switch detected`,
          timestamp: new Date().toISOString(),
          metadata: { warningCount: 1 },
        });

        io.to(`contest:${contestId}:admin`).emit('admin_user_status', {
          userId,
          username: socket.user.username,
          displayName: socket.user.displayName,
          warnings: 1,
          isFlagged: false,
          status: registration.status,
        });

        console.log(`⚠️  Warning #1 issued to ${socket.user.username}`);
      } else {
        // SECOND OFFENSE → Flag + Auto-submit + Disqualify
        await handleDisqualification(io, socket, contestId, userId, 'tab_switch');
      }
    } catch (error) {
      console.error('Error in tab_switch:', error.message);
    }
  });

  // ===== FULLSCREEN EXIT DETECTED =====
  socket.on('fullscreen_exit', async (data) => {
    try {
      const { contestId } = data;
      const userId = socket.userId;

      if (!contestId) {
        return socket.emit('error', { message: 'contestId is required' });
      }

      console.log(`⚠️  Fullscreen exit detected: ${socket.user.username} in contest ${contestId}`);

      const registration = await Registration.findOne({
        user: userId,
        contest: contestId,
      });

      if (!registration) return;

      if (registration.status === 'disqualified') {
        return socket.emit('already_disqualified', {
          message: 'You are already disqualified',
        });
      }

      // Log activity
      await ActivityLog.create({
        contest: contestId,
        user: userId,
        type: 'fullscreen_exit',
        message: `Fullscreen exit detected (Warning count: ${registration.warnings})`,
        metadata: { currentWarnings: registration.warnings },
      });

      if (registration.warnings === 0) {
        // FIRST OFFENSE → Warning
        registration.warnings = 1;
        await registration.save();

        await ActivityLog.create({
          contest: contestId,
          user: userId,
          type: 'warning',
          message: `Warning #1 issued: Fullscreen exit. 10 seconds to return.`,
          metadata: { warningCount: 1, violationType: 'fullscreen_exit' },
        });

        socket.emit('warning_issued', {
          contestId,
          warningCount: 1,
          maxWarnings: 1,
          timeoutSeconds: 10,
          message: 'Fullscreen exit detected! Return to fullscreen within 10 seconds or you will be disqualified.',
        });

        io.to(`contest:${contestId}:admin`).emit('admin_activity', {
          type: 'warning',
          userId,
          username: socket.user.username,
          message: `⚠️ WARNING issued to ${socket.user.displayName}: Fullscreen exit`,
          timestamp: new Date().toISOString(),
          metadata: { warningCount: 1 },
        });

        io.to(`contest:${contestId}:admin`).emit('admin_user_status', {
          userId,
          username: socket.user.username,
          displayName: socket.user.displayName,
          warnings: 1,
          isFlagged: false,
          status: registration.status,
        });

        console.log(`⚠️  Warning #1 issued to ${socket.user.username} (fullscreen exit)`);
      } else {
        // SECOND OFFENSE
        await handleDisqualification(io, socket, contestId, userId, 'fullscreen_exit');
      }
    } catch (error) {
      console.error('Error in fullscreen_exit:', error.message);
    }
  });

  // ===== WINDOW BLUR (Lost Focus) =====
  socket.on('window_blur', async (data) => {
    try {
      const { contestId } = data;
      const userId = socket.userId;

      if (!contestId) return;

      const registration = await Registration.findOne({
        user: userId,
        contest: contestId,
      });

      if (!registration || registration.status === 'disqualified') return;

      // Log but don't warn for blur alone (it's covered by tab_switch)
      await ActivityLog.create({
        contest: contestId,
        user: userId,
        type: 'tab_switch',
        message: `Window blur detected`,
        metadata: { subType: 'window_blur' },
      });

      // Notify admin only
      io.to(`contest:${contestId}:admin`).emit('admin_activity', {
        type: 'tab_switch',
        userId,
        username: socket.user.username,
        message: `${socket.user.displayName}: Window lost focus`,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in window_blur:', error.message);
    }
  });

  // ===== USER RETURNED TO SCREEN (after warning) =====
  socket.on('return_to_screen', async (data) => {
    try {
      const { contestId } = data;
      const userId = socket.userId;

      if (!contestId) return;

      // Log that user returned
      await ActivityLog.create({
        contest: contestId,
        user: userId,
        type: 'reconnect',
        message: `${socket.user.displayName} returned to fullscreen after warning`,
        metadata: { action: 'returned_after_warning' },
      });

      // Notify admin
      io.to(`contest:${contestId}:admin`).emit('admin_activity', {
        type: 'reconnect',
        userId,
        username: socket.user.username,
        message: `✅ ${socket.user.displayName} returned to fullscreen`,
        timestamp: new Date().toISOString(),
      });

      // Confirm to user
      socket.emit('return_acknowledged', {
        contestId,
        message: 'Welcome back. Be careful — next violation will disqualify you.',
      });

      console.log(`✅ ${socket.user.username} returned to screen in contest ${contestId}`);
    } catch (error) {
      console.error('Error in return_to_screen:', error.message);
    }
  });

  // ===== WARNING TIMEOUT EXPIRED (user didn't return in 10s) =====
  socket.on('warning_timeout_expired', async (data) => {
    try {
      const { contestId } = data;
      const userId = socket.userId;

      if (!contestId) return;

      console.log(`❌ Warning timeout expired for ${socket.user.username} — auto-disqualifying`);

      await handleDisqualification(io, socket, contestId, userId, 'warning_timeout_expired');
    } catch (error) {
      console.error('Error in warning_timeout_expired:', error.message);
    }
  });
};

// ===== DISQUALIFICATION HANDLER =====
// Shared logic for flagging + auto-submitting + disqualifying
const handleDisqualification = async (io, socket, contestId, userId, violationType) => {
  try {
    const registration = await Registration.findOne({
      user: userId,
      contest: contestId,
    });

    if (!registration || registration.status === 'disqualified') {
      return;
    }

    // Flag the user
    registration.isFlagged = true;
    registration.flagReason = `Auto-flagged: ${violationType} (violation after warning)`;
    registration.flaggedAt = new Date();
    registration.isAutoSubmitted = true;
    registration.autoSubmittedAt = new Date();
    registration.status = 'disqualified';
    await registration.save();

    // Log flag
    await ActivityLog.create({
      contest: contestId,
      user: userId,
      type: 'flag',
      message: `🚩 User FLAGGED and DISQUALIFIED: ${violationType}`,
      metadata: {
        violationType,
        autoFlagged: true,
        warnings: registration.warnings,
      },
    });

    // Auto-submit all remaining problems
    await submissionService.autoSubmitAll(userId, contestId, io);

    // Log auto-submit
    await ActivityLog.create({
      contest: contestId,
      user: userId,
      type: 'auto_submit',
      message: `All remaining problems auto-submitted due to: ${violationType}`,
      metadata: { violationType },
    });

    // Notify the user
    socket.emit('user_flagged', {
      contestId,
      flagged: true,
      disqualified: true,
      reason: violationType,
      message: 'You have been disqualified due to proctoring violation. All solutions have been auto-submitted.',
    });

    socket.emit('user_auto_submitted', {
      contestId,
      reason: `Proctoring violation: ${violationType}`,
    });

    // Notify admin room
    io.to(`contest:${contestId}:admin`).emit('admin_activity', {
      type: 'flag',
      userId,
      username: socket.user.username,
      message: `🚩 ${socket.user.displayName} FLAGGED & DISQUALIFIED: ${violationType}`,
      timestamp: new Date().toISOString(),
      metadata: {
        violationType,
        warnings: registration.warnings,
      },
    });

    io.to(`contest:${contestId}:admin`).emit('admin_user_status', {
      userId,
      username: socket.user.username,
      displayName: socket.user.displayName,
      warnings: registration.warnings,
      isFlagged: true,
      status: 'disqualified',
      flagReason: violationType,
    });

    // Notify contest room (leaderboard will show flag)
    io.to(`contest:${contestId}`).emit('participant_flagged', {
      userId,
      username: socket.user.username,
    });

    console.log(`🚩 ${socket.user.username} DISQUALIFIED in contest ${contestId}: ${violationType}`);
  } catch (error) {
    console.error('Error in handleDisqualification:', error.message);
  }
};

module.exports = {
  setupProctoring,
  handleDisqualification,
};