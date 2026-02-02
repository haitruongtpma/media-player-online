/**
 * MediaPlayer component - Refactored with Zustand
 * Handles media element lifecycle and DOM event synchronization
 * 
 * Architecture:
 * - Reads state from PlayerStore (Zustand)
 * - Syncs HTMLMediaElement events → PlayerStore
 * - Applies PlayerStore state → HTMLMediaElement
 * - Handles media switching with proper reset
 * 
 * CRITICAL: Event listeners must be re-attached when media element changes.
 * The <video>/<audio> element is re-created on each media switch (via key prop),
 * so all event listeners must be re-attached to the NEW element.
 */

import { useEffect, useRef, useCallback } from 'react';
import { FileAudio, Loader2, AlertCircle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlayerControls } from './PlayerControls';
import { PlaylistControls } from './PlaylistControls';
import { usePlayerStore } from '@/stores/player-store';
import { usePlaylistStore } from '@/stores/playlist-store';
import { formatFileSize, getFileExtension } from '@/lib/media-utils';

interface MediaPlayerProps {
  onAddMore: () => void;
}

export function MediaPlayer({ onAddMore }: MediaPlayerProps) {
  const mediaRef = useRef<HTMLMediaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Zustand stores - use selectors for better performance
  const isPlaying = usePlayerStore(state => state.isPlaying);
  const currentTime = usePlayerStore(state => state.currentTime);
  const duration = usePlayerStore(state => state.duration);
  const volume = usePlayerStore(state => state.volume);
  const isMuted = usePlayerStore(state => state.isMuted);
  const playbackRate = usePlayerStore(state => state.playbackRate);
  const isLoading = usePlayerStore(state => state.isLoading);
  const error = usePlayerStore(state => state.error);
  const isFullscreen = usePlayerStore(state => state.isFullscreen);
  
  // Actions
  const setPlaying = usePlayerStore(state => state.setPlaying);
  const setCurrentTime = usePlayerStore(state => state.setCurrentTime);
  const setDuration = usePlayerStore(state => state.setDuration);
  const setVolume = usePlayerStore(state => state.setVolume);
  const setMuted = usePlayerStore(state => state.setMuted);
  const setPlaybackRate = usePlayerStore(state => state.setPlaybackRate);
  const setLoading = usePlayerStore(state => state.setLoading);
  const setError = usePlayerStore(state => state.setError);
  const setFullscreen = usePlayerStore(state => state.setFullscreen);
  const setMediaType = usePlayerStore(state => state.setMediaType);
  const resetPlayer = usePlayerStore(state => state.resetPlayer);
  
  // Playlist store
  const playlist = usePlaylistStore(state => state.playlist);
  const loopMode = usePlaylistStore(state => state.loopMode);
  const isShuffle = usePlaylistStore(state => state.isShuffle);
  const getCurrentMedia = usePlaylistStore(state => state.getCurrentMedia);
  const getCurrentIndex = usePlaylistStore(state => state.getCurrentIndex);
  const hasNext = usePlaylistStore(state => state.hasNext);
  const hasPrevious = usePlaylistStore(state => state.hasPrevious);
  const playNext = usePlaylistStore(state => state.playNext);
  const playPrevious = usePlaylistStore(state => state.playPrevious);
  const toggleShuffle = usePlaylistStore(state => state.toggleShuffle);
  const cycleLoopMode = usePlaylistStore(state => state.cycleLoopMode);
  
  const currentMedia = getCurrentMedia();
  const hasPlaylist = playlist.length > 1;

  // ===========================================
  // MEDIA SWITCHING LIFECYCLE
  // ===========================================
  // 
  // When media changes:
  // 1. Reset player state (currentTime=0, isLoading=true)
  // 2. React unmounts old <video>/<audio> and mounts new one (due to key)
  // 3. Event listeners are attached to NEW element
  // 4. Loading state clears when 'canplay' fires
  //
  // ===========================================
  
  useEffect(() => {
    if (!currentMedia) return;
    
    console.log('[MediaPlayer] Media changed to:', currentMedia.name, '| ID:', currentMedia.id);
    
    // Reset player state - this sets isLoading=true, currentTime=0
    resetPlayer();
    setMediaType(currentMedia.type);
    
    // Note: We don't manipulate mediaRef here because:
    // 1. The old element might already be unmounted
    // 2. The new element isn't mounted yet (React hasn't rendered)
    // 3. Event listener setup is handled in a separate effect
    
  }, [currentMedia?.id, resetPlayer, setMediaType]);

  // ===========================================
  // DOM EVENT → ZUSTAND SYNC
  // ===========================================
  //
  // CRITICAL FIX: This effect must re-run when currentMedia.id changes
  // because React creates a NEW <video>/<audio> element (via key prop).
  // The old element's listeners are useless - we must attach to the new one.
  //
  // ===========================================
  
  useEffect(() => {
    // Wait for the media element to be mounted
    const media = mediaRef.current;
    if (!media) {
      console.log('[MediaPlayer] No media element yet');
      return;
    }
    
    console.log('[MediaPlayer] Attaching event listeners to:', currentMedia?.name);

    // =====================
    // Event Handlers
    // =====================
    
    // Time update - fires continuously during playback
    const handleTimeUpdate = () => {
      setCurrentTime(media.currentTime);
    };

    // Duration change - fires when duration becomes known
    const handleDurationChange = () => {
      if (!isNaN(media.duration) && isFinite(media.duration)) {
        setDuration(media.duration);
      }
    };

    // Metadata loaded - first opportunity to read duration, apply settings
    const handleLoadedMetadata = () => {
      console.log('[MediaPlayer] loadedmetadata fired, duration:', media.duration);
      
      // Apply saved player settings to new element
      media.volume = volume;
      media.muted = isMuted;
      media.playbackRate = playbackRate;
      
      if (!isNaN(media.duration) && isFinite(media.duration)) {
        setDuration(media.duration);
      }
    };

    // Can play - media has enough data to start playing
    // THIS IS THE KEY EVENT for clearing loading state
    const handleCanPlay = () => {
      console.log('[MediaPlayer] canplay fired - media is ready');
      setLoading(false);
      setError(null);
    };
    
    // Can play through - media can play to end without buffering
    const handleCanPlayThrough = () => {
      console.log('[MediaPlayer] canplaythrough fired');
      setLoading(false);
    };

    // Playing - media has actually started playing
    const handlePlaying = () => {
      console.log('[MediaPlayer] playing fired');
      setLoading(false);
      setPlaying(true);
    };

    // Waiting - media is buffering
    const handleWaiting = () => {
      console.log('[MediaPlayer] waiting fired - buffering');
      setLoading(true);
    };

    // Ended - media playback finished
    const handleEnded = () => {
      console.log('[MediaPlayer] ended fired');
      setPlaying(false);
      
      // Handle auto-play next based on loop mode
      if (loopMode === 'one') {
        // Loop current track
        media.currentTime = 0;
        media.play().catch(console.error);
      } else if (hasNext()) {
        playNext();
      } else if (loopMode === 'all' && playlist.length > 0) {
        playNext(); // Will loop to beginning
      }
    };

    // Error - media failed to load
    const handleError = () => {
      console.error('[MediaPlayer] Media error:', media.error);
      setLoading(false);
      setPlaying(false);
      setError('Failed to load media');
    };

    // Play event - media started playing
    const handlePlay = () => {
      console.log('[MediaPlayer] play event fired');
      setPlaying(true);
    };

    // Pause event - media paused
    const handlePause = () => {
      console.log('[MediaPlayer] pause event fired');
      setPlaying(false);
    };

    // Volume change - syncs if changed via native controls
    const handleVolumeChange = () => {
      setVolume(media.volume);
      setMuted(media.muted);
    };

    // Rate change - syncs if changed via native controls
    const handleRateChange = () => {
      setPlaybackRate(media.playbackRate);
    };

    // =====================
    // Attach Event Listeners
    // =====================
    
    media.addEventListener('timeupdate', handleTimeUpdate);
    media.addEventListener('durationchange', handleDurationChange);
    media.addEventListener('loadedmetadata', handleLoadedMetadata);
    media.addEventListener('canplay', handleCanPlay);
    media.addEventListener('canplaythrough', handleCanPlayThrough);
    media.addEventListener('playing', handlePlaying);
    media.addEventListener('waiting', handleWaiting);
    media.addEventListener('ended', handleEnded);
    media.addEventListener('error', handleError);
    media.addEventListener('play', handlePlay);
    media.addEventListener('pause', handlePause);
    media.addEventListener('volumechange', handleVolumeChange);
    media.addEventListener('ratechange', handleRateChange);
    
    console.log('[MediaPlayer] Event listeners attached');

    // =====================
    // Cleanup
    // =====================
    
    return () => {
      console.log('[MediaPlayer] Cleaning up event listeners');
      media.removeEventListener('timeupdate', handleTimeUpdate);
      media.removeEventListener('durationchange', handleDurationChange);
      media.removeEventListener('loadedmetadata', handleLoadedMetadata);
      media.removeEventListener('canplay', handleCanPlay);
      media.removeEventListener('canplaythrough', handleCanPlayThrough);
      media.removeEventListener('playing', handlePlaying);
      media.removeEventListener('waiting', handleWaiting);
      media.removeEventListener('ended', handleEnded);
      media.removeEventListener('error', handleError);
      media.removeEventListener('play', handlePlay);
      media.removeEventListener('pause', handlePause);
      media.removeEventListener('volumechange', handleVolumeChange);
      media.removeEventListener('ratechange', handleRateChange);
    };
  }, [
    // CRITICAL: Must re-run when media ID changes (new element created)
    currentMedia?.id,
    // Include stable action references
    setCurrentTime,
    setDuration,
    setLoading,
    setError,
    setPlaying,
    setVolume,
    setMuted,
    setPlaybackRate,
    // Include values used in handlers
    volume,
    isMuted,
    playbackRate,
    loopMode,
    playlist.length,
    hasNext,
    playNext,
  ]);

  // ===========================================
  // ZUSTAND → DOM SYNC
  // ===========================================
  
  // Play/Pause sync
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;

    if (isPlaying) {
      // Only play if paused (avoid promise rejection)
      if (media.paused) {
        media.play().catch((err) => {
          console.error('[MediaPlayer] Play failed:', err);
          setError('Failed to play media');
          setPlaying(false);
        });
      }
    } else {
      // Only pause if playing
      if (!media.paused) {
        media.pause();
      }
    }
  }, [isPlaying, setError, setPlaying]);

  // Volume sync
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    if (media.volume !== volume) {
      media.volume = volume;
    }
  }, [volume]);

  // Muted sync
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    if (media.muted !== isMuted) {
      media.muted = isMuted;
    }
  }, [isMuted]);

  // Playback rate sync
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    if (media.playbackRate !== playbackRate) {
      media.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Seek sync - user dragged slider
  // Use a flag to prevent feedback loop: slider → media → timeupdate → slider
  const isSeeking = useRef(false);
  
  const handleSeek = useCallback((time: number) => {
    const media = mediaRef.current;
    if (!media) return;
    
    isSeeking.current = true;
    media.currentTime = time;
    setCurrentTime(time);
    
    // Reset flag after a short delay
    setTimeout(() => {
      isSeeking.current = false;
    }, 100);
  }, [setCurrentTime]);

  // ===========================================
  // FULLSCREEN HANDLING
  // ===========================================
  
  useEffect(() => {
    const handleFullscreenChange = () => {
      setFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [setFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;

    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error('[MediaPlayer] Fullscreen error:', err);
    }
  }, []);

  // ===========================================
  // KEYBOARD SHORTCUTS
  // ===========================================
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      
      // Prevent default for media keys
      const keysToPrevent = ['Space', 'ArrowLeft', 'ArrowRight', 'KeyM', 'KeyF'];
      if (hasPlaylist) {
        keysToPrevent.push('KeyN', 'KeyP', 'KeyS', 'KeyL');
      }
      
      if (keysToPrevent.includes(e.code)) {
        e.preventDefault();
      }

      switch (e.code) {
        case 'Space':
          setPlaying(!isPlaying);
          break;
        case 'ArrowLeft':
          handleSeek(Math.max(0, currentTime - 5));
          break;
        case 'ArrowRight':
          handleSeek(Math.min(duration, currentTime + 5));
          break;
        case 'KeyM':
          setMuted(!isMuted);
          break;
        case 'KeyF':
          if (currentMedia?.type === 'video') {
            toggleFullscreen();
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          setVolume(Math.min(1, volume + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setVolume(Math.max(0, volume - 0.1));
          break;
        // Playlist shortcuts
        case 'KeyN':
          if (hasPlaylist && hasNext()) {
            playNext();
          }
          break;
        case 'KeyP':
          if (hasPlaylist && hasPrevious()) {
            playPrevious(currentTime);
          }
          break;
        case 'KeyS':
          if (hasPlaylist) {
            toggleShuffle();
          }
          break;
        case 'KeyL':
          if (hasPlaylist) {
            cycleLoopMode();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    hasPlaylist,
    currentMedia?.type,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    setPlaying,
    setMuted,
    setVolume,
    handleSeek,
    toggleFullscreen,
    hasNext,
    hasPrevious,
    playNext,
    playPrevious,
    toggleShuffle,
    cycleLoopMode,
  ]);

  // ===========================================
  // PLAYER CONTROLS ADAPTER
  // ===========================================
  
  const playerControls = {
    play: () => setPlaying(true),
    pause: () => setPlaying(false),
    togglePlay: () => setPlaying(!isPlaying),
    seek: handleSeek,
    setVolume: (vol: number) => setVolume(vol),
    toggleMute: () => setMuted(!isMuted),
    setPlaybackSpeed: (speed: number) => setPlaybackRate(speed),
    toggleFullscreen,
    reset: resetPlayer,
  };

  if (!currentMedia) {
    return null;
  }

  return (
    <div 
      ref={containerRef}
      className={`
        min-h-screen flex items-center justify-center p-4 sm:p-6 md:p-8
        ${isFullscreen ? 'bg-black' : ''}
      `}
    >
      <Card
        className={`
          w-full max-w-5xl
          transition-all duration-300
          ${isFullscreen ? 'border-0 bg-black h-screen max-w-none' : ''}
        `}
      >
        {/* Media Display with Aspect Ratio Control */}
        <div
          className={`
            relative w-full
            ${isFullscreen ? 'h-[calc(100vh-120px)]' : ''}
            ${currentMedia.type === 'audio' ? 'aspect-video bg-gradient-to-br from-background to-accent' : ''}
          `}
        >
          {currentMedia.type === 'audio' ? (
            <>
              {/* Audio Visualization */}
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 space-y-6">
                <div className="p-8 rounded-full bg-primary/10 backdrop-blur-sm">
                  <FileAudio className="w-20 h-20 sm:w-24 sm:h-24 text-primary" />
                </div>
                <div className="text-center space-y-2 max-w-xl">
                  <h2 className="text-xl sm:text-2xl font-semibold truncate">
                    {currentMedia.name}
                  </h2>
                  <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground">
                    <span className="px-2 py-1 rounded-md bg-background/50 backdrop-blur-sm">
                      {getFileExtension(currentMedia.name)}
                    </span>
                    <span>{formatFileSize(currentMedia.size)}</span>
                  </div>
                </div>
              </div>
              <audio
                key={currentMedia.id}
                ref={mediaRef as React.RefObject<HTMLAudioElement>}
                src={currentMedia.url}
                className="hidden"
                preload="auto"
              />
            </>
          ) : (
            <>
              {/* Video Container with Aspect Ratio Control */}
              <div 
                className={`
                  relative w-full
                  ${isFullscreen 
                    ? 'h-full' 
                    : 'aspect-video'
                  }
                  bg-black
                  flex items-center justify-center
                  overflow-hidden
                  ${isFullscreen ? '' : 'rounded-t-lg'}
                `}
              >
                <video
                  key={currentMedia.id}
                  ref={mediaRef as React.RefObject<HTMLVideoElement>}
                  src={currentMedia.url}
                  className="max-w-full max-h-full object-contain"
                  onClick={playerControls.togglePlay}
                  preload="auto"
                  style={{
                    width: '100%',
                    height: '100%',
                  }}
                />
              </div>
            </>
          )}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3 p-6 bg-background rounded-lg">
                <AlertCircle className="w-10 h-10 text-destructive" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-4 sm:p-6 space-y-4">
          {/* Playlist Controls */}
          {hasPlaylist && (
            <div className="pb-4">
              <PlaylistControls
                onNext={playNext}
                onPrevious={() => playPrevious(currentTime)}
                onToggleShuffle={toggleShuffle}
                onCycleLoop={cycleLoopMode}
                isShuffle={isShuffle}
                loopMode={loopMode}
                hasNext={hasNext()}
                hasPrevious={hasPrevious()}
              />
            </div>
          )}

          <PlayerControls
            state={{
              isPlaying,
              currentTime,
              duration,
              volume,
              isMuted,
              playbackSpeed: playbackRate,
              isLoading,
              error,
              isFullscreen,
            }}
            controls={playerControls}
            isVideo={currentMedia.type === 'video'}
          />

          {/* Action Buttons */}
          {!isFullscreen && (
            <div className="flex items-center justify-between pt-2 border-t">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="px-2 py-1 rounded-md bg-muted/50">
                  {getCurrentIndex() + 1} / {playlist.length}
                </span>
                <span>{currentMedia.type === 'video' ? 'Video' : 'Audio'}</span>
              </div>
              <Button variant="outline" size="sm" onClick={onAddMore}>
                Add More Files
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
