export const THEMES = ['oscuro', 'claro', 'negro'];
export const THEME_LABELS = { oscuro: 'Oscuro', claro: 'Claro', negro: 'Negro' };
export const nextTheme = theme => THEMES[(THEMES.indexOf(theme) + 1 + THEMES.length) % THEMES.length];

export function applyTheme(theme) {
  const selected = THEMES.includes(theme) ? theme : 'oscuro';
  const root = document.documentElement;
  root.dataset.theme = selected;
  root.style.colorScheme = selected === 'claro' ? 'light' : 'dark';
}
