
export enum CallState {
  INCOMING,
  CONNECTING,
  CONNECTED,
  ERROR,
}

export interface LiveSession {
  close: () => void;
}
