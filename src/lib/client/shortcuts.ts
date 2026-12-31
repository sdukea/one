"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * Single-key shortcuts. They ignore keys typed into fields or dialogs, and can be turned
 * off in Settings, because speech input can trigger them by accident (WCAG 2.1.4).
 */
const KEY = "one_shortcuts";
const CHANGED = "one:shortcuts";

function read(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribe(notify: () => void) {
  window.addEventListener(CHANGED, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(CHANGED, notify);
    window.removeEventListener("storage", notify);
  };
}

export const useShortcutsEnabled = () => useSyncExternalStore(subscribe, read, () => true);

export function setShortcutsEnabled(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Storage is blocked. Shortcuts stay on for this visit.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function useShortcut(key: string, run: () => void, active = true) {
  const enabled = useShortcutsEnabled();
  const latest = useRef(run);
  useEffect(() => {
    latest.current = run;
  });
  useEffect(() => {
    if (!enabled || !active) return;
    function onKey(e: KeyboardEvent) {
      const target = e.target instanceof Element ? e.target : null;
      if (e.key.toLowerCase() !== key || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (target?.closest("input, textarea, select, [contenteditable], dialog") || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      latest.current();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key, enabled, active]);
}
