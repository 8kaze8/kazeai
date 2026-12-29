/**
 * Which works have their AI part off (this visit; a work is the same beside
 * its paragraph and in the last chapter), and whether the reader hid the
 * drawings (remembered).
 */
import { create } from "zustand";
import type { WorkId } from "./withoutAi";

export const HIDDEN_KEY = "kazeos.drawings";

interface State {
  /** False on the server and without JS: the drawings are then just stills. */
  ready: boolean;
  hidden: boolean;
  off: Partial<Record<WorkId, boolean>>;
  init: () => void;
  setHidden: (hidden: boolean) => void;
  setOff: (id: WorkId, off: boolean) => void;
}

export const useWithoutAi = create<State>()((set, get) => ({
  ready: false,
  hidden: false,
  off: {},
  init: () => {
    if (get().ready) return;
    let hidden = false;
    try {
      hidden = localStorage.getItem(HIDDEN_KEY) === "hidden";
    } catch {
      // Storage is blocked: the choice lasts for this visit.
    }
    set({ ready: true, hidden });
  },
  setHidden: (hidden) => {
    try {
      if (hidden) localStorage.setItem(HIDDEN_KEY, "hidden");
      else localStorage.removeItem(HIDDEN_KEY);
    } catch {
      // As above.
    }
    set({ hidden });
  },
  setOff: (id, off) => set((s) => ({ off: { ...s.off, [id]: off } })),
}));
