/** Selector de color: muestra grande + código + nombre aproximado; opción "Automático"; aviso de contraste */
import React from 'react';
import { Pressable, View } from 'react-native';
import { Field, Icon, Text } from './primitives';
import { colorName, contrast, palette, radius, space } from '../theme/tokens';
import { t, useLanguage } from '../i18n';

const SWATCHES = [
  '#FFFFFF', '#F6F4EF', '#F5F5DC', '#C0C0C0', '#808080', '#404040', '#1A1A1A', '#000000',
  '#B91C1C', '#8B0000', '#800000', '#FF1493', '#F28C28', '#FFD700', '#F2C200', '#2E8B57',
  '#006400', '#008080', '#1F5FAD', '#000080', '#191970', '#6B3FA0', '#7B4A2A', '#D2B48C',
];
const isHex = (s: string | null | undefined) => !!s && /^#[0-9A-Fa-f]{6}$/.test(s);

export function ColorPicker({ label, hint, value, onChange, autoValue, against, autoLabel }: {
  label: string; hint?: string;
  value: string | null;
  onChange: (v: string | null) => void;
  /** Si existe, se puede dejar en "Automático" (value = null) y se muestra este color calculado */
  autoValue?: string;
  /** Color contra el que se revisa el contraste (p. ej. el fondo, para un color de letra) */
  against?: string;
  autoLabel?: string;
}) {
  const lang = useLanguage() as 'es' | 'en';
  const auto = autoValue !== undefined && value == null;
  const shown = auto ? autoValue! : value;
  const valid = isHex(shown);
  const ratio = valid && against && isHex(against) ? contrast(shown!, against) : null;
  return (
    <View style={{ gap: space.xs }}>
      <Text variant="smallStrong">{label}</Text>
      {hint ? <Text variant="small" color={palette.ink2}>{hint}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View accessibilityLabel={valid ? `${colorName(shown!, lang)} ${shown}` : label}
          style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: valid ? shown! : 'transparent', borderWidth: 1, borderColor: palette.line }} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong">{valid ? colorName(shown!, lang) : '—'}{auto ? ` · ${autoLabel ?? t('dojo.colorAuto')}` : ''}</Text>
          <Text variant="small" color={palette.ink2}>{valid ? shown!.toUpperCase() : t('ranks.f_colorHint')}</Text>
        </View>
        {autoValue !== undefined ? (
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: auto }} onPress={() => onChange(auto ? autoValue! : null)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 32, borderRadius: radius.pill, borderWidth: 1,
              borderColor: auto ? palette.ink : palette.line, backgroundColor: auto ? palette.ink : palette.surface }}>
            <Icon name={auto ? 'check' : 'zap'} size={14} color={auto ? palette.inkOnDark : palette.ink2} />
            <Text variant="smallStrong" color={auto ? palette.inkOnDark : palette.ink2}>{t('dojo.colorAuto')}</Text>
          </Pressable>
        ) : null}
      </View>
      {!auto ? (
        <View style={{ maxWidth: 200 }}>
          <Field label={t('dojo.colorCode')} value={value ?? ''} maxLength={7} autoCapitalize="characters" placeholder="#RRGGBB"
            onChangeText={(v) => { const c = v.trim(); onChange(c === '' ? (autoValue !== undefined ? null : '') : c.startsWith('#') ? c : `#${c}`); }}
            error={value && !isHex(value) ? t('ranks.f_colorHint') : null} />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {SWATCHES.map((c) => {
          const on = !auto && value?.toUpperCase() === c;
          return (
            <Pressable key={c} accessibilityRole="button" accessibilityLabel={`${colorName(c, lang)} ${c}`} accessibilityState={{ selected: on }}
              onPress={() => onChange(c)}
              style={{ width: 28, height: 28, borderRadius: 6, backgroundColor: c, borderWidth: on ? 3 : 1, borderColor: on ? palette.ink : '#CFC9BB' }} />
          );
        })}
      </View>
      {ratio != null && ratio < 4.5 ? (
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Icon name="alert-triangle" size={14} color={palette.warning} />
          <Text variant="small" color={palette.warning} style={{ flex: 1 }}>{t('dojo.lowContrast')}</Text>
        </View>
      ) : null}
    </View>
  );
}
