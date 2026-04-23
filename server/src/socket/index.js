const { setupContestRoom, onlineUsers, socketMap, getOnlineCount, getOnlineUserIds } = require('./contestRoom');
const { setupLeaderboard, broadcastLeaderboardUpdate } = require('./leaderboard');
const { setupProctoring } = require('./proctoring');
const Contest = require('../models/Contest');

// Store contest timers
const contestTimers = new Map();

const setupSocketHandlers = (io) => {
  // ===== CONNECTION HANDLER =====
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} (User: ${socket.user.username})`);

    // Join personal room immediately
    socket.join(`user:${socket.userId}`);

    // Send connection confirmation
    socket.emit('connected', {
      message: 'Connected to CodeBattle server',
      userId: socket.userId,
      username: socket.user.username,
      timestamp: new Date().toISOString(),
    });

    // ===== REGISTER ALL EVENT HANDLERS =====
    setupContestRoom(io, socket);
    setupLeaderboard(io, socket);
    setupProctoring(io, socket);

    // ===== PING TEST (for debugging) =====
    socket.on('ping_test', (data) => {
      socket.emit('pong_test', {
        message: 'Socket connection working!',
        receivedData: data,
        user: socket.user.username,
        timestamp: new Date().toISOString(),
      });
    });

    // ===== GET ONLINE USERS FOR A CONTEST =====
    socket.on('get_online_users', (data) => {
      const { contestId } = data;
      if (!contestId) return;

      socket.emit('online_users', {
        contestId,
        count: getOnlineCount(contestId),
        users: getOnlineUserIds(contestId),
      });
    });

    // ===== DISCONNECT =====
    socket.on('disconnect', (reason) => {
      console.log(`🔌 Socket disconnected: ${socket.id} (User: ${socket.user.username}, Reason: ${reason})`);
      // Cleanup is handled in contestRoom.js disconnect handler
    });

    // ===== ERROR HANDLER =====
    socket.on('error', (error) => {
      console.error(`Socket error for ${socket.user.username}:`, error.message);
    });
  });

  // ===== CONTEST AUTO-START / AUTO-END TIMER =====
  startContestMonitor(io);

  // ===== PERIODIC LEADERBOARD BROADCAST =====
  startLeaderboardBroadcaster(io);

  console.log('✅ Socket event handlers registered');
};

// ===== CONTEST STATUS MONITOR =====
// Checks every 10 seconds if any contest needs to start or end
const startContestMonitor = (io) => {
  const CHECK_INTERVAL = 10000; // 10 seconds

  setInterval(async () => {
    try {
      // Find contests that should be live now but aren't marked as such
      const now = new Date();

      // Start upcoming contests
      const contestsToStart = await Contest.find({
        status: 'upcoming',
        startTime: { $lte: now },
        endTime: { $gt: now },
      });

      for (const contest of contestsToStart) {
        contest.status = 'live';
        await contest.save();

        // Notify all participants
        io.to(`contest:${contest._id}`).emit('contest_started', {
          contestId: contest._id,
          title: contest.title,
          startTime: contest.startTime,
          endTime: contest.endTime,
          message: 'Contest has started! Good luck!',
        });

        // Notify admin
        io.to(`contest:${contest._id}:admin`).emit('admin_activity', {
          type: 'join',
          message: `🏁 Contest "${contest.title}" has STARTED`,
          timestamp: new Date().toISOString(),
        });

        console.log(`🏁 Contest started: ${contest.title}`);
      }

      // End live contests
      const contestsToEnd = await Contest.find({
        status: 'live',
        endTime: { $lte: now },
      });

      for (const contest of contestsToEnd) {
        contest.status = 'ended';
        await contest.save();

        // Notify all participants
        io.to(`contest:${contest._id}`).emit('contest_ended', {
          contestId: contest._id,
          title: contest.title,
          message: 'Contest has ended! Check the final leaderboard.',
        });

        // Broadcast final leaderboard
        await broadcastLeaderboardUpdate(io, contest._id.toString());

        // Notify admin
        io.to(`contest:${contest._id}:admin`).emit('admin_activity', {
          type: 'leave',
          message: `🏁 Contest "${contest.title}" has ENDED`,
          timestamp: new Date().toISOString(),
        });

        console.log(`🏁 Contest ended: ${contest.title}`);
      }
    } catch (error) {
      // Silent fail — don't crash the server
      if (error.message !== 'no contests') {
        console.error('Contest monitor error:', error.message);
      }
    }
  }, CHECK_INTERVAL);

  console.log('✅ Contest status monitor started (checking every 10s)');
};

// ===== PERIODIC LEADERBOARD BROADCASTER =====
// Broadcasts leaderboard every 30 seconds for all live contests
const startLeaderboardBroadcaster = (io) => {
  const BROADCAST_INTERVAL = 30000; // 30 seconds

  setInterval(async () => {
    try {
      const liveContests = await Contest.find({ status: 'live' }).lean();

      for (const contest of liveContests) {
        const contestId = contest._id.toString();

        // Only broadcast if someone is online
        if (getOnlineCount(contestId) > 0) {
          await broadcastLeaderboardUpdate(io, contestId);
        }
      }
    } catch (error) {
      // Silent fail
      if (error.message !== 'no contests') {
        console.error('Leaderboard broadcaster error:', error.message);
      }
    }
  }, BROADCAST_INTERVAL);

  console.log('✅ Leaderboard broadcaster started (every 30s for live contests)');
};

module.exports = { setupSocketHandlers };