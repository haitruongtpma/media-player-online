/**
 * PlaylistItem component
 * Displays a single item in the playlist with active state
 */

import { FileAudio, FileVideo, X, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { formatFileSize } from '@/lib/media-utils';
import type { MediaFileInfo } from '@/lib/media-utils';

interface PlaylistItemProps {
  media: MediaFileInfo;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  onClick: () => void;
  onRemove: () => void;
}

export function PlaylistItem({
  media,
  index,
  isActive,
  isPlaying,
  onClick,
  onRemove,
}: PlaylistItemProps) {
  const Icon = media.type === 'audio' ? FileAudio : FileVideo;

  return (
    <div
      className={`
        group relative flex items-center gap-3 p-3 rounded-lg
        transition-all duration-200 cursor-pointer
        ${
          isActive
            ? 'bg-primary/20 border border-primary/50'
            : 'hover:bg-accent border border-transparent'
        }
      `}
      onClick={onClick}
    >
      {/* Index / Playing Indicator */}
      <div className="flex-shrink-0 w-6 text-center">
        {isActive && isPlaying ? (
          <div className="flex items-center justify-center">
            <div className="flex gap-0.5">
              <div className="w-0.5 h-3 bg-primary animate-pulse" style={{ animationDelay: '0ms' }} />
              <div className="w-0.5 h-3 bg-primary animate-pulse" style={{ animationDelay: '150ms' }} />
              <div className="w-0.5 h-3 bg-primary animate-pulse" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        ) : isActive ? (
          <Play className="w-4 h-4 text-primary" />
        ) : (
          <span className="text-xs text-muted-foreground">{index + 1}</span>
        )}
      </div>

      {/* Icon */}
      <div className="flex-shrink-0">
        <Icon
          className={`
            w-5 h-5 transition-colors
            ${isActive ? 'text-primary' : 'text-muted-foreground'}
          `}
        />
      </div>

      {/* File Info */}
      <div className="flex-1 min-w-0">
        <p
          className={`
            text-sm font-medium truncate
            ${isActive ? 'text-foreground' : 'text-foreground/90'}
          `}
        >
          {media.name}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs text-muted-foreground uppercase">
            {media.type}
          </span>
          <span className="text-xs text-muted-foreground">
            {formatFileSize(media.size)}
          </span>
        </div>
      </div>

      {/* Remove Button */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`
                flex-shrink-0 h-8 w-8
                opacity-0 group-hover:opacity-100
                transition-opacity
                hover:bg-destructive/10 hover:text-destructive
              `}
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              aria-label="Remove from playlist"
            >
              <X className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Remove from playlist</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
