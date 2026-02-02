/**
 * MediaPlayer component
 * Main player UI that renders audio or video with controls
 */

import { useEffect } from "react";
import { FileAudio, FileVideo, Loader2, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlayerControls } from "./PlayerControls";
import { PlaylistControls } from "./PlaylistControls";
import { useMediaPlayer } from "@/hooks/use-media-player";
import { formatFileSize, getFileExtension } from "@/lib/media-utils";
import type { MediaFileInfo } from "@/lib/media-utils";
import type { LoopMode } from "@/hooks/use-playlist";

interface MediaPlayerProps {
  mediaFile: MediaFileInfo;
  onClose: () => void;
  // Playlist props
  hasPlaylist?: boolean;
  onPlayNext?: () => void;
  onPlayPrevious?: () => void;
  onToggleShuffle?: () => void;
  onCycleLoop?: () => void;
  isShuffle?: boolean;
  loopMode?: LoopMode;
  hasNext?: boolean;
  hasPrevious?: boolean;
  onMediaEnded?: () => void;
}

export function MediaPlayer({
  mediaFile,
  onClose,
  hasPlaylist = false,
  onPlayNext,
  onPlayPrevious,
  onToggleShuffle,
  onCycleLoop,
  isShuffle = false,
  loopMode = "off",
  hasNext: hasNextTrack = false,
  hasPrevious: hasPreviousTrack = false,
  onMediaEnded,
}: MediaPlayerProps) {
  const { state, controls, mediaRef, containerRef } = useMediaPlayer();

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default behavior for media keys
      const keysToPrevent = [
        "Space",
        "ArrowLeft",
        "ArrowRight",
        "KeyM",
        "KeyF",
      ];
      if (hasPlaylist) {
        keysToPrevent.push("KeyN", "KeyP", "KeyS", "KeyL");
      }

      if (keysToPrevent.includes(e.code)) {
        e.preventDefault();
      }

      switch (e.code) {
        case "Space":
          controls.togglePlay();
          break;
        case "ArrowLeft":
          controls.seek(Math.max(0, state.currentTime - 5));
          break;
        case "ArrowRight":
          controls.seek(Math.min(state.duration, state.currentTime + 5));
          break;
        case "KeyM":
          controls.toggleMute();
          break;
        case "KeyF":
          if (mediaFile.type === "video") {
            controls.toggleFullscreen();
          }
          break;
        case "ArrowUp":
          e.preventDefault();
          controls.setVolume(Math.min(1, state.volume + 0.1));
          break;
        case "ArrowDown":
          e.preventDefault();
          controls.setVolume(Math.max(0, state.volume - 0.1));
          break;
        // Playlist shortcuts
        case "KeyN":
          if (hasPlaylist && onPlayNext) {
            onPlayNext();
          }
          break;
        case "KeyP":
          if (hasPlaylist && onPlayPrevious) {
            onPlayPrevious();
          }
          break;
        case "KeyS":
          if (hasPlaylist && onToggleShuffle) {
            onToggleShuffle();
          }
          break;
        case "KeyL":
          if (hasPlaylist && onCycleLoop) {
            onCycleLoop();
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    controls,
    state.currentTime,
    state.duration,
    state.volume,
    mediaFile.type,
    hasPlaylist,
    onPlayNext,
    onPlayPrevious,
    onToggleShuffle,
    onCycleLoop,
  ]);

  // Handle media ended event
  useEffect(() => {
    const media = mediaRef.current;
    if (!media || !onMediaEnded) return;

    const handleEnded = () => {
      onMediaEnded();
    };

    media.addEventListener("ended", handleEnded);
    return () => media.removeEventListener("ended", handleEnded);
  }, [mediaRef, onMediaEnded]);

  return (
    <div
      ref={containerRef}
      className={`
        min-h-screen flex items-center justify-center p-4 sm:p-6 md:p-8
        ${state.isFullscreen ? "bg-black" : ""}
      `}
    >
      <Card
        className={`
          w-full max-w-4xl py-0 rounded-lg
          transition-all duration-300
          ${state.isFullscreen ? "border-0 bg-black h-screen max-w-none" : ""}
        `}
      >
        {/* Media Display */}
        <div
          className={`
            relative w-full
            ${state.isFullscreen ? "h-[calc(100vh-120px)]" : ""}
            ${mediaFile.type === "audio" ? "aspect-video bg-gradient-to-br from-background to-accent" : ""}
          `}
        >
          {mediaFile.type === "audio" ? (
            <>
              {/* Audio Visualization */}
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 space-y-6">
                <div className="p-8 rounded-full bg-primary/10 backdrop-blur-sm">
                  <FileAudio className="w-20 h-20 sm:w-24 sm:h-24 text-primary" />
                </div>
                <div className="text-center space-y-2 max-w-xl">
                  <h2 className="text-xl sm:text-2xl font-semibold truncate">
                    {mediaFile.name}
                  </h2>
                  <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground">
                    <span className="px-2 py-1 rounded-md bg-background/50 backdrop-blur-sm">
                      {getFileExtension(mediaFile.name)}
                    </span>
                    <span>{formatFileSize(mediaFile.size)}</span>
                  </div>
                </div>
              </div>
              <audio
                key={mediaFile.id}
                ref={mediaRef as React.RefObject<HTMLAudioElement>}
                src={mediaFile.url}
                className="hidden"
              />
            </>
          ) : (
            <>
              {/* Video Element */}
              <video
                key={mediaFile.id}
                ref={mediaRef as React.RefObject<HTMLVideoElement>}
                src={mediaFile.url}
                className={`
                  w-full h-full
                  ${state.isFullscreen ? "object-contain" : "rounded-t-lg"}
                `}
                onClick={controls.togglePlay}
              />
            </>
          )}

          {/* Loading Indicator */}
          {state.isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}

          {/* Error Display */}
          {state.error && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-3 p-6 bg-background rounded-lg">
                <AlertCircle className="w-10 h-10 text-destructive" />
                <p className="text-sm text-destructive">{state.error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-4 sm:p-6 space-y-4">
          {/* Playlist Controls */}
          {hasPlaylist &&
            onPlayNext &&
            onPlayPrevious &&
            onToggleShuffle &&
            onCycleLoop && (
              <div className="pb-4">
                <PlaylistControls
                  onNext={onPlayNext}
                  onPrevious={onPlayPrevious}
                  onToggleShuffle={onToggleShuffle}
                  onCycleLoop={onCycleLoop}
                  isShuffle={isShuffle}
                  loopMode={loopMode}
                  hasNext={hasNextTrack}
                  hasPrevious={hasPreviousTrack}
                />
              </div>
            )}

          <PlayerControls
            state={state}
            controls={controls}
            isVideo={mediaFile.type === "video"}
          />

          {/* Action Buttons */}
          {!state.isFullscreen && (
            <div className="flex items-center justify-between pt-2 border-t">
              <div className="flex items-center gap-2">
                {mediaFile.type === "video" ? (
                  <FileVideo className="w-4 h-4 text-muted-foreground" />
                ) : (
                  <FileAudio className="w-4 h-4 text-muted-foreground" />
                )}
                <span className="text-sm text-muted-foreground">
                  {mediaFile.type === "video" ? "Video" : "Audio"}
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={onClose}>
                {hasPlaylist ? "Add More Files" : "Change File"}
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
