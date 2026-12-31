"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether scenery may move. Off when the system asks for less motion, and off when the
 * person presses pause, which every page with moving scenery offers (WCAG 2.2.2).
 */
const KEY = "one_motion";
const CHANGED = "one:motion";
const QUERY = "(prefers-reduced-motion: reduce)";

function paused(): boolean {
  try {
    return localStorage.getItem(KEY) === "off";
  } catch {
    return false;
  }
}

const read = () => !paused() && !matchMedia(QUERY).matches;

function subscribe(notify: () => void) {
  const media = matchMedia(QUERY);
  window.addEventListener(CHANGED, notify);
  window.addEventListener("storage", notify);
  media.addEventListener("change", notify);
  return () => {
    window.removeEventListener(CHANGED, notify);
    window.removeEventListener("storage", notify);
    media.removeEventListener("change", notify);
  };
}

export const useMotion = () => useSyncExternalStore(subscribe, read, () => true);
/** True when the system itself asks for stillness, so a switch here would do nothing. */
export const useSystemStill = () => useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false);

export function setMotion(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Storage is blocked, so the choice can't be kept.
  }
  window.dispatchEvent(new Event(CHANGED));
}
