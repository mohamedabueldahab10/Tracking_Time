import { useSyncExternalStore } from 'react';

/** A value that both components and plain functions can read and change. */
export function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();

  const get = () => value;
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    get,
    set(next: T) {
      value = next;
      listeners.forEach((listener) => listener());
    },
    // Named like a hook, or the React Compiler would cache the call.
    useValue: () => useSyncExternalStore(subscribe, get, get),
  };
}
