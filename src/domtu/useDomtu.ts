import { useSyncExternalStore } from 'react';
import { idleProvider } from './idleProvider';
import type { DomtuProvider } from './types';

/** Single switch point for the provider. Replace when a live provider exists. */
export function getDomtuProvider(): DomtuProvider {
  return idleProvider;
}

export function useDomtu() {
  const provider = getDomtuProvider();
  const status = useSyncExternalStore(provider.subscribe, provider.getStatus);
  return { provider, status };
}
