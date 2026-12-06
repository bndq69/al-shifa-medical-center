"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/** Returns true only after hydration on the client, false during SSR/prerender. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
