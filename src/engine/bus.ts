/** Typed synchronous event bus. `on` returns its own unsubscribe function. */

export interface Bus<M extends object> {
  on<K extends keyof M>(k: K, fn: (p: M[K]) => void): () => void;
  emit<K extends keyof M>(k: K, p: M[K]): void;
  /** Number of live listeners (all keys, or one key). For leak tests. */
  count(k?: keyof M): number;
}

export function createBus<M extends object>(): Bus<M> {
  const subs = new Map<keyof M, Set<(p: never) => void>>();
  return {
    on(k, fn) {
      let set = subs.get(k);
      if (!set) subs.set(k, (set = new Set()));
      const f = fn as (p: never) => void;
      set.add(f);
      return () => {
        set.delete(f);
      };
    },
    emit(k, p) {
      const set = subs.get(k);
      if (!set) return;
      // Copy: a handler may unsubscribe (or subscribe) while we iterate.
      for (const f of [...set]) (f as (p: M[typeof k]) => void)(p);
    },
    count(k) {
      if (k !== undefined) return subs.get(k)?.size ?? 0;
      let n = 0;
      subs.forEach((s) => (n += s.size));
      return n;
    },
  };
}
