/**
 * PlayerStore - Manages media playback state
 * Single source of truth for player controls
 */

import { create } from 'zustand';

export interface PlayerState {
  // Playback state
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  
  // Audio controls
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  
  // Media type
  mediaType: 'audio' | 'video' | null;
  
  // UI state
  isLoading: boolean;
  error: string | null;
  isFullscreen: boolean;
}

export interface PlayerActions {
  // Playback controls
  setPlaying: (isPlaying: boolean) => void;
  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  
  // Audio controls
  setVolume: (volume: number) => void;
  setMuted: (muted: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  
  // Media type
  setMediaType: (type: 'audio' | 'video' | null) => void;
  
  // UI state
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setFullscreen: (fullscreen: boolean) => void;
  
  // Reset player state (called when switching media)
  resetPlayer: () => void;
}

export type PlayerStore = PlayerState & PlayerActions;

const INITIAL_STATE: PlayerState = {
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  isMuted: false,
  playbackRate: 1,
  mediaType: null,
  isLoading: true,
  error: null,
  isFullscreen: false,
};

export const usePlayerStore = create<PlayerStore>((set) => ({
  ...INITIAL_STATE,
  
  // Playback controls
  setPlaying: (isPlaying) => set({ isPlaying }),
  setCurrentTime: (currentTime) => set({ currentTime }),
  setDuration: (duration) => set({ duration }),
  
  // Audio controls
  setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
  setMuted: (isMuted) => set({ isMuted }),
  setPlaybackRate: (playbackRate) => set({ playbackRate: Math.max(0.25, Math.min(2, playbackRate)) }),
  
  // Media type
  setMediaType: (mediaType) => set({ mediaType }),
  
  // UI state
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setFullscreen: (isFullscreen) => set({ isFullscreen }),
  
  // Reset player state when switching media
  resetPlayer: () => set({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    isLoading: true,
    error: null,
    // Preserve: volume, isMuted, playbackRate, isFullscreen
  }),
}));
