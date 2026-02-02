/**
 * Media file utilities for handling audio and video files
 * Provides MIME type detection, validation, and file metadata extraction
 */

export interface MediaFileInfo {
  id: string;           // Unique identifier using crypto.randomUUID()
  file: File;
  name: string;
  type: 'audio' | 'video';
  mimeType: string;
  size: number;
  url: string;
}

/**
 * Supported audio MIME types
 */
const AUDIO_MIME_TYPES = [
  'audio/mpeg',      // mp3
  'audio/mp3',
  'audio/wav',       // wav
  'audio/wave',
  'audio/x-wav',
  'audio/ogg',       // ogg
  'audio/mp4',       // m4a
  'audio/x-m4a',
  'audio/aac',
] as const;

/**
 * Supported video MIME types
 */
const VIDEO_MIME_TYPES = [
  'video/mp4',       // mp4
  'video/webm',      // webm
  'video/ogg',
  'video/x-matroska', // mkv (if supported)
] as const;

/**
 * Supported audio file extensions
 */
const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a', '.aac'] as const;

/**
 * Supported video file extensions
 */
const VIDEO_EXTENSIONS = ['.mp4', '.webm', '.mkv', '.ogv'] as const;

/**
 * Detect media type from MIME type and file extension
 */
export function detectMediaType(file: File): 'audio' | 'video' | null {
  const mimeType = file.type.toLowerCase();
  const fileName = file.name.toLowerCase();

  // Check MIME type first
  if (AUDIO_MIME_TYPES.some(type => mimeType.includes(type))) {
    return 'audio';
  }
  if (VIDEO_MIME_TYPES.some(type => mimeType.includes(type))) {
    return 'video';
  }

  // Fallback to extension check
  if (AUDIO_EXTENSIONS.some(ext => fileName.endsWith(ext))) {
    return 'audio';
  }
  if (VIDEO_EXTENSIONS.some(ext => fileName.endsWith(ext))) {
    return 'video';
  }

  return null;
}

/**
 * Validate if a file is a supported media file
 */
export function isValidMediaFile(file: File): boolean {
  return detectMediaType(file) !== null;
}

/**
 * Process a file and create media file info with object URL
 * Generates a unique ID using crypto.randomUUID() for stable identification
 */
export function createMediaFileInfo(file: File): MediaFileInfo | null {
  const mediaType = detectMediaType(file);
  
  if (!mediaType) {
    return null;
  }

  const url = URL.createObjectURL(file);

  return {
    id: crypto.randomUUID(),  // Unique, stable ID for React keys and tracking
    file,
    name: file.name,
    type: mediaType,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    url,
  };
}

/**
 * Revoke object URL to free memory
 */
export function revokeMediaUrl(url: string): void {
  try {
    URL.revokeObjectURL(url);
  } catch (error) {
    console.warn('Failed to revoke object URL:', error);
  }
}

/**
 * Format file size to human-readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

/**
 * Format time in seconds to MM:SS or HH:MM:SS
 */
export function formatTime(seconds: number): string {
  if (!isFinite(seconds) || isNaN(seconds)) {
    return '0:00';
  }

  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Get file extension from filename
 */
export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toUpperCase() : '';
}
