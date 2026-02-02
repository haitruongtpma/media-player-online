# Modern Media Player with Playlist

A production-quality, client-side media player built with React, TypeScript, and Tailwind CSS. Play audio and video files entirely in your browser with playlist/queue support, no uploads, no storage, and complete privacy.

## Features

### Core Functionality
- **100% Client-Side**: All processing happens in your browser
- **Multi-Format Support**:
  - Audio: MP3, WAV, OGG, M4A, AAC
  - Video: MP4, WEBM, MKV (if browser supports)
- **Multiple File Support**: Select or drag & drop multiple files at once
- **Mixed Media**: Audio and video files in the same playlist
- **Drag & Drop**: Intuitive file selection interface
- **No Data Upload**: Your files never leave your device

### Playlist / Queue System
- **Multiple Files**: Add multiple audio and video files
- **Collapsible Sidebar**: Shows all files in playlist with active state
- **Click to Play**: Jump to any track instantly
- **Auto-Play Next**: Seamless playback of next track
- **Visual Indicators**: Currently playing item highlighted
- **Remove Items**: Remove individual tracks or clear entire playlist
- **Persistent Order**: Original file order preserved

### Playback Controls
- Play / Pause
- Next / Previous track
- Seek bar with time display
- Volume control with mute toggle
- Playback speed adjustment (0.5x - 2x)
- Fullscreen mode (video only)

### Playlist Controls
- **Shuffle**: Randomized playback without repeats
- **Loop Modes**:
  - Off: Stop at end of playlist
  - Loop One: Repeat current track
  - Loop All: Restart from beginning
- **Smart Previous**: 
  - < 3s: Go to previous track
  - > 3s: Restart current track

### Keyboard Shortcuts
- `Space`: Play / Pause
- `←/→`: Seek backward/forward 5s
- `↑/↓`: Volume up/down
- `M`: Toggle mute
- `F`: Fullscreen (video only)
- `N`: Next track
- `P`: Previous track
- `S`: Toggle shuffle
- `L`: Cycle loop mode

### UI/UX
- Dark mode by default
- Responsive design (mobile, tablet, desktop)
- Smooth transitions and animations
- Accessible with ARIA labels
- Clean, modern interface using shadcn/ui
- Collapsible sidebar (mobile-friendly)

## Tech Stack

- **Framework**: React 19 with TypeScript
- **Build Tool**: Vite 7
- **Styling**: Tailwind CSS 4
- **UI Components**: shadcn/ui (new-york style)
- **Icons**: lucide-react

## Getting Started

### Prerequisites
- Node.js 18+ installed
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

### Development
The app will run at `http://localhost:5173` (or another port if 5173 is busy).

## Project Structure

```
src/
├── components/
│   ├── EmptyState.tsx         # Initial file selection UI
│   ├── MediaPlayer.tsx         # Main player component
│   ├── PlayerControls.tsx      # Media playback controls
│   ├── PlaylistControls.tsx    # Playlist controls (next/prev/shuffle/loop)
│   ├── PlaylistSidebar.tsx     # Collapsible playlist sidebar
│   ├── PlaylistItem.tsx        # Individual playlist item
│   └── ui/                     # shadcn/ui components
├── hooks/
│   ├── use-media-player.ts     # Core player logic hook
│   └── use-playlist.ts         # Playlist state management
├── lib/
│   ├── media-utils.ts          # File handling utilities
│   └── utils.ts                # General utilities
├── App.tsx                     # Main app component
└── main.tsx                    # App entry point
```

## How It Works

### File Handling Flow

1. **File Selection**:
   - User selects files via button or drag & drop (multiple files supported)
   - Files are validated using MIME types and extensions
   - `File` objects are processed (not uploaded)

2. **Media Type Detection** (`src/lib/media-utils.ts:41`):
   - Checks MIME type first (e.g., `audio/mpeg`, `video/mp4`)
   - Falls back to file extension if MIME type is missing
   - Returns `'audio'`, `'video'`, or `null`

3. **Object URL Creation** (`src/lib/media-utils.ts:71`):
   - `URL.createObjectURL()` creates temporary blob URLs for each file
   - URLs point to files in browser memory
   - No network requests or uploads

4. **Playlist Management** (`src/hooks/use-playlist.ts`):
   - All files stored in playlist state
   - Current index tracks active media
   - Shuffle and loop modes control playback order

5. **Playback**:
   - URL is set as `src` attribute of `<audio>` or `<video>` element
   - Browser's native media engine handles decoding and playback
   - Auto-advance to next track on media end (based on loop mode)

6. **Cleanup** (`src/App.tsx`):
   - Object URLs are revoked when items are removed
   - All URLs cleaned up on unmount
   - Prevents memory leaks

### Playlist Architecture

The playlist system uses a custom hook (`usePlaylist`) that manages:

**State:**
```typescript
{
  files: MediaFileInfo[];        // All files in playlist
  currentIndex: number;           // Currently playing index
  isShuffle: boolean;            // Shuffle mode on/off
  loopMode: 'off' | 'one' | 'all'; // Loop mode
  shuffleOrder: number[];        // Randomized play order
}
```

**Key Concepts:**

1. **Dual Index System**:
   - `currentIndex`: Actual position in `files` array (never changes)
   - `shuffleOrder`: Array of indices for shuffle playback
   - Allows seamless shuffle toggle without losing position

2. **Play Order Resolution**:
   - Normal mode: `[0, 1, 2, 3, ...]`
   - Shuffle mode: `[2, 0, 3, 1, ...]` (randomized)
   - Current track always stays first in shuffle order

3. **Loop Logic** (`src/hooks/use-playlist.ts:170`):
   - **Loop Off**: Stop at end, disable next button
   - **Loop One**: Repeat current track indefinitely
   - **Loop All**: Restart from beginning at end

### Shuffle Algorithm

Uses Fisher-Yates shuffle with current track preservation:

```typescript
function generateShuffleOrder(length: number, currentIndex: number) {
  // 1. Create array of all indices except current
  // 2. Shuffle remaining indices randomly
  // 3. Place current index at the beginning
  // Result: Current track plays first, then random order
}
```

**Shuffle Behavior:**
- Enabling shuffle: Generates new random order starting from current track
- All tracks played once before repeating
- Disabling shuffle: Returns to normal sequential order at current track
- Toggling mid-playlist: Maintains current track seamlessly

### Next/Previous Logic

**Next Track** (`src/hooks/use-playlist.ts:170`):
1. If Loop One: Stay on current track
2. If at end of playlist:
   - Loop All: Go to first track
   - Loop Off: Stay at last track (playback stops)
3. Otherwise: Advance to next in play order

**Previous Track** (`src/hooks/use-playlist.ts:194`):
1. If current time > 3s: Restart current track (handled by MediaPlayer)
2. Otherwise: Go to previous track in play order
3. If at beginning: Stay at first track

### State Separation

Clean separation between two state systems:

**Player State** (`useMediaPlayer`):
- Playback (playing, paused, stopped)
- Current time & duration
- Volume & mute
- Playback speed
- Fullscreen mode
- Loading & error states

**Playlist State** (`usePlaylist`):
- File list
- Current index
- Shuffle mode
- Loop mode
- Play order

This separation allows:
- Independent testing
- Reusable player component
- Optional playlist feature
- Clear data flow

### Player State Management

The `useMediaPlayer` hook (`src/hooks/use-media-player.ts`) manages all player state:

```typescript
interface MediaPlayerState {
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
```

State updates are driven by native HTML5 media events:
- `timeupdate` → updates current time
- `loadedmetadata` → sets duration
- `ended` → handles playback completion (triggers auto-advance)
- `error` → handles playback errors

## Keyboard Shortcuts

### Media Controls
| Key | Action |
|-----|--------|
| `Space` | Play / Pause |
| `←` | Seek backward 5s |
| `→` | Seek forward 5s |
| `↑` | Increase volume |
| `↓` | Decrease volume |
| `M` | Toggle mute |
| `F` | Toggle fullscreen (video only) |

### Playlist Controls
| Key | Action |
|-----|--------|
| `N` | Next track |
| `P` | Previous track |
| `S` | Toggle shuffle |
| `L` | Cycle loop mode |

## Privacy & Security

- **No Server**: Completely static application
- **No Upload**: Files remain on your device
- **No Storage**: Files are not persisted or cached
- **No Analytics**: No tracking or data collection
- **No External Media**: Only plays local files

## Browser Compatibility

Works in all modern browsers that support:
- HTML5 `<audio>` and `<video>` elements
- File API and `URL.createObjectURL()`
- ES2020+ JavaScript features

Tested on:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Accessibility

- Semantic HTML structure
- ARIA labels on all controls
- Keyboard navigation support
- Focus-visible styles
- Screen reader friendly

## UX & Design Decisions

### Playlist UX
1. **Collapsible Sidebar**: Maximizes player space, accessible when needed
2. **Visual Playback Indicator**: Animated bars show currently playing track
3. **Hover Actions**: Remove button appears on hover to reduce clutter
4. **Click to Play**: Single click switches tracks instantly
5. **Persistent Shuffle**: Shuffle order maintained during session

### Player UX
1. **Dark Mode Default**: Reduces eye strain for media consumption
2. **Drag & Drop**: Faster than file picker for most users
3. **Multiple File Support**: Add entire albums or playlists at once
4. **Mixed Media**: Audio and video files work together seamlessly
5. **Visual Feedback**: Clear states (empty, loading, playing, error)
6. **Minimal UI**: Focus on content, controls when needed
7. **Responsive**: Adapts to all screen sizes (sidebar becomes overlay on mobile)

## License

MIT License - feel free to use this project however you like.

## Contributing

This is a demonstration project. Feel free to fork and customize for your needs.
