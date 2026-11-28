import React, { createContext, useContext, useMemo } from 'react';
import { View } from 'react-native';
import { DEFAULT_ACCENT, applyTheme, onColor, palette, type DojoTheme } from './tokens';

type Theme = {
  accent: string;
  onAccent: string;
  colors: typeof palette;
};

const ThemeContext = createContext<Theme>({ accent: DEFAULT_ACCENT, onAccent: '#FFFFFF', colors: palette });

type DojoColors = { color_primary?: string | null; color_bg?: string | null; color_text?: string | null; color_nav?: string | null; color_nav_text?: string | null } | null | undefined;

/**
 * El acento es el color principal del dojo activo (dojos.color_primary): botones y resaltados.
 * Además aplica fondo, letra y menú del dojo a la paleta; si cambian, se vuelve a dibujar todo.
 */
export function ThemeProvider({ accent, dojo, children }: { accent?: string | null; dojo?: DojoColors; children: React.ReactNode }) {
  const th: DojoTheme = { bg: dojo?.color_bg, text: dojo?.color_text, nav: dojo?.color_nav, navText: dojo?.color_nav_text };
  const sig = [th.bg, th.text, th.nav, th.navText].join('|');
  const value = useMemo(() => {
    applyTheme(th);
    const raw = accent ?? dojo?.color_primary;
    const a = raw && /^#[0-9a-f]{6}$/i.test(raw) ? raw : DEFAULT_ACCENT;
    return { accent: a, onAccent: onColor(a), colors: palette };
  }, [accent, dojo?.color_primary, sig]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ThemeContext.Provider value={value}>
      <View key={sig} style={{ flex: 1, backgroundColor: palette.paper }}>{children}</View>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
