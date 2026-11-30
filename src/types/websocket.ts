export interface SignalMessage {
  type: string;
  device_id?: string;
  request_id?: string;
  id?: string;
  event?: string;
  payload?: Record<string, any>;
}
