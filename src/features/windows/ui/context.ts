"use client";
/**
 * The window manager's state (one store per shell instance, so a server
 * render never shares tabs between requests) and the actions the shell
 * exposes to anything inside it.
 */
import { createContext, use } from "react";
import { createStore, useStore, type StoreApi } from "zustand";
import type { TabsState } from "../model/tabs";
import type { AppId, ViewRegistry } from "../model/views";

export interface WindowsState extends TabsState {
  /** The 150 ms fade-out of the whole window is running. */
  closing: boolean;
  /** Paw-in run id (0: none). The first open of a window gets the arm. */
  pawIn: number;
  /** Dragged position (null: default placement from CSS/frame.ts). */
  pos: { left: number; top: number } | null;
}

export type WindowsStore = StoreApi<WindowsState>;

export function createWindowsStore(initial: TabsState): WindowsStore {
  return createStore<WindowsState>()(() => ({
    ...initial,
    closing: false,
    pawIn: 0,
    pos: null,
  }));
}

export interface WindowsApi {
  store: WindowsStore;
  views: ViewRegistry;
  /** Show a tab (route tabs navigate to their URL). */
  activate(id: string, focus?: boolean): void;
  /** Close one tab. */
  closeTab(id: string): void;
  /** Close the window and every tab (Esc, ×, "Turn around"). */
  closeAll(): void;
  /** Open a window that has no route (terminal, Ad Forge, …). */
  openApp(app: AppId, opener?: Element | null): void;
}

export const WindowsContext = createContext<WindowsApi | null>(null);

export function useWindowsApi(): WindowsApi {
  const api = use(WindowsContext);
  if (!api) throw new Error("useWindowsApi() outside the shell");
  return api;
}

export function useWindows<T>(select: (s: WindowsState) => T): T {
  return useStore(useWindowsApi().store, select);
}
