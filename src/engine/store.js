/** @template T
 * @param {T} initial
 * @returns {{get: () => T, set: (updater: (state: T) => T) => void,
 * subscribe: (fn: (state: T) => void) => () => void}} */
export function createStore(initial) {
  let state = initial;
  const listeners = new Set();
  return {
    get: () => state,
    set(updater) {
      const next = updater(state);
      if (Object.is(state, next)) return;
      state = next;
      for (const fn of [...listeners]) fn(next);
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => { listeners.delete(fn); };
    },
  };
}
