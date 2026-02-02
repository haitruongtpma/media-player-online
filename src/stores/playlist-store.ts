/**
 * PlaylistStore - Manages playlist and media queue
 * Single source of truth for playlist operations
 */

import { create } from 'zustand';
import type { MediaFileInfo } from '@/lib/media-utils';
import { revokeMediaUrl } from '@/lib/media-utils';

export type LoopMode = 'off' | 'one' | 'all';

export interface PlaylistState {
  // Playlist data
  playlist: MediaFileInfo[];
  currentMediaId: string | null;
  
  // Playback modes
  isShuffle: boolean;
  loopMode: LoopMode;
  shuffleOrder: string[]; // Array of media IDs in shuffle order
}

export interface PlaylistActions {
  // Playlist management
  addFiles: (files: MediaFileInfo[]) => void;
  removeFile: (id: string) => void;
  clearPlaylist: () => void;
  
  // Navigation
  playById: (id: string) => void;
  playNext: () => void;
  playPrevious: (currentTime: number) => void;
  
  // Playback modes
  toggleShuffle: () => void;
  cycleLoopMode: () => void;
  
  // Computed helpers
  getCurrentMedia: () => MediaFileInfo | null;
  getCurrentIndex: () => number;
  hasNext: () => boolean;
  hasPrevious: () => boolean;
}

export type PlaylistStore = PlaylistState & PlaylistActions;

/**
 * Generate shuffle order (Fisher-Yates algorithm)
 * Places current media at the beginning
 */
function generateShuffleOrder(fileIds: string[], currentId: string | null): string[] {
  if (fileIds.length === 0) return [];
  if (fileIds.length === 1) return fileIds;
  
  // If no current ID, pick the first as current
  const effectiveCurrentId = currentId || fileIds[0];
  
  // Get all IDs except current
  const otherIds = fileIds.filter(id => id !== effectiveCurrentId);
  
  // Fisher-Yates shuffle
  for (let i = otherIds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [otherIds[i], otherIds[j]] = [otherIds[j], otherIds[i]];
  }
  
  // Put current ID at the beginning
  return [effectiveCurrentId, ...otherIds];
}

const INITIAL_STATE: PlaylistState = {
  playlist: [],
  currentMediaId: null,
  isShuffle: false,
  loopMode: 'off',
  shuffleOrder: [],
};

export const usePlaylistStore = create<PlaylistStore>((set, get) => ({
  ...INITIAL_STATE,
  
  // Add files to playlist
  addFiles: (files) => set((state) => {
    const newPlaylist = [...state.playlist, ...files];
    const newCurrentId = state.currentMediaId || (files.length > 0 ? files[0].id : null);
    
    // If shuffle is on, regenerate shuffle order
    const newShuffleOrder = state.isShuffle
      ? generateShuffleOrder(newPlaylist.map(f => f.id), newCurrentId)
      : state.shuffleOrder;
    
    return {
      playlist: newPlaylist,
      currentMediaId: newCurrentId,
      shuffleOrder: newShuffleOrder,
    };
  }),
  
  // Remove file from playlist
  removeFile: (id) => set((state) => {
    const newPlaylist = state.playlist.filter(f => f.id !== id);
    
    // Revoke object URL
    const removedFile = state.playlist.find(f => f.id === id);
    if (removedFile) {
      revokeMediaUrl(removedFile.url);
    }
    
    // If removed file was current, play next
    let newCurrentId = state.currentMediaId;
    if (state.currentMediaId === id) {
      if (newPlaylist.length === 0) {
        newCurrentId = null;
      } else {
        // Get play order
        const playOrder = state.isShuffle
          ? state.shuffleOrder.filter(fileId => newPlaylist.some(f => f.id === fileId))
          : newPlaylist.map(f => f.id);
        
        const currentIndex = playOrder.indexOf(id);
        const nextIndex = currentIndex < playOrder.length - 1 ? currentIndex : 0;
        newCurrentId = playOrder[nextIndex];
      }
    }
    
    // Update shuffle order
    const newShuffleOrder = state.shuffleOrder.filter(fileId => 
      newPlaylist.some(f => f.id === fileId)
    );
    
    return {
      playlist: newPlaylist,
      currentMediaId: newCurrentId,
      shuffleOrder: newShuffleOrder,
    };
  }),
  
  // Clear entire playlist
  clearPlaylist: () => {
    const state = get();
    // Revoke all object URLs
    state.playlist.forEach(file => revokeMediaUrl(file.url));
    
    set(INITIAL_STATE);
  },
  
  // Play specific media by ID
  playById: (id) => set((state) => {
    const file = state.playlist.find(f => f.id === id);
    if (!file) return state;
    
    return { currentMediaId: id };
  }),
  
  // Play next media
  playNext: () => set((state) => {
    if (state.playlist.length === 0) return state;
    if (!state.currentMediaId) return state;
    
    const playOrder = state.isShuffle
      ? state.shuffleOrder
      : state.playlist.map(f => f.id);
    
    const currentIndex = playOrder.indexOf(state.currentMediaId);
    
    // Calculate next index
    let nextIndex: number;
    if (currentIndex === playOrder.length - 1) {
      // At end of playlist
      if (state.loopMode === 'all') {
        nextIndex = 0; // Loop to beginning
      } else {
        return state; // Stay at current
      }
    } else {
      nextIndex = currentIndex + 1;
    }
    
    return { currentMediaId: playOrder[nextIndex] };
  }),
  
  // Play previous media
  playPrevious: (currentTime) => set((state) => {
    if (state.playlist.length === 0) return state;
    if (!state.currentMediaId) return state;
    
    // If more than 3 seconds played, restart current
    if (currentTime > 3) {
      return state; // Restart handled by caller
    }
    
    const playOrder = state.isShuffle
      ? state.shuffleOrder
      : state.playlist.map(f => f.id);
    
    const currentIndex = playOrder.indexOf(state.currentMediaId);
    
    // Calculate previous index
    let prevIndex: number;
    if (currentIndex === 0) {
      // At beginning of playlist
      if (state.loopMode === 'all') {
        prevIndex = playOrder.length - 1; // Loop to end
      } else {
        return state; // Stay at current
      }
    } else {
      prevIndex = currentIndex - 1;
    }
    
    return { currentMediaId: playOrder[prevIndex] };
  }),
  
  // Toggle shuffle mode
  toggleShuffle: () => set((state) => {
    const newShuffle = !state.isShuffle;
    
    // Generate new shuffle order if enabling shuffle
    const newShuffleOrder = newShuffle
      ? generateShuffleOrder(state.playlist.map(f => f.id), state.currentMediaId)
      : state.shuffleOrder;
    
    return {
      isShuffle: newShuffle,
      shuffleOrder: newShuffleOrder,
    };
  }),
  
  // Cycle loop mode: off -> one -> all -> off
  cycleLoopMode: () => set((state) => {
    const modes: LoopMode[] = ['off', 'one', 'all'];
    const currentIndex = modes.indexOf(state.loopMode);
    const nextIndex = (currentIndex + 1) % modes.length;
    
    return { loopMode: modes[nextIndex] };
  }),
  
  // Get current media
  getCurrentMedia: () => {
    const state = get();
    if (!state.currentMediaId) return null;
    return state.playlist.find(f => f.id === state.currentMediaId) || null;
  },
  
  // Get current index (for UI display)
  getCurrentIndex: () => {
    const state = get();
    if (!state.currentMediaId) return -1;
    return state.playlist.findIndex(f => f.id === state.currentMediaId);
  },
  
  // Check if next track exists
  hasNext: () => {
    const state = get();
    if (state.playlist.length === 0) return false;
    if (!state.currentMediaId) return false;
    
    const playOrder = state.isShuffle
      ? state.shuffleOrder
      : state.playlist.map(f => f.id);
    
    const currentIndex = playOrder.indexOf(state.currentMediaId);
    
    // Has next if not at end, or loop mode is all
    return currentIndex < playOrder.length - 1 || state.loopMode === 'all';
  },
  
  // Check if previous track exists
  hasPrevious: () => {
    const state = get();
    if (state.playlist.length === 0) return false;
    if (!state.currentMediaId) return false;
    
    const playOrder = state.isShuffle
      ? state.shuffleOrder
      : state.playlist.map(f => f.id);
    
    const currentIndex = playOrder.indexOf(state.currentMediaId);
    
    // Has previous if not at start, or loop mode is all
    return currentIndex > 0 || state.loopMode === 'all';
  },
}));
