"use client";

import { useMemo, useSyncExternalStore } from "react";

/**
 * The lookup's selection lives in the URL (`/?state=mh&district=pune`) so a
 * view can be shared, bookmarked, and stepped through with Back and Forward.
 *
 * It is read from window.location through useSyncExternalStore rather than
 * useSearchParams, which would force the whole lookup to render client-side
 * only and drop it from the prerendered HTML.
 */
export type LookupSelection = {
  state: string | null;
  district: string | null;
};

const listeners = new Set<() => void>();

export function notifyLookupUrlChanged() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

function getSnapshot() {
  return window.location.search;
}

// Prerendered HTML has no query string; React applies the real one after hydration.
function getServerSnapshot() {
  return "";
}

export function useLookupSelection(): LookupSelection {
  const search = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return useMemo(() => {
    const params = new URLSearchParams(search);
    return {
      state: params.get("state")?.trim().toLowerCase() || null,
      district: params.get("district")?.trim().toLowerCase() || null,
    };
  }, [search]);
}

/**
 * Point the URL at a selection. "push" adds a history entry (Back returns to
 * the previous view); "replace" swaps the current one.
 */
export function setLookupSelection(
  selection: Partial<LookupSelection>,
  mode: "push" | "replace" = "push"
) {
  const params = new URLSearchParams();
  if (selection.state) params.set("state", selection.state.toLowerCase());
  if (selection.state && selection.district) params.set("district", selection.district);

  const search = params.toString();
  const url = `${window.location.pathname}${search ? `?${search}` : ""}`;
  if (url === `${window.location.pathname}${window.location.search}`) return;

  if (mode === "push") {
    window.history.pushState(null, "", url);
  } else {
    window.history.replaceState(null, "", url);
  }
  notifyLookupUrlChanged();
}

export function slugifyDistrict(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
