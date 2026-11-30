export const Colors = {
  background: '#0d1117',
  surface: '#161b22',
  surfaceRaised: '#1c2128',
  border: '#30363d',
  text: '#e6edf3',
  textSecondary: '#8b949e',
  green: '#3fb950',
  red: '#f85149',
  yellow: '#d29922',
  blue: '#58a6ff',
  white: '#ffffff',

  /** Identidad de la app: dorado de ficha (logo, tab activo, líder de la mesa). */
  accent: '#f0b429',
  /** Verde paño de mesa (fondos decorativos, logo). */
  felt: '#1f6f4a',

  // Fondos apagados para estados (botones outline, chips seleccionados, totales)
  greenMuted: '#0d2b15',
  redMuted: '#2b1010',
  blueMuted: '#0d1f36',
  yellowMuted: '#2b1f0d',
  greenBorder: '#2a6a3a',
  redBorder: '#6a2a2a',

  overlay: 'rgba(0,0,0,0.7)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
  xxl: 28,
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  sheet: 18,
  pill: 999,
} as const;

/** Mínimo táctil recomendado (iOS HIG / Material). */
export const TOUCH_MIN = 44;

/** Colores para avatares: el mismo jugador siempre tiene el mismo color. */
export const AvatarColors = [
  '#58a6ff', '#3fb950', '#f0b429', '#f778ba', '#a371f7',
  '#ff7b72', '#39c5cf', '#e3b341', '#7ee787', '#d2a8ff',
] as const;

/** Para montos que cambian en vivo: dígitos del mismo ancho, no "bailan". */
export const tabularNums = { fontVariant: ['tabular-nums' as const] };
