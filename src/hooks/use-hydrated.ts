import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * false during the server render and hydration, true afterwards.
 * Use it for values that only exist in the browser (e.g. a cart saved in localStorage)
 * so the first client render matches the server HTML. Unlike useEffect + setState it
 * does not trigger an extra render pass.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
