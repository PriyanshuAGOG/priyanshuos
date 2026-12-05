/**
 * Domtu — Priyanshu's AI companion. This module defines the contract a future
 * live provider must meet. Today only the IdleProvider exists: Domtu is shown
 * resting and makes no claim to listen, think or answer.
 *
 * Adding a live provider later (see README → "Domtu"):
 *  1. Implement DomtuProvider in e.g. src/domtu/liveProvider.ts.
 *  2. It must call a server route (e.g. /api/domtu) — API keys never reach the browser.
 *  3. Swap it in via getDomtuProvider(). The UI already reacts to `status` and `capabilities`.
 *  4. Domtu must speak as Domtu. It must never present itself as Priyanshu.
 */
export type DomtuStatus = 'idle' | 'listening' | 'thinking' | 'speaking' | 'offline';

export interface DomtuCapabilities {
  text: boolean;
  voice: boolean;
  /** Real actions on the desk (open a project, play a game…). */
  actions: boolean;
}

export interface DomtuMessage {
  role: 'visitor' | 'domtu';
  text: string;
}

export interface DomtuProvider {
  id: string;
  /** Human-readable name of the current mode, shown in the UI. */
  label: string;
  capabilities: DomtuCapabilities;
  getStatus(): DomtuStatus;
  subscribe(fn: (s: DomtuStatus) => void): () => void;
  /** Only present when capabilities.text is true. */
  send?(history: DomtuMessage[]): AsyncIterable<string>;
}
