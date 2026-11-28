import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { palette, radius, space } from '../theme/tokens';
import { Icon, Text } from './primitives';

/**
 * Texto legal en formato sencillo:  "# Título", "## Subtítulo", "- viñeta", párrafos.
 * Lo que falta llenar ([[COMPLETAR: …]]) se resalta.
 */
export function LegalText({ text, compact }: { text: string; compact?: boolean }) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (k: string) => {
    if (!bullets.length) return;
    const items = bullets;
    bullets = [];
    blocks.push(
      <View key={k} style={{ gap: 4, paddingLeft: space.xxs }}>
        {items.map((b, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: space.xs }}>
            <Text variant={compact ? 'small' : 'body'} color={palette.ink2}>•</Text>
            <View style={{ flex: 1 }}><Inline text={b} compact={compact} /></View>
          </View>
        ))}
      </View>,
    );
  };
  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    if (/^\s*-\s+/.test(line)) { bullets.push(line.replace(/^\s*-\s+/, '')); return; }
    flush(`b${i}`);
    if (!line.trim()) return;
    if (line.startsWith('## ')) {
      blocks.push(<Text key={i} variant="smallStrong" style={{ marginTop: space.xxs }}>{line.slice(3)}</Text>);
    } else if (line.startsWith('# ')) {
      blocks.push(<Text key={i} variant={compact ? 'bodyStrong' : 'heading'} style={{ marginTop: space.xs }} accessibilityRole="header">{line.slice(2)}</Text>);
    } else {
      blocks.push(<Inline key={i} text={line} compact={compact} />);
    }
  });
  flush('end');
  return <View style={{ gap: compact ? space.xs : space.sm }}>{blocks}</View>;
}

function Inline({ text, compact }: { text: string; compact?: boolean }) {
  const parts = text.split(/(\[\[COMPLETAR:[^\]]*\]\])/g);
  return (
    <Text variant={compact ? 'small' : 'body'} color={palette.ink2}>
      {parts.map((p, i) => (p.startsWith('[[COMPLETAR')
        ? <Text key={i} variant={compact ? 'smallStrong' : 'bodyStrong'} color={palette.warning}
            style={{ backgroundColor: palette.warningBg }}>{p}</Text>
        : p))}
    </Text>
  );
}

/** Caja con scroll para leer un aviso dentro de un formulario */
export function LegalBox({ text, maxHeight = 260 }: { text: string; maxHeight?: number }) {
  return (
    <ScrollView style={{ maxHeight, borderWidth: 1, borderColor: palette.line, borderRadius: radius.md, backgroundColor: palette.paper }}
      contentContainerStyle={{ padding: space.md }} nestedScrollEnabled>
      <LegalText text={text} compact />
    </ScrollView>
  );
}

/** Casilla de verificación */
export function Checkbox({ label, value, onChange, required, invalid }: {
  label: string; value: boolean; onChange: (v: boolean) => void; required?: boolean; invalid?: boolean;
}) {
  const { accent } = useTheme();
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="checkbox" accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start', paddingVertical: space.xxs }}>
      <View style={{
        width: 22, height: 22, borderRadius: 6, marginTop: 1, alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: value ? accent : invalid ? palette.danger : palette.ink3,
        backgroundColor: value ? accent : 'transparent',
      }}>
        {value ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
      </View>
      <Text variant="body" style={{ flex: 1 }} color={invalid && !value ? palette.danger : palette.ink}>
        {label}{required ? ' *' : ''}
      </Text>
    </Pressable>
  );
}
