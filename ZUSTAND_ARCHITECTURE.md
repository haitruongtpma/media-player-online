# Zustand Refactoring - Architecture Documentation

## Overview

The media player has been refactored to use **Zustand** for centralized state management, replacing React's local state and custom hooks. This ensures a single source of truth, predictable state flow, and proper media lifecycle management.

---

## Store Architecture

### 1. PlayerStore (`src/stores/player-store.ts`)

**Purpose**: Manages all media playback state.

**State:**
```typescript
- isPlaying: boolean          // Play/pause state
- currentTime: number          // Current playback position
- duration: number             // Total media duration
- volume: number              // Volume level (0-1)
- isMuted: boolean            // Mute state
- playbackRate: number        // Playback speed (0.25-2)
- mediaType: 'audio'|'video'  // Current media type
- isLoading: boolean          // Loading/buffering state
- error: string | null        // Error message
- isFullscreen: boolean       // Fullscreen state
```

**Actions:**
```typescript
- setPlaying(boolean)
- setCurrentTime(number)
- setDuration(number)
- setVolume(number)
- setMuted(boolean)
- setPlaybackRate(number)
- setMediaType(type)
- setLoading(boolean)
- setError(string|null)
- setFullscreen(boolean)
- resetPlayer()              // Reset on media switch
```

**Key Features:**
- **Volume/mute/playback rate preserved** across media switches
- **Auto-clamping** for volume (0-1) and playbackRate (0.25-2)
- **resetPlayer()** called when switching media (resets time, duration, playing state)

---

### 2. PlaylistStore (`src/stores/playlist-store.ts`)

**Purpose**: Manages playlist queue and navigation.

**State:**
```typescript
- playlist: MediaFileInfo[]   // Array of media files
- currentMediaId: string|null // ID of current media
- isShuffle: boolean          // Shuffle mode
- loopMode: 'off'|'one'|'all' // Loop mode
- shuffleOrder: string[]      // Shuffle order (IDs)
```

**Actions:**
```typescript
- addFiles(files)
- removeFile(id)
- clearPlaylist()
- playById(id)
- playNext()
- playPrevious(currentTime)
- toggleShuffle()
- cycleLoopMode()
- getCurrentMedia()           // Returns MediaFileInfo|null
- getCurrentIndex()           // Returns index for UI
- hasNext()                   // Check if next exists
- hasPrevious()              // Check if previous exists
```

**Key Features:**
- **ID-based tracking** (not index-based) for stability
- **Fisher-Yates shuffle** with current track at position 0
- **Auto-cleanup** of object URLs on file removal
- **Loop modes**: off, one track, all tracks
- **Smart navigation**: handles edge cases (start/end of playlist)

---

## Media Switching Lifecycle

When switching media files, the following sequence ensures clean state transitions:

### Step 1: Pause Current Media
```typescript
media.pause();
```

### Step 2: Reset Player State
```typescript
playerState.resetPlayer();       // Reset: isPlaying, currentTime, duration
playerState.setMediaType(newType); // Update media type
```

### Step 3: Reset Media Element
```typescript
media.currentTime = 0;
media.load();  // Force reload
```

### Step 4: Apply Settings After Metadata Loads
```typescript
// In 'loadedmetadata' event handler:
media.volume = playerState.volume;
media.muted = playerState.isMuted;
media.playbackRate = playerState.playbackRate;
```

**Why this order matters:**
1. Pausing first prevents audio glitches
2. Resetting state prevents stale UI
3. Resetting DOM element prevents media errors
4. Applying settings after metadata ensures they stick

---

## State Synchronization

### DOM → Zustand Sync (Event Listeners)

MediaPlayer component listens to HTML media events and updates Zustand:

```typescript
media.addEventListener('timeupdate', () => {
  playerState.setCurrentTime(media.currentTime);
});

media.addEventListener('durationchange', () => {
  playerState.setDuration(media.duration);
});

media.addEventListener('loadedmetadata', () => {
  // Apply saved settings
  media.volume = playerState.volume;
  media.muted = playerState.isMuted;
  media.playbackRate = playerState.playbackRate;
  
  playerState.setDuration(media.duration);
  playerState.setLoading(false);
});

media.addEventListener('play', () => {
  playerState.setPlaying(true);
});

media.addEventListener('pause', () => {
  playerState.setPlaying(false);
});

media.addEventListener('ended', () => {
  // Handle auto-play next based on loop mode
  if (loopMode === 'one') {
    media.currentTime = 0;
    media.play();
  } else if (hasNext()) {
    playNext();
  }
});
```

### Zustand → DOM Sync (useEffect)

When Zustand state changes, update the media element:

```typescript
// Play/Pause
useEffect(() => {
  if (playerState.isPlaying) {
    media.play();
  } else {
    media.pause();
  }
}, [playerState.isPlaying]);

// Volume
useEffect(() => {
  media.volume = playerState.volume;
}, [playerState.volume]);

// Muted
useEffect(() => {
  media.muted = playerState.isMuted;
}, [playerState.isMuted]);

// Playback rate
useEffect(() => {
  media.playbackRate = playerState.playbackRate;
}, [playerState.playbackRate]);

// Seek (with threshold to avoid feedback loops)
useEffect(() => {
  if (Math.abs(media.currentTime - playerState.currentTime) > 0.5) {
    media.currentTime = playerState.currentTime;
  }
}, [playerState.currentTime]);
```

---

## Video Aspect Ratio Fix

### Problem
Videos with extreme aspect ratios (ultra-wide or portrait) would:
- Overflow the container
- Get cropped
- Distort

### Solution

**Fixed Container:**
```tsx
<div className={`
  relative w-full
  ${isFullscreen ? 'h-full' : 'aspect-video'}
  bg-black
  flex items-center justify-center
  overflow-hidden
`}>
  <video
    className="max-w-full max-h-full object-contain"
    style={{
      width: '100%',
      height: '100%',
    }}
  />
</div>
```

**Key CSS Properties:**
- `aspect-video` → Forces 16:9 container (non-fullscreen)
- `bg-black` → Fills letterbox/pillarbox areas
- `flex items-center justify-center` → Centers video
- `overflow-hidden` → Prevents spillover
- `object-contain` → Scales video to fit without cropping
- `max-w-full max-h-full` → Prevents video from exceeding bounds

**Behavior:**
- **Portrait video**: Letterboxing (black bars left/right)
- **Ultra-wide video**: Pillarboxing (black bars top/bottom)
- **Standard 16:9**: Fills container perfectly
- **Fullscreen**: Adapts to screen size while maintaining aspect ratio

---

## Component Integration

### MediaPlayer (`src/components/MediaPlayer.tsx`)

**Responsibilities:**
- Connects media element to Zustand stores
- Handles DOM event synchronization
- Manages media switching lifecycle
- Keyboard shortcuts
- Fullscreen API

**Zustand Usage:**
```typescript
const playerState = usePlayerStore();
const playlistState = usePlaylistStore();
const currentMedia = playlistState.getCurrentMedia();
```

**No longer passes props** - reads directly from stores.

---

### PlaylistSidebar (`src/components/PlaylistSidebar.tsx`)

**Responsibilities:**
- Displays playlist
- Allows file selection/removal
- Shows current playing item

**Zustand Usage:**
```typescript
const playlist = usePlaylistStore(state => state.playlist);
const currentMediaId = usePlaylistStore(state => state.currentMediaId);
const playById = usePlaylistStore(state => state.playById);
const removeFile = usePlaylistStore(state => state.removeFile);
const isPlaying = usePlayerStore(state => state.isPlaying);
```

**No longer accepts props** - reads directly from stores.

---

### PlayerControls (`src/components/PlayerControls.tsx`)

**Responsibilities:**
- Play/pause button
- Seek slider
- Volume control
- Playback speed
- Fullscreen toggle

**Still receives props** from MediaPlayer (adapter pattern):
```typescript
<PlayerControls
  state={{
    isPlaying: playerState.isPlaying,
    currentTime: playerState.currentTime,
    duration: playerState.duration,
    volume: playerState.volume,
    isMuted: playerState.isMuted,
    playbackSpeed: playerState.playbackRate,
    isLoading: playerState.isLoading,
    error: playerState.error,
    isFullscreen: playerState.isFullscreen,
  }}
  controls={{
    play: () => playerState.setPlaying(true),
    pause: () => playerState.setPlaying(false),
    togglePlay: () => playerState.setPlaying(!playerState.isPlaying),
    seek: (time) => playerState.setCurrentTime(time),
    setVolume: (vol) => playerState.setVolume(vol),
    toggleMute: () => playerState.setMuted(!playerState.isMuted),
    setPlaybackSpeed: (speed) => playerState.setPlaybackRate(speed),
    toggleFullscreen,
  }}
  isVideo={currentMedia.type === 'video'}
/>
```

**Why adapter pattern?**
- PlayerControls is a reusable UI component
- Doesn't need to know about Zustand
- MediaPlayer acts as adapter between Zustand and PlayerControls

---

### App (`src/App.tsx`)

**Simplified:**
```typescript
function App() {
  const currentMedia = usePlaylistStore(state => state.getCurrentMedia());
  const addFiles = usePlaylistStore(state => state.addFiles);

  return (
    <div>
      {currentMedia ? (
        <>
          <MediaPlayer onAddMore={handleAddMore} />
          <PlaylistSidebar />
        </>
      ) : (
        <EmptyState onFileSelect={handleFileSelect} />
      )}
    </div>
  );
}
```

**No longer passes:**
- Playlist state
- Player state
- Control callbacks

**Components read directly from Zustand stores.**

---

## Benefits of This Architecture

### 1. Single Source of Truth
- All state lives in Zustand stores
- No duplicated state between components
- No prop drilling

### 2. Predictable State Flow
```
User Action → Zustand Action → State Update → Component Re-render
            ↓
     DOM Event → Zustand Action → State Update
```

### 3. Clean Media Lifecycle
- Explicit reset on media switch
- Volume/mute/playback rate preserved
- No stale state issues

### 4. Debuggability
- Zustand DevTools support
- Clear action names
- Centralized state inspection

### 5. Testability
- Stores can be tested independently
- No need to mock React context
- Clear separation of concerns

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Space | Play/Pause |
| ← | Seek -5s |
| → | Seek +5s |
| ↑ | Volume +10% |
| ↓ | Volume -10% |
| M | Toggle mute |
| F | Fullscreen (video only) |
| N | Next track |
| P | Previous track |
| S | Toggle shuffle |
| L | Cycle loop mode |

---

## Migration Summary

### Before (React State + Custom Hooks)
```typescript
// App.tsx - lots of prop passing
<MediaPlayer
  mediaFile={currentMedia}
  onPlayNext={controls.playNext}
  onPlayPrevious={controls.playPrevious}
  isShuffle={state.isShuffle}
  loopMode={state.loopMode}
  // ... 10+ more props
/>

<PlaylistSidebar
  files={state.files}
  currentMediaId={state.currentMediaId}
  onSelectItem={controls.playById}
  // ... more props
/>
```

### After (Zustand)
```typescript
// App.tsx - clean!
<MediaPlayer onAddMore={handleAddMore} />
<PlaylistSidebar />
```

Components read what they need directly from stores.

---

## Future Enhancements

Possible additions with this architecture:

1. **Persistence**: Save player settings to localStorage
2. **History**: Track recently played files
3. **Queue**: Separate queue from playlist
4. **Visualizer**: Add audio visualization using store state
5. **Remote Control**: Control player from other tabs (shared worker)

---

## Conclusion

This refactoring provides a **production-grade** media player with:
- Centralized state management (Zustand)
- Proper media lifecycle control
- Fixed video aspect ratio handling
- Clean component architecture
- Predictable state flow

All state mutations flow through Zustand actions, making the application easier to debug, test, and extend.
