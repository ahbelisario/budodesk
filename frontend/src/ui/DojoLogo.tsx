import React, { useState } from 'react';
import { Image, type ImageLoadEventData } from 'expo-image';

// Proporción (ancho / alto) de cada logo ya cargado: evita que salte de tamaño al volver a dibujarlo
const ratios = new Map<string, number>();

/**
 * Logo del dojo respetando su forma: un logo cuadrado (escudo, emblema) ocupa `height × height`;
 * uno ancho (emblema + letras) crece a lo ancho hasta `maxWidth` en vez de encogerse dentro de un cuadro.
 */
export function DojoLogo({ uri, height, maxWidth = height * 3.2, label, onRatio }: {
  uri: string; height: number; maxWidth?: number; label: string; onRatio?: (r: number) => void;
}) {
  const [ratio, setRatio] = useState(() => ratios.get(uri) ?? 1);
  const onLoad = (e: ImageLoadEventData) => {
    const { width, height: h } = e.source;
    if (!width || !h) return;
    const r = width / h;
    ratios.set(uri, r);
    setRatio(r);
    onRatio?.(r);
  };
  const width = Math.min(Math.max(height * ratio, height * 0.6), maxWidth);
  return (
    <Image source={{ uri }} accessibilityLabel={label} onLoad={onLoad} contentFit="contain"
      style={{ width, height, borderRadius: ratio > 1.3 ? 4 : height / 4 }} />
  );
}

/** ¿El logo ya conocido es ancho (trae el nombre)? */
export const isWideLogo = (uri: string | null | undefined) => !!uri && (ratios.get(uri) ?? 1) >= 2;
