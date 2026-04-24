import { io, Socket } from 'socket.io-client';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:5000';

let socket: Socket | null = null;

export const getSocket = (): Socket | null => socket;

// export const connectSocket = (): Socket => {
//   if (socket?.connected) return socket;

//   socket = io(WS_URL, {
//     withCredentials: true,
//     transports: ['polling', 'websocket'], // Start with polling (sends cookies reliably), then upgrade
//     reconnection: true,
//     reconnectionAttempts: 10,
//     reconnectionDelay: 1000,
//     reconnectionDelayMax: 5000,
//     timeout: 10000,
//   });

//   socket.on('connect', () => {
//     console.log('🔌 Socket connected:', socket?.id);
//   });

//   socket.on('connect_error', (error) => {
//     console.error('🔌 Socket connection error:', error.message);
//   });

//   socket.on('disconnect', (reason) => {
//     console.log('🔌 Socket disconnected:', reason);
//   });

//   return socket;
// };

export const connectSocket = (): Socket => {
  if (socket?.connected) return socket;

  // Don't connect if no cookies (not logged in)
  if (typeof document !== 'undefined' && !document.cookie.includes('token=')) {
    console.log('🔌 Socket: No auth token, skipping connection');
    return socket as any;
  }

  socket = io(WS_URL, {
    withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 10000,
  });

  socket.on('connect', () => {
    console.log('🔌 Socket connected:', socket?.id);
  });

  socket.on('connect_error', (error) => {
    console.error('🔌 Socket connection error:', error.message);
  });

  socket.on('disconnect', (reason) => {
    console.log('🔌 Socket disconnected:', reason);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// ===== CONTEST ROOM =====
export const joinContest = (contestId: string) => {
  socket?.emit('join_contest', { contestId });
};

export const leaveContest = (contestId: string) => {
  socket?.emit('leave_contest', { contestId });
};

export const requestTimerSync = (contestId: string) => {
  socket?.emit('request_timer_sync', { contestId });
};

export const requestLeaderboard = (contestId: string) => {
  socket?.emit('request_leaderboard', { contestId });
};

export const sendHeartbeat = (contestId: string) => {
  socket?.emit('heartbeat', { contestId });
};

// ===== PROCTORING =====
export const emitTabSwitch = (contestId: string) => {
  socket?.emit('tab_switch', { contestId });
};

export const emitFullscreenExit = (contestId: string) => {
  socket?.emit('fullscreen_exit', { contestId });
};

export const emitWindowBlur = (contestId: string) => {
  socket?.emit('window_blur', { contestId });
};

export const emitReturnToScreen = (contestId: string) => {
  socket?.emit('return_to_screen', { contestId });
};

export const emitWarningTimeoutExpired = (contestId: string) => {
  socket?.emit('warning_timeout_expired', { contestId });
};

export default socket;