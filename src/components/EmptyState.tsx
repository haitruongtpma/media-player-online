/**
 * EmptyState component
 * Displays initial state with file selection button and drag & drop zone
 */

import { useState, useCallback } from 'react';
import type { DragEvent } from 'react';
import { Upload, FileAudio, FileVideo } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface EmptyStateProps {
  onFileSelect: (files: FileList) => void;
}

export function EmptyState({ onFileSelect }: EmptyStateProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragEnter = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const { files } = e.dataTransfer;
      if (files && files.length > 0) {
        onFileSelect(files);
      }
    },
    [onFileSelect]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { files } = e.target;
      if (files && files.length > 0) {
        onFileSelect(files);
      }
    },
    [onFileSelect]
  );

  return (
    <div className="flex items-center justify-center min-h-screen p-4 sm:p-6 md:p-8">
      <Card
        className={`
          relative w-full max-w-2xl p-8 sm:p-12 md:p-16
          border-2 border-dashed
          transition-all duration-300 ease-in-out
          ${
            isDragging
              ? 'border-primary bg-primary/5 scale-105'
              : 'border-border hover:border-primary/50 hover:bg-accent/5'
          }
        `}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center justify-center space-y-6 text-center">
          {/* Icon */}
          <div
            className={`
              relative p-6 rounded-full
              transition-all duration-300
              ${isDragging ? 'bg-primary/20' : 'bg-accent'}
            `}
          >
            <Upload
              className={`
                w-12 h-12 sm:w-16 sm:h-16
                transition-all duration-300
                ${isDragging ? 'text-primary scale-110' : 'text-muted-foreground'}
              `}
            />
          </div>

          {/* Title */}
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight">
              Media Player
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-md">
              {isDragging
                ? 'Drop your files here'
                : 'Select or drag & drop audio or video files (multiple files supported)'}
            </p>
          </div>

          {/* File Input Button */}
          <div className="flex flex-col items-center space-y-4">
            <input
              type="file"
              id="file-input"
              accept="audio/*,video/*,.mp3,.wav,.ogg,.m4a,.mp4,.webm,.mkv"
              multiple
              onChange={handleFileInputChange}
              className="hidden"
              aria-label="Select media files"
            />
            <label htmlFor="file-input">
              <Button size="lg" className="cursor-pointer" asChild>
                <span>Select Media Files</span>
              </Button>
            </label>
          </div>

          {/* Supported Formats */}
          <div className="pt-6 space-y-4 w-full max-w-md">
            <div className="flex items-start space-x-3 text-left">
              <FileAudio className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">Audio</p>
                <p className="text-xs text-muted-foreground">
                  MP3, WAV, OGG, M4A
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3 text-left">
              <FileVideo className="w-5 h-5 text-muted-foreground flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">Video</p>
                <p className="text-xs text-muted-foreground">
                  MP4, WEBM, MKV (if supported)
                </p>
              </div>
            </div>
          </div>

          {/* Privacy Notice */}
          <div className="pt-4 text-xs text-muted-foreground">
            <p>All files are processed locally in your browser.</p>
            <p>No data is uploaded or stored anywhere.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
