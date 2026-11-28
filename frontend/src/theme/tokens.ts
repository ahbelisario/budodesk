/**
 * "Tinta y papel" — fondo washi, texto tinta, un solo acento (el color del dojo).
 * Todos los colores de texto cumplen contraste AA sobre `paper` y `surface`.
 */
export const palette = {
  paper: '#F6F4EF',      // fondo general
  surface: '#FFFFFF',    // tarjetas
  sunken: '#EFECE4',     // pistas de barras, fondos hundidos
  line: '#E4E0D6',       // bordes
  lineSoft: '#EFECE4',   // separadores dentro de tarjetas
  ink: '#1A1A1A',        // texto principal / superficies oscuras
  ink2: '#4A4A45',       // texto secundario (8:1 sobre paper)
  ink3: '#6B6A63',       // texto terciario (5:1)
  inkOnDark: '#F6F4EF',
  mutedOnDark: '#BDB9AE',
  darkRaised: '#2B2B29',
  darkLine: '#3A3A37',

  success: '#166534', successBg: '#DCFCE7',
  warning: '#92400E', warningBg: '#FEF3C7',
  danger: '#9F1239', dangerBg: '#FFE4E6',
  info: '#1E3A8A', infoBg: '#DBEAFE',

  // Barra lateral (web) y barra superior (celular)
  nav: '#1A1A1A', navText: '#FFFFFF', navMuted: '#D6D2C7', navSubtle: '#BDB9AE', navRaised: '#2B2B29', navHover: '#242422', navLine: '#3A3A37',
};

/** Valores originales: el tema de cada dojo se calcula a partir de ellos */
const BASE = { ...palette };

const hexRe = /^#([0-9a-f]{6})$/i;
const toRgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (rgb: number[]) => `#${rgb.map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
/** Mezcla a con b: t = 0 → a, t = 1 → b */
export function mix(a: string, b: string, t: number) { const x = toRgb(a); const y = toRgb(b); return toHex(x.map((c, i) => c + (y[i] - c) * t)); }
export function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map((c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Contraste WCAG (1 a 21). 4.5 o más se lee bien. */
export function contrast(a: string, b: string) { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); }
export const isDarkColor = (hex: string) => luminance(hex) < 0.18;

export type DojoTheme = { bg?: string | null; text?: string | null; nav?: string | null; navText?: string | null };

/**
 * Aplica los colores del dojo a la paleta (fondo, letra, tarjetas, bordes y menú).
 * Si el fondo es oscuro, las tarjetas también se oscurecen y la letra pasa a clara (salvo que el dojo elija otra).
 * Sin colores propios, la paleta queda exactamente como la original.
 */
export function themePalette(th: DojoTheme): typeof palette {
  const palette = { ...BASE };
  const ok = (h?: string | null) => (h && hexRe.test(h) ? h.toUpperCase() : null);
  const bg = ok(th.bg); const text = ok(th.text); const nav = ok(th.nav); const navText = ok(th.navText);

  if (bg || text) {
    const paper = bg ?? BASE.paper;
    const dark = isDarkColor(paper);
    const ink = text ?? (dark ? '#F5F4F0' : BASE.ink);
    const surface = dark ? mix(paper, '#FFFFFF', 0.07) : (bg ? mix(paper, '#FFFFFF', 0.75) : BASE.surface);
    Object.assign(palette, {
      paper, surface, ink,
      sunken: dark ? mix(paper, '#FFFFFF', 0.12) : mix(paper, '#000000', 0.03),
      line: mix(surface, ink, dark ? 0.2 : 0.13), lineSoft: mix(surface, ink, dark ? 0.12 : 0.07),
      ink2: mix(ink, surface, 0.25), ink3: mix(ink, surface, 0.4),
    });
    // Superficies "oscuras" (tarjetas destacadas, chips elegidos) usan el color de letra como fondo
    const onInk = contrast(ink, '#FFFFFF') > contrast(ink, BASE.ink) ? '#FFFFFF' : BASE.ink;
    Object.assign(palette, {
      inkOnDark: onInk, mutedOnDark: mix(onInk, ink, 0.3), darkRaised: mix(ink, onInk, 0.12), darkLine: mix(ink, onInk, 0.25),
      ...(dark ? {
        success: '#4ADE80', successBg: mix(paper, '#166534', 0.45), warning: '#FBBF24', warningBg: mix(paper, '#92400E', 0.45),
        danger: '#FB7185', dangerBg: mix(paper, '#9F1239', 0.45), info: '#93C5FD', infoBg: mix(paper, '#1E3A8A', 0.45),
      } : {}),
    });
  }
  if (nav || navText) {
    const n = nav ?? BASE.nav;
    const nt = navText ?? (isDarkColor(n) ? '#FFFFFF' : BASE.ink);
    Object.assign(palette, {
      nav: n, navText: nt, navMuted: mix(nt, n, 0.18), navSubtle: mix(nt, n, 0.3),
      navRaised: mix(n, nt, 0.12), navHover: mix(n, nt, 0.06), navLine: mix(n, nt, 0.2),
    });
  }
  return palette;
}

/** Aplica el tema a la paleta global (la usan todos los componentes) */
export function applyTheme(th: DojoTheme) { Object.assign(palette, themePalette(th)); }

/** Nombre aproximado de un color, para mostrarlo junto al código */
const NAMED: [string, string, string][] = [
  ['#000000', 'Negro', 'Black'], ['#FFFFFF', 'Blanco', 'White'], ['#808080', 'Gris', 'Gray'], ['#C0C0C0', 'Gris claro', 'Light gray'],
  ['#404040', 'Gris oscuro', 'Dark gray'], ['#F5F5DC', 'Beige', 'Beige'], ['#F6F4EF', 'Hueso', 'Off-white'], ['#FF0000', 'Rojo', 'Red'],
  ['#8B0000', 'Rojo oscuro', 'Dark red'], ['#B91C1C', 'Rojo carmín', 'Crimson'], ['#800000', 'Guinda', 'Maroon'], ['#FF7F7F', 'Rojo claro', 'Light red'],
  ['#FFC0CB', 'Rosa', 'Pink'], ['#FF1493', 'Rosa mexicano', 'Hot pink'], ['#FFA500', 'Naranja', 'Orange'], ['#FF8C00', 'Naranja oscuro', 'Dark orange'],
  ['#FFD700', 'Dorado', 'Gold'], ['#FFFF00', 'Amarillo', 'Yellow'], ['#F2C200', 'Amarillo mostaza', 'Mustard'], ['#FFFFE0', 'Amarillo claro', 'Light yellow'],
  ['#808000', 'Oliva', 'Olive'], ['#00FF00', 'Verde lima', 'Lime'], ['#008000', 'Verde', 'Green'], ['#006400', 'Verde oscuro', 'Dark green'],
  ['#90EE90', 'Verde claro', 'Light green'], ['#2E8B57', 'Verde bosque', 'Forest green'], ['#008080', 'Verde azulado', 'Teal'], ['#40E0D0', 'Turquesa', 'Turquoise'],
  ['#00FFFF', 'Cian', 'Cyan'], ['#87CEEB', 'Azul cielo', 'Sky blue'], ['#0000FF', 'Azul', 'Blue'], ['#1F5FAD', 'Azul rey', 'Royal blue'],
  ['#000080', 'Azul marino', 'Navy'], ['#191970', 'Azul medianoche', 'Midnight blue'], ['#ADD8E6', 'Azul claro', 'Light blue'], ['#4B0082', 'Índigo', 'Indigo'],
  ['#800080', 'Morado', 'Purple'], ['#6B3FA0', 'Violeta', 'Violet'], ['#E6E6FA', 'Lavanda', 'Lavender'], ['#A52A2A', 'Café', 'Brown'],
  ['#7B4A2A', 'Café oscuro', 'Dark brown'], ['#D2B48C', 'Arena', 'Tan'], ['#1A1A1A', 'Negro carbón', 'Charcoal'],
];
export function colorName(hex: string, lang: 'es' | 'en' = 'es') {
  if (!hexRe.test(hex)) return '';
  const [r, g, b] = toRgb(hex);
  let best = NAMED[0]; let d = Infinity;
  for (const c of NAMED) {
    const [x, y, z] = toRgb(c[0]);
    const rm = (r + x) / 2; // distancia "redmean": más parecida a cómo vemos los colores
    const dist = (2 + rm / 256) * (r - x) ** 2 + 4 * (g - y) ** 2 + (2 + (255 - rm) / 256) * (b - z) ** 2;
    if (dist < d) { d = dist; best = c; }
  }
  return lang === 'en' ? best[2] : best[1];
}

export const DEFAULT_ACCENT = '#B91C1C';

export const fonts = {
  display: 'ZenKakuGothicNew_700Bold',
  displayMedium: 'ZenKakuGothicNew_500Medium',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemibold: 'Inter_600SemiBold',
};

export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radius = { sm: 8, md: 10, lg: 14, xl: 20, pill: 999 } as const;

export const type = {
  display: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38 },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30 },
  heading: { fontFamily: fonts.display, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  bodyStrong: { fontFamily: fonts.bodySemibold, fontSize: 14, lineHeight: 20 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  smallStrong: { fontFamily: fonts.bodySemibold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: fonts.bodySemibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.9, textTransform: 'uppercase' as const },
  number: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36 },
};

export type TypeVariant = keyof typeof type;

/** Ancho a partir del cual se usa la barra lateral en lugar de pestañas */
export const WIDE_BREAKPOINT = 900;

/** Texto legible sobre un color de fondo arbitrario (para el acento del dojo) */
export function onColor(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return '#FFFFFF';
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.4 ? '#1A1A1A' : '#FFFFFF';
}
