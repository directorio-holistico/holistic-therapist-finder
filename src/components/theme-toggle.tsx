"use client";

import { useSyncExternalStore } from "react";
import { parseTheme, THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot(): Theme {
  return parseTheme(document.documentElement.getAttribute("data-theme"));
}

function getServerSnapshot(): Theme {
  return "claro";
}

function choose(next: Theme) {
  document.documentElement.setAttribute("data-theme", next);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Storage blocked: the choice lasts only for this visit. / Almacenamiento bloqueado: la elección dura solo esta visita.
  }
  listeners.forEach((listener) => listener());
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isDark = theme === "oscuro";
  // Icon only: the moon shows in light mode ("go dark"), the sun in dark mode ("go light"). CSS picks the icon (dark: variant), so there is no flash on load.
  // Solo ícono: la luna se ve en modo claro ("pasar a oscuro"), el sol en modo oscuro ("pasar a claro"). Lo elige el CSS (variante dark:), así no hay parpadeo al cargar.
  return (
    <button
      type="button"
      onClick={() => choose(isDark ? "claro" : "oscuro")}
      aria-label="Cambiar entre modo claro y modo oscuro"
      aria-pressed={isDark}
      title={isDark ? "Modo claro" : "Modo oscuro"}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-linea text-tinta hover:bg-superficie focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acento sm:size-12"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-6 dark:hidden sm:size-7">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="hidden size-6 dark:block sm:size-7">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
