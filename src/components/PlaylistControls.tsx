/**
 * PlaylistControls component
 * Displays playlist-specific controls (next, previous, shuffle, loop)
 */

import { SkipBack, SkipForward, Shuffle, Repeat, Repeat1 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type { LoopMode } from '@/hooks/use-playlist';

interface PlaylistControlsProps {
  onNext: () => void;
  onPrevious: () => void;
  onToggleShuffle: () => void;
  onCycleLoop: () => void;
  isShuffle: boolean;
  loopMode: LoopMode;
  hasNext: boolean;
  hasPrevious: boolean;
}

export function PlaylistControls({
  onNext,
  onPrevious,
  onToggleShuffle,
  onCycleLoop,
  isShuffle,
  loopMode,
  hasNext,
  hasPrevious,
}: PlaylistControlsProps) {
  const LoopIcon = loopMode === 'one' ? Repeat1 : Repeat;

  return (
    <div className="flex items-center justify-center gap-1">
      {/* Shuffle */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleShuffle}
              className={`h-9 w-9 ${isShuffle ? 'text-primary' : ''}`}
              aria-label={isShuffle ? 'Shuffle on' : 'Shuffle off'}
            >
              <Shuffle className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{isShuffle ? 'Shuffle on (S)' : 'Shuffle off (S)'}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* Previous */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={onPrevious}
              disabled={!hasPrevious}
              className="h-9 w-9"
              aria-label="Previous track"
            >
              <SkipBack className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Previous (P)</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* Next */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={onNext}
              disabled={!hasNext}
              className="h-9 w-9"
              aria-label="Next track"
            >
              <SkipForward className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Next (N)</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* Loop */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={onCycleLoop}
              className={`h-9 w-9 ${loopMode !== 'off' ? 'text-primary' : ''}`}
              aria-label={`Loop: ${loopMode}`}
            >
              <LoopIcon className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>
              {loopMode === 'off' && 'Loop off (L)'}
              {loopMode === 'one' && 'Loop one (L)'}
              {loopMode === 'all' && 'Loop all (L)'}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
