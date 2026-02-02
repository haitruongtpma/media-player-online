/**
 * Main App component
 * Manages playlist and displays appropriate UI
 */

import { useCallback, useEffect } from 'react';
import { EmptyState } from './components/EmptyState';
import { MediaPlayer } from './components/MediaPlayer';
import { PlaylistSidebar } from './components/PlaylistSidebar';
import { usePlaylist } from './hooks/use-playlist';
import { createMediaFileInfo, revokeMediaUrl } from './lib/media-utils';

function App() {
  const playlist = usePlaylist();
  const { state, controls, currentMedia } = playlist;

  // Handle file selection
  const handleFileSelect = useCallback((files: FileList) => {
    const validFiles = [];
    
    // Process all files and collect valid ones
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const mediaInfo = createMediaFileInfo(file);
      
      if (mediaInfo) {
        validFiles.push(mediaInfo);
      }
    }

    if (validFiles.length > 0) {
      controls.addFiles(validFiles);
    }
  }, [controls]);

  // Handle closing/adding more files
  const handleAddMore = useCallback(() => {
    // Trigger file input
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*,video/*,.mp3,.wav,.ogg,.m4a,.mp4,.webm,.mkv';
    input.multiple = true;
    input.onchange = (e) => {
      const target = e.target as HTMLInputElement;
      if (target.files) {
        handleFileSelect(target.files);
      }
    };
    input.click();
  }, [handleFileSelect]);

  // Handle media ended
  const handleMediaEnded = useCallback(() => {
    // Auto-play next based on loop mode
    if (state.loopMode === 'one') {
      // Loop one - handled by useMediaPlayer automatically
      return;
    }
    
    if (controls.hasNext()) {
      controls.playNext();
    } else if (state.loopMode === 'all' && state.files.length > 0) {
      // Loop all - restart from beginning
      controls.playNext();
    }
  }, [controls, state.loopMode, state.files.length]);

  // Handle next with proper logic
  const handlePlayNext = useCallback(() => {
    controls.playNext();
  }, [controls]);

  // Handle previous with proper logic
  const handlePlayPrevious = useCallback(() => {
    // Pass 0 as currentTime since we'll handle restart in MediaPlayer
    controls.playPrevious(0);
  }, [controls]);

  // Cleanup all object URLs on unmount
  useEffect(() => {
    return () => {
      state.files.forEach(file => {
        revokeMediaUrl(file.url);
      });
    };
  }, [state.files]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {currentMedia ? (
        <>
          <MediaPlayer 
            mediaFile={currentMedia} 
            onClose={handleAddMore}
            hasPlaylist={state.files.length > 1}
            onPlayNext={handlePlayNext}
            onPlayPrevious={handlePlayPrevious}
            onToggleShuffle={controls.toggleShuffle}
            onCycleLoop={controls.cycleLoopMode}
            isShuffle={state.isShuffle}
            loopMode={state.loopMode}
            hasNext={controls.hasNext()}
            hasPrevious={controls.hasPrevious()}
            onMediaEnded={handleMediaEnded}
          />
          <PlaylistSidebar
            files={state.files}
            currentMediaId={state.currentMediaId}
            isPlaying={true}
            onSelectItem={controls.playById}
            onRemoveItem={controls.removeFile}
            onClearPlaylist={controls.clearPlaylist}
          />
        </>
      ) : (
        <EmptyState onFileSelect={handleFileSelect} />
      )}
    </div>
  );
}

export default App;


