import React from 'react';
import { Redirect, Slot } from 'expo-router';
import { useRanksEnabled } from '@/session/SessionProvider';

/** Grados y exámenes apagado en Ajustes: cualquier enlace a /ranks lleva al inicio */
export default function RanksLayout() {
  if (!useRanksEnabled()) return <Redirect href="/home" />;
  return <Slot />;
}
