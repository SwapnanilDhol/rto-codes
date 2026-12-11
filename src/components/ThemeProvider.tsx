"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

type Theme = "dark" | "light";
const STORAGE_KEY = "rto-theme";
const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * The theme lives on <html> (the `dark` class), set before first paint by the
 * inline script in the root layout. Styling is done with CSS `dark:` variants,
 * so server and client markup are identical. This store only exposes the theme
 * to the few places that need it in JS (the map colours and the toggle).
 */
const listeners = new Set<() => void>();

function getStoredTheme(): Theme | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "dark" || stored === "light" ? stored : null;
  } catch {
    return null;
  }
}

function resolveTheme(): Theme {
  return (
    getStoredTheme() ?? (window.matchMedia(SYSTEM_DARK_QUERY).matches ? "dark" : "light")
  );
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.dataset.theme = theme;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

// The server cannot know the visitor's theme. React swaps in the real value
// right after hydration, without a mismatch.
function getServerSnapshot(): Theme {
  return "light";
}

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useLayoutEffect(() => {
    // In development React re-mounts <html> and drops the class the inline
    // script set; re-apply it before paint. A no-op in production.
    applyTheme(resolveTheme());

    // Follow the system setting until the visitor picks a theme themselves.
    const mediaQuery = window.matchMedia(SYSTEM_DARK_QUERY);
    const handleChange = () => {
      if (!getStoredTheme()) applyTheme(resolveTheme());
    };
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = getSnapshot() === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); the toggle still works for this visit.
    }
    applyTheme(next);
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
