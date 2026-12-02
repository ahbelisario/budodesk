import React, { useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { API_URL } from '../config';
import { palette, radius, space } from '../theme/tokens';
import { errorMessage } from '../utils/errors';
import { Button, Notice, Text } from './primitives';

const fullUrl = (u: string) => (u.startsWith('http') ? u : `${API_URL}${u}`);

/** Abre la imagen completa (pestaña nueva en web, navegador en el celular) */
export function openImage(url: string) {
  const u = fullUrl(url);
  if (Platform.OS === 'web') window.open(u, '_blank'); else Linking.openURL(u);
}

/** Miniatura que se abre en grande al tocarla */
export function ImageThumb({ url, size = 96, label }: { url: string; size?: number; label?: string }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={() => openImage(url)}>
      <Image source={{ uri: fullUrl(url) }} contentFit="cover"
        style={{ width: size, height: size * 0.75, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.line }} />
    </Pressable>
  );
}

/**
 * Elegir una foto de la galería (o una foto del ticket en el celular) y subirla.
 * upload: recibe la uri local y el tipo; devuelve la URL guardada.
 */
export function ImageAttach({ url, onChange, upload, label, changeLabel, removeLabel, required, invalid }: {
  url: string | null; onChange: (u: string | null) => void;
  upload: (uri: string, mime?: string) => Promise<{ url: string }>;
  label: string; changeLabel: string; removeLabel: string; required?: boolean; invalid?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function pick() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (res.canceled || !res.assets?.[0]) return;
    setBusy(true); setErr(null);
    try { onChange((await upload(res.assets[0].uri, res.assets[0].mimeType ?? undefined)).url); }
    catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <View style={{ gap: space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
        <Button label={`${url ? changeLabel : label}${required ? ' *' : ''}`} icon="camera" variant="secondary" size="sm" loading={busy} onPress={pick} />
        {url ? <Button label={removeLabel} variant="ghost" size="sm" onPress={() => onChange(null)} /> : null}
      </View>
      {url ? <ImageThumb url={url} /> : invalid && required ? <Text variant="caption" color={palette.danger}>{label} *</Text> : null}
      {err ? <Notice tone="danger">{err}</Notice> : null}
    </View>
  );
}
