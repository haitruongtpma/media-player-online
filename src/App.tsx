/**
 * Main App component - Refactored with Zustand
 * Manages file selection and displays appropriate UI
 */

import { useCallback } from 'react';
import { EmptyState } from './components/EmptyState';
import { MediaPlayer } from './components/MediaPlayer';
import { PlaylistSidebar } from './components/PlaylistSidebar';
import { usePlaylistStore } from './stores/playlist-store';
import { createMediaFileInfo } from './lib/media-utils';

function App() {
  // Zustand stores
  const currentMedia = usePlaylistStore(state => state.getCurrentMedia());
  const addFiles = usePlaylistStore(state => state.addFiles);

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
      addFiles(validFiles);
    }
  }, [addFiles]);

  // Handle adding more files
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

  return (
    <div className="min-h-screen bg-background text-foreground">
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

export default App;
