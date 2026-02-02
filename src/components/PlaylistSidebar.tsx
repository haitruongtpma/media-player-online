/**
 * PlaylistSidebar component - Refactored with Zustand
 * Collapsible sidebar displaying playlist with scrollable list
 */

import { useState } from 'react';
import { ListMusic, ChevronRight, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { PlaylistItem } from './PlaylistItem';
import { usePlaylistStore } from '@/stores/playlist-store';
import { usePlayerStore } from '@/stores/player-store';

export function PlaylistSidebar() {
  const [isOpen, setIsOpen] = useState(true);
  
  // Zustand stores
  const playlist = usePlaylistStore(state => state.playlist);
  const currentMediaId = usePlaylistStore(state => state.currentMediaId);
  const playById = usePlaylistStore(state => state.playById);
  const removeFile = usePlaylistStore(state => state.removeFile);
  const clearPlaylist = usePlaylistStore(state => state.clearPlaylist);
  const isPlaying = usePlayerStore(state => state.isPlaying);

  if (playlist.length === 0) return null;

  return (
    <>
      {/* Toggle Button (when closed) */}
      {!isOpen && (
        <div className="fixed right-4 top-1/2 -translate-y-1/2 z-50">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="default"
                  size="icon"
                  onClick={() => setIsOpen(true)}
                  className="h-12 w-12 rounded-full shadow-lg"
                  aria-label="Show playlist"
                >
                  <ListMusic className="h-5 w-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>Show playlist ({playlist.length} items)</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed right-0 top-0 bottom-0 z-40
          w-80 sm:w-96
          transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}
        `}
      >
        <Card className="h-full flex flex-col border-l rounded-none shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-2">
              <ListMusic className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">Playlist</h2>
              <span className="text-sm text-muted-foreground">
                ({playlist.length})
              </span>
            </div>
            <div className="flex items-center gap-1">
              {/* Clear Playlist */}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={clearPlaylist}
                      className="h-8 w-8 hover:text-destructive"
                      aria-label="Clear playlist"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Clear playlist</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              {/* Close Button */}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsOpen(false)}
                      className="h-8 w-8"
                      aria-label="Hide playlist"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Hide playlist</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>

          {/* Playlist Items */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {playlist.map((file, index) => (
              <PlaylistItem
                key={file.id}
                media={file}
                index={index}
                isActive={file.id === currentMediaId}
                isPlaying={isPlaying && file.id === currentMediaId}
                onClick={() => playById(file.id)}
                onRemove={() => removeFile(file.id)}
              />
            ))}
          </div>

          {/* Footer Info */}
          <div className="p-4 border-t text-center text-xs text-muted-foreground">
            {playlist.length} {playlist.length === 1 ? 'item' : 'items'} in playlist
          </div>
        </Card>
      </div>

      {/* Overlay (mobile) */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-30 md:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
}
