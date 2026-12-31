"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** The browser's timezone, so "today" and "this week" mean what the person expects. */
export function TimezoneInput() {
  const zone = useSyncExternalStore(subscribe, () => Intl.DateTimeFormat().resolvedOptions().timeZone, () => "UTC");
  return <input type="hidden" name="timezone" value={zone} readOnly />;
}
