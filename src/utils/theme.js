const THEMES = new Set(['oscuro', 'claro', 'negro']);

export function applyTheme(theme) {
  const selected = THEMES.has(theme) ? theme : 'oscuro';
  const root = document.documentElement;
  root.dataset.theme = selected;
  root.style.colorScheme = selected === 'claro' ? 'light' : 'dark';
}
