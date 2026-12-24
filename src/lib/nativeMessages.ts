/**
 * What the course screens (src/) and the phone and tablet app around them (mobile/) say to each other.
 * Types only: both sides import this file.
 */
export type AppTab = 'cali' | 'gym' | 'train' | 'test' | 'profile';

export interface AppLayout {
  /** height of the status bar or notch the page has to clear, in px */
  top: number;
  /** true when the app shows its side rail instead of the bottom bar */
  rail: boolean;
  /** height of the home bar the page has to clear itself, in px: only while a full-screen view hides the app's bars */
  bottom?: number;
}

/** what the app puts in the page before any code runs */
export interface Boot {
  os: 'android' | 'ios';
  store: Record<string, string>;
  start: string;
  layout: AppLayout;
}

export type ToApp =
  | { type: 'ready' }
  /** an uncaught error, or a web view too old for these screens */
  | { type: 'error'; text: string }
  | { type: 'outdated' }
  | { type: 'reload' }
  | { type: 'exit' }
  | { type: 'route'; path: string; tab: AppTab | null }
  | { type: 'store'; key: string; value: string | null }
  | { type: 'haptic'; kind: Haptic }
  | { type: 'awake'; on: boolean }
  /** a full-screen view covers the page: the bars get out of its way */
  | { type: 'full'; on: boolean }
  | { type: 'open'; url: string }
  | { type: 'export'; name: string; text: string }
  | { type: 'import' };

export type FromApp =
  | { type: 'layout'; layout: AppLayout }
  | { type: 'tab'; tab: AppTab }
  | { type: 'home' }
  | { type: 'back' }
  | { type: 'exported'; ok: boolean }
  | { type: 'imported'; text: string | null };

export type Haptic = 'tick' | 'cue' | 'switch' | 'success';
