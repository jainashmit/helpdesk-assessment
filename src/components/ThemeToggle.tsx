"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const THEME_STORAGE_KEY = "helpdesk-theme";
const themes = ["light", "dark", "system"] as const;
type Theme = (typeof themes)[number];

const themeListeners = new Set<() => void>();

function readStoredTheme(): Theme {
  try {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    return themes.includes(savedTheme as Theme) ? (savedTheme as Theme) : "light";
  } catch {
    return "light";
  }
}

function subscribeToTheme(listener: () => void) {
  themeListeners.add(listener);
  return () => themeListeners.delete(listener);
}

function getServerTheme(): Theme {
  return "light";
}

function applyTheme(theme: Theme) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const shouldUseDark = theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", shouldUseDark);
}

function SunIcon() {
  return (
    <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 2.75v2M12 19.25v2M21.25 12h-2M4.75 12h-2M18.54 5.46l-1.42 1.42M6.88 17.12l-1.42 1.42M18.54 18.54l-1.42-1.42M6.88 6.88 5.46 5.46"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.51 8.51 0 1 0 20.2 15.4Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function SystemIcon() {
  return (
    <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24">
      <rect height="12" rx="1.8" stroke="currentColor" strokeWidth="1.7" width="17" x="3.5" y="3.5" />
      <path d="M8.5 20.5h7M12 15.5v5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24">
      <path d="m5 12.5 4.3 4.3L19 7.2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`size-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
      fill="none"
      viewBox="0 0 24 24"
    >
      <path d="m6.5 9 5.5 5.5L17.5 9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  );
}

const themeDetails: Record<Theme, { description: string; icon: React.ReactNode; label: string }> = {
  light: { description: "Bright and calm", icon: <SunIcon />, label: "Light" },
  dark: { description: "Low-light workspace", icon: <MoonIcon />, label: "Dark" },
  system: { description: "Follow device setting", icon: <SystemIcon />, label: "System" },
};

export default function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    readStoredTheme,
    getServerTheme,
  );
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemThemeChange = () => {
      if (readStoredTheme() === "system") {
        applyTheme("system");
        themeListeners.forEach((listener) => listener());
      }
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    mediaQuery.addEventListener("change", handleSystemThemeChange);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      mediaQuery.removeEventListener("change", handleSystemThemeChange);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function selectTheme(nextTheme: Theme) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // The theme still applies for this visit if storage is unavailable.
    }
    applyTheme(nextTheme);
    themeListeners.forEach((listener) => listener());
    setIsOpen(false);
  }

  const selectedTheme = themeDetails[theme];

  return (
    <div className="relative" ref={menuRef}>
      <button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="Choose theme"
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:border-accent/50 hover:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/30"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span className="text-accent">{selectedTheme.icon}</span>
        <span>{selectedTheme.label}</span>
        <ChevronIcon open={isOpen} />
      </button>

      <div
        aria-hidden={!isOpen}
        className={`absolute right-0 z-20 mt-2 w-56 origin-top-right rounded-lg border border-border bg-surface p-1.5 shadow-lg transition-all duration-200 ${
          isOpen
            ? "visible translate-y-0 scale-100 opacity-100"
            : "pointer-events-none invisible -translate-y-1 scale-95 opacity-0"
        }`}
        role="menu"
      >
        {themes.map((option) => {
          const item = themeDetails[option];
          const isSelected = theme === option;

          return (
            <button
              aria-checked={isSelected}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                isSelected
                  ? "bg-accent/10 text-accent"
                  : "text-foreground hover:bg-background"
              }`}
              key={option}
              onClick={() => selectTheme(option)}
              role="menuitemradio"
              type="button"
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{item.label}</span>
                <span className="mt-0.5 block text-xs text-muted">{item.description}</span>
              </span>
              {isSelected ? <CheckIcon /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
