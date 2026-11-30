export interface SmsEntry {
  id: string;
  address: string;
  date: number;
  body: string;
  type: number;
}

export interface ContactEntry {
  id: string;
  name: string;
  number: string;
}

export interface CallEntry {
  id: string;
  number: string;
  date: number;
  duration: number;
  type: number;
}
