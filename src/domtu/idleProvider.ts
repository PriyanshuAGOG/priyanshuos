import type { DomtuProvider } from './types';

/**
 * The only provider today. No network, no model, no cost. Domtu is idle and
 * says so; it cannot receive messages.
 */
export const idleProvider: DomtuProvider = {
  id: 'idle',
  label: 'Idle — not connected',
  capabilities: { text: false, voice: false, actions: false },
  getStatus: () => 'idle',
  subscribe: () => () => {},
};
