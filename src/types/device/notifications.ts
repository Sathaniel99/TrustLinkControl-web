export interface NotificationEvent {
  id: string;
  package: string;
  title: string;
  text: string;
  time: number;
  [key: string]: unknown;
}
