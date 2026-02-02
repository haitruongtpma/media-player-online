/**
 * Custom hook for managing playlist state and operations
 * Handles multiple files, shuffle, loop modes, and playback order
 * Uses unique IDs for stable tracking and React keys
 */

import { useState, useCallback, useMemo } from 'react';
import type { MediaFileInfo } from '@/lib/media-utils';

export type LoopMode = 'off' | 'one' | 'all';

export interface PlaylistState {
  files: MediaFileInfo[];
  currentMediaId: string | null;  // Track by ID instead of index
  isShuffle: boolean;
  loopMode: LoopMode;
  shuffleOrder: string[];  // Array of IDs in shuffle order
}

export interface PlaylistControls {
  addFiles: (files: MediaFileInfo[]) => void;
  removeFile: (id: string) => void;
  clearPlaylist: () => void;
  playNext: () => void;
  playPrevious: (currentTime: number) => void;
  playById: (id: string) => void;
  toggleShuffle: () => void;
  cycleLoopMode: () => void;
  hasNext: () => boolean;
  hasPrevious: () => boolean;
}

export interface UsePlaylistReturn {
  state: PlaylistState;
  controls: PlaylistControls;
  currentMedia: MediaFileInfo | null;
  currentIndex: number;  // Keep for UI display
}

/**
 * Generate a shuffled array of IDs
 * Uses Fisher-Yates algorithm
 */
function generateShuffleOrder(files: MediaFileInfo[], currentId: string | null): string[] {
  const ids = files.map(f => f.id);
  
  if (!currentId || !ids.includes(currentId)) {
    // No current or invalid - just shuffle all
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids;
  }
  
  // Remove current ID to ensure it stays first
  const otherIds = ids.filter(id => id !== currentId);
  
  // Shuffle remaining IDs
  for (let i = otherIds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [otherIds[i], otherIds[j]] = [otherIds[j], otherIds[i]];
  }
  
  // Put current ID at the beginning
  return [currentId, ...otherIds];
}

const INITIAL_STATE: PlaylistState = {
  files: [],
  currentMediaId: null,
  isShuffle: false,
  loopMode: 'off',
  shuffleOrder: [],
};

export function usePlaylist(): UsePlaylistReturn {
  const [state, setState] = useState<PlaylistState>(INITIAL_STATE);

  // Get current media
  const currentMedia = useMemo(() => {
    if (!state.currentMediaId || state.files.length === 0) return null;
    return state.files.find(f => f.id === state.currentMediaId) || null;
  }, [state.files, state.currentMediaId]);

  // Get current index (for UI display)
  const currentIndex = useMemo(() => {
    if (!state.currentMediaId) return -1;
    return state.files.findIndex(f => f.id === state.currentMediaId);
  }, [state.files, state.currentMediaId]);

  // Add files to playlist
  const addFiles = useCallback((newFiles: MediaFileInfo[]) => {
    setState(prev => {
      const files = [...prev.files, ...newFiles];
      const newCurrentId = prev.currentMediaId || (newFiles.length > 0 ? newFiles[0].id : null);
      
      return {
        ...prev,
        files,
        currentMediaId: newCurrentId,
        shuffleOrder: prev.isShuffle 
          ? generateShuffleOrder(files, newCurrentId)
          : prev.shuffleOrder,
      };
    });
  }, []);

  // Remove file by ID
  const removeFile = useCallback((id: string) => {
    setState(prev => {
      const files = prev.files.filter(f => f.id !== id);
      
      if (files.length === 0) {
        return INITIAL_STATE;
      }

      let newCurrentId = prev.currentMediaId;
      
      if (id === prev.currentMediaId) {
        // If removing current item, play next available
        const currentIdx = prev.files.findIndex(f => f.id === id);
        const nextIdx = Math.min(currentIdx, files.length - 1);
        newCurrentId = files[nextIdx]?.id || null;
      }

      return {
        ...prev,
        files,
        currentMediaId: newCurrentId,
        shuffleOrder: prev.isShuffle 
          ? generateShuffleOrder(files, newCurrentId)
          : prev.shuffleOrder,
      };
    });
  }, []);

  // Clear entire playlist
  const clearPlaylist = useCallback(() => {
    setState(INITIAL_STATE);
  }, []);

  // Play next track
  const playNext = useCallback(() => {
    setState(prev => {
      const { files, loopMode, currentMediaId } = prev;
      
      if (files.length === 0 || !currentMediaId) return prev;

      // Loop one - stay on same track
      if (loopMode === 'one') {
        return prev;
      }

      const playOrder = prev.isShuffle && prev.shuffleOrder.length === files.length
        ? prev.shuffleOrder
        : files.map(f => f.id);

      const currentEffectiveIndex = playOrder.indexOf(currentMediaId);
      const isLastTrack = currentEffectiveIndex >= playOrder.length - 1;

      if (isLastTrack) {
        // At end of playlist
        if (loopMode === 'all') {
          // Loop all - go to first
          return { ...prev, currentMediaId: playOrder[0] };
        } else {
          // Loop off - stay at last track
          return prev;
        }
      } else {
        // Go to next track
        const nextId = playOrder[currentEffectiveIndex + 1];
        return { ...prev, currentMediaId: nextId };
      }
    });
  }, []);

  // Play previous track (restart if > 3s)
  const playPrevious = useCallback((currentTime: number) => {
    setState(prev => {
      const { files, currentMediaId } = prev;
      
      if (files.length === 0 || !currentMediaId) return prev;

      // If more than 3 seconds in, restart current track
      if (currentTime > 3) {
        return prev; // Caller will restart
      }

      const playOrder = prev.isShuffle && prev.shuffleOrder.length === files.length
        ? prev.shuffleOrder
        : files.map(f => f.id);

      const currentEffectiveIndex = playOrder.indexOf(currentMediaId);
      
      if (currentEffectiveIndex > 0) {
        // Go to previous track
        const prevId = playOrder[currentEffectiveIndex - 1];
        return { ...prev, currentMediaId: prevId };
      }

      return prev;
    });
  }, []);

  // Play by specific ID
  const playById = useCallback((id: string) => {
    setState(prev => {
      if (!prev.files.find(f => f.id === id)) return prev;
      return { ...prev, currentMediaId: id };
    });
  }, []);

  // Toggle shuffle
  const toggleShuffle = useCallback(() => {
    setState(prev => {
      const newShuffle = !prev.isShuffle;
      return {
        ...prev,
        isShuffle: newShuffle,
        shuffleOrder: newShuffle 
          ? generateShuffleOrder(prev.files, prev.currentMediaId)
          : [],
      };
    });
  }, []);

  // Cycle loop mode: off -> one -> all -> off
  const cycleLoopMode = useCallback(() => {
    setState(prev => {
      const modes: LoopMode[] = ['off', 'one', 'all'];
      const currentModeIndex = modes.indexOf(prev.loopMode);
      const nextMode = modes[(currentModeIndex + 1) % modes.length];
      return { ...prev, loopMode: nextMode };
    });
  }, []);

  // Check if has next track
  const hasNext = useCallback(() => {
    const { files, loopMode, currentMediaId, isShuffle, shuffleOrder } = state;
    
    if (files.length === 0 || !currentMediaId) return false;
    if (loopMode === 'one' || loopMode === 'all') return true;

    const playOrder = isShuffle && shuffleOrder.length === files.length
      ? shuffleOrder
      : files.map(f => f.id);

    const currentEffectiveIndex = playOrder.indexOf(currentMediaId);
    return currentEffectiveIndex < playOrder.length - 1;
  }, [state]);

  // Check if has previous track
  const hasPrevious = useCallback(() => {
    const { files, currentMediaId, isShuffle, shuffleOrder } = state;
    
    if (files.length === 0 || !currentMediaId) return false;

    const playOrder = isShuffle && shuffleOrder.length === files.length
      ? shuffleOrder
      : files.map(f => f.id);

    const currentEffectiveIndex = playOrder.indexOf(currentMediaId);
    return currentEffectiveIndex > 0;
  }, [state]);

  return {
    state,
    controls: {
      addFiles,
      removeFile,
      clearPlaylist,
      playNext,
      playPrevious,
      playById,
      toggleShuffle,
      cycleLoopMode,
      hasNext,
      hasPrevious,
    },
    currentMedia,
    currentIndex,
  };
}
