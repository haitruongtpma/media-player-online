/**
 * Custom hook for managing media player state and controls
 * Handles audio/video playback, volume, seeking, and playback speed
 */

import { useRef, useState, useEffect, useCallback } from 'react';

export interface MediaPlayerState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackSpeed: number;
  isLoading: boolean;
  error: string | null;
  isFullscreen: boolean;
}

export interface MediaPlayerControls {
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setPlaybackSpeed: (speed: number) => void;
  toggleFullscreen: () => void;
  reset: () => void;
}

export interface UseMediaPlayerReturn {
  state: MediaPlayerState;
  controls: MediaPlayerControls;
  mediaRef: React.RefObject<HTMLMediaElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const INITIAL_STATE: MediaPlayerState = {
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  isMuted: false,
  playbackSpeed: 1,
  isLoading: true,
  error: null,
  isFullscreen: false,
};

export function useMediaPlayer(): UseMediaPlayerReturn {
  const mediaRef = useRef<HTMLMediaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<MediaPlayerState>(INITIAL_STATE);

  // Play media
  const play = useCallback(async () => {
    if (!mediaRef.current) return;
    
    try {
      await mediaRef.current.play();
      setState(prev => ({ ...prev, isPlaying: true, error: null }));
    } catch (error) {
      console.error('Failed to play media:', error);
      setState(prev => ({ 
        ...prev, 
        isPlaying: false, 
        error: 'Failed to play media' 
      }));
    }
  }, []);

  // Pause media
  const pause = useCallback(() => {
    if (!mediaRef.current) return;
    
    mediaRef.current.pause();
    setState(prev => ({ ...prev, isPlaying: false }));
  }, []);

  // Toggle play/pause
  const togglePlay = useCallback(() => {
    if (state.isPlaying) {
      pause();
    } else {
      play();
    }
  }, [state.isPlaying, play, pause]);

  // Seek to specific time
  const seek = useCallback((time: number) => {
    if (!mediaRef.current) return;
    
    mediaRef.current.currentTime = time;
    setState(prev => ({ ...prev, currentTime: time }));
  }, []);

  // Set volume (0-1)
  const setVolume = useCallback((volume: number) => {
    if (!mediaRef.current) return;
    
    const clampedVolume = Math.max(0, Math.min(1, volume));
    mediaRef.current.volume = clampedVolume;
    
    setState(prev => ({ 
      ...prev, 
      volume: clampedVolume,
      isMuted: clampedVolume === 0 
    }));
  }, []);

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (!mediaRef.current) return;
    
    const newMutedState = !state.isMuted;
    mediaRef.current.muted = newMutedState;
    
    setState(prev => ({ ...prev, isMuted: newMutedState }));
  }, [state.isMuted]);

  // Set playback speed
  const setPlaybackSpeed = useCallback((speed: number) => {
    if (!mediaRef.current) return;
    
    const clampedSpeed = Math.max(0.25, Math.min(2, speed));
    mediaRef.current.playbackRate = clampedSpeed;
    
    setState(prev => ({ ...prev, playbackSpeed: clampedSpeed }));
  }, []);

  // Toggle fullscreen
  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;

    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setState(prev => ({ ...prev, isFullscreen: true }));
      } else {
        await document.exitFullscreen();
        setState(prev => ({ ...prev, isFullscreen: false }));
      }
    } catch (error) {
      console.error('Failed to toggle fullscreen:', error);
    }
  }, []);

  // Reset player state
  const reset = useCallback(() => {
    pause();
    setState(INITIAL_STATE);
  }, [pause]);

  // Event handlers
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;

    const handleTimeUpdate = () => {
      setState(prev => ({ ...prev, currentTime: media.currentTime }));
    };

    const handleLoadedMetadata = () => {
      // Reapply volume, mute, and playback speed when media loads
      // This fixes audio loss bug when switching between files
      media.volume = state.volume;
      media.muted = state.isMuted;
      media.playbackRate = state.playbackSpeed;
      
      setState(prev => ({ 
        ...prev, 
        duration: media.duration,
        isLoading: false 
      }));
    };

    const handleCanPlay = () => {
      setState(prev => ({ ...prev, isLoading: false }));
    };

    const handleWaiting = () => {
      setState(prev => ({ ...prev, isLoading: true }));
    };

    const handleEnded = () => {
      setState(prev => ({ ...prev, isPlaying: false, currentTime: 0 }));
    };

    const handleError = () => {
      setState(prev => ({ 
        ...prev, 
        isLoading: false,
        isPlaying: false,
        error: 'Failed to load media' 
      }));
    };

    const handleVolumeChange = () => {
      setState(prev => ({ 
        ...prev, 
        volume: media.volume,
        isMuted: media.muted 
      }));
    };

    const handleRateChange = () => {
      setState(prev => ({ ...prev, playbackSpeed: media.playbackRate }));
    };

    // Add event listeners
    media.addEventListener('timeupdate', handleTimeUpdate);
    media.addEventListener('loadedmetadata', handleLoadedMetadata);
    media.addEventListener('canplay', handleCanPlay);
    media.addEventListener('waiting', handleWaiting);
    media.addEventListener('ended', handleEnded);
    media.addEventListener('error', handleError);
    media.addEventListener('volumechange', handleVolumeChange);
    media.addEventListener('ratechange', handleRateChange);

    // Cleanup
    return () => {
      media.removeEventListener('timeupdate', handleTimeUpdate);
      media.removeEventListener('loadedmetadata', handleLoadedMetadata);
      media.removeEventListener('canplay', handleCanPlay);
      media.removeEventListener('waiting', handleWaiting);
      media.removeEventListener('ended', handleEnded);
      media.removeEventListener('error', handleError);
      media.removeEventListener('volumechange', handleVolumeChange);
      media.removeEventListener('ratechange', handleRateChange);
    };
  }, [state.volume, state.isMuted, state.playbackSpeed]);

  // Handle fullscreen change
  useEffect(() => {
    const handleFullscreenChange = () => {
      setState(prev => ({ 
        ...prev, 
        isFullscreen: !!document.fullscreenElement 
      }));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  return {
    state,
    controls: {
      play,
      pause,
      togglePlay,
      seek,
      setVolume,
      toggleMute,
      setPlaybackSpeed,
      toggleFullscreen,
      reset,
    },
    mediaRef,
    containerRef,
  };
}
