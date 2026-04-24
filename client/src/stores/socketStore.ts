import { create } from 'zustand';

interface SocketState {
  isConnected: boolean;
  onlineCount: number;
  warnings: number;
  isFlagged: boolean;
  isDisqualified: boolean;

  setConnected: (value: boolean) => void;
  setOnlineCount: (count: number) => void;
  setWarnings: (count: number) => void;
  setFlagged: (value: boolean) => void;
  setDisqualified: (value: boolean) => void;
  reset: () => void;
}

export const useSocketStore = create<SocketState>((set) => ({
  isConnected: false,
  onlineCount: 0,
  warnings: 0,
  isFlagged: false,
  isDisqualified: false,

  setConnected: (value) => set({ isConnected: value }),
  setOnlineCount: (count) => set({ onlineCount: count }),
  setWarnings: (count) => set({ warnings: count }),
  setFlagged: (value) => set({ isFlagged: value }),
  setDisqualified: (value) => set({ isDisqualified: value }),
  reset: () =>
    set({
      isConnected: false,
      onlineCount: 0,
      warnings: 0,
      isFlagged: false,
      isDisqualified: false,
    }),
}));