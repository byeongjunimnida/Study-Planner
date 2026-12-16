import { useSyncExternalStore } from 'react';

/** 아주 작은 전역 상태 */
export function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const get = () => value;
  const subscribe = (fn: () => void) => {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  };
  return {
    get,
    set(next: T) {
      if (Object.is(next, value)) return;
      value = next;
      for (const fn of listeners) fn();
    },
    use: () => useSyncExternalStore(subscribe, get),
  };
}
