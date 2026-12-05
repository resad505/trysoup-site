import { h, svgIcon } from '../dom';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'theme';

function readStoredTheme(): ThemeMode | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'dark' || val === 'light' ? val : null;
  } catch {
    return null;
  }
}

function writeStoredTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors (e.g., private browsing)
  }
}

export function getCurrentTheme(): ThemeMode {
  const attr = document.documentElement.dataset.theme;
  if (attr === 'dark' || attr === 'light') {
    return attr;
  }
  const stored = readStoredTheme();
  if (stored) {
    return stored;
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function sunIcon(): SVGSVGElement {
  return svgIcon('0 0 16 16', [
    { tag: 'circle', cx: 8, cy: 8, r: 3 },
    'M8 1.5V3',
    'M8 13V14.5',
    'M1.5 8H3',
    'M13 8H14.5',
    'M3.4 3.4L4.5 4.5',
    'M11.5 11.5L12.6 12.6',
    'M12.6 3.4L11.5 4.5',
    'M4.5 11.5L3.4 12.6',
  ]);
}

function moonIcon(): SVGSVGElement {
  return svgIcon('0 0 16 16', [
    'M13.2 9.8A5.5 5.5 0 0 1 6.2 2.8A5.5 5.5 0 1 0 13.2 9.8Z',
  ]);
}

// Each route re-renders the header, so only the latest toggle is kept in sync.
let syncActiveToggle: ((theme: ThemeMode) => void) | undefined;

// Follow live OS theme changes until the visitor picks a theme with the toggle.
window
  .matchMedia?.('(prefers-color-scheme: dark)')
  .addEventListener?.('change', (event) => {
    if (readStoredTheme()) return;
    const theme: ThemeMode = event.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    syncActiveToggle?.(theme);
  });

export function mountThemeToggle(container: HTMLElement | null): void {
  if (!container) return;

  const current = getCurrentTheme();
  document.documentElement.dataset.theme = current;

  const btn = h('button', {
    type: 'button',
    class: 'theme-toggle',
    'aria-pressed': current === 'dark' ? 'true' : 'false',
  });

  const syncButton = (theme: ThemeMode) => {
    const isDark = theme === 'dark';
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      isDark ? 'Switch to light mode' : 'Switch to dark mode',
    );
    btn.replaceChildren(
      isDark ? sunIcon() : moonIcon(),
      h(
        'span',
        { class: 'theme-toggle__label' },
        isDark ? 'Light mode' : 'Dark mode',
      ),
    );
  };

  syncButton(current);
  syncActiveToggle = syncButton;

  btn.addEventListener('click', () => {
    const next: ThemeMode = getCurrentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    writeStoredTheme(next);
    syncButton(next);
  });

  container.replaceChildren(btn);
}
