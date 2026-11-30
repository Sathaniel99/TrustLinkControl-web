export type StreamQuality = 'low' | 'medium' | 'high' | 'ultra';
export type StreamState = 'idle' | 'starting' | 'streaming' | 'error';
export type IceIndicatorState =
  | 'idle'
  | 'checking'
  | 'connecting'
  | 'connected'
  | 'completed'
  | 'disconnected'
  | 'failed'
  | 'closed';

export interface StatusData {
  command: string;
  access?: boolean;
  root?: string;
  active?: boolean;
  [key: string]: unknown;
}
