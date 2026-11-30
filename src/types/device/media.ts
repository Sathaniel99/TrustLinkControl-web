import type { FileEntry } from '@/types/device/files';

export type MediaFilter = 'all' | 'photo' | 'video' | 'audio' | 'favorites';

export interface StorageStats {
  command?: string;
  available: boolean;
  total?: number;
  free?: number;
  used?: number;
  percent?: number;
  media_available?: boolean;
  images_bytes?: number;
  images_count?: number;
  videos_bytes?: number;
  videos_count?: number;
  audio_bytes?: number;
  audio_count?: number;
  other_bytes?: number;
  error?: string;
}

export interface UsageDay {
  date: string;
  minutes: number;
}

export interface UsageStats {
  command?: string;
  available: boolean;
  permission?: boolean;
  today_minutes?: number;
  daily: UsageDay[];
  error?: string;
}

export type RealMediaType = 'photo' | 'video' | 'audio';

export interface RealMediaItem {
  id: string;
  name: string;
  type: RealMediaType;
  size: number;
  date: number;
  mime: string;
  path?: string;
  uri?: string;
  source: FileEntry['source'];
}

export type TimelineItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  tone: 'mint' | 'blue' | 'violet' | 'amber';
  icon: unknown;
};
