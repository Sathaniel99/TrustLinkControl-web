export type FileView = 'grid' | 'list' | 'compact';
export type ImageQuality = 'auto' | 'high' | 'medium' | 'low' | 'full';

export interface FileEntry {
  name: string;
  uri: string;
  path: string;
  size: number;
  mime: string;
  is_directory: boolean;
  modified: number;
  source: 'saf' | 'internal';
}

export interface FileData {
  command: string;
  name: string;
  size: number;
  data: string;
  error?: string;
}
