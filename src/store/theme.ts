import { create } from 'zustand';

export type AppTheme = 'dark' | 'light';

const STORAGE_KEY = 'trustlink-theme';
const LEGACY_STORAGE_KEY = 'airdroid-theme';

function readTheme(): AppTheme {
  try {
    const value = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (value === 'dark') return 'dark';
    if (value === 'light') return 'light';
    return 'light';
  } catch {
    return 'light';
  }
}

/** Aplica el tema al documento; también lo usa el script inicial de index.html. */
export function applyTheme(theme: AppTheme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
}

interface ThemeState {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: readTheme(),
  setTheme: (theme) => {
    applyTheme(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* el tema sigue funcionando sin persistencia */
    }
    set({ theme });
  },
  toggleTheme: () => get().setTheme(get().theme === 'dark' ? 'light' : 'dark'),
}));

/** Sincroniza el DOM con el valor persistido antes del primer render de React. */
export function initTheme() {
  applyTheme(useThemeStore.getState().theme);
}
