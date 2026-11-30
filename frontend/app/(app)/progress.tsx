import React from 'react';
import { Redirect } from 'expo-router';
import { useRanksEnabled } from '@/session/SessionProvider';
import { MyProgress } from '@/screens/ranks/MyProgress';

export default function Screen() {
  if (!useRanksEnabled()) return <Redirect href="/home" />;
  return <MyProgress />;
}
