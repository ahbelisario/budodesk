import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { legalApi, type PendingConsents } from '../api/legal';
import { t, useLanguage } from '../i18n';
import { AuthLayout } from '../ui/AuthLayout';
import { ConsentForm, consentAnswer, consentComplete, hasPending, initialConsent, type ConsentState } from '../ui/ConsentForm';
import { Button, Loading, Notice, Text } from '../ui/primitives';
import { palette, space } from '../theme/tokens';
import { errorMessage } from '../utils/errors';
import type { PublicDojo } from '../api/types';
import { useSession } from './SessionProvider';

const lt = (k: string) => t(`legal.${k}`);

/**
 * Antes de entrar a la app: avisos de privacidad pendientes (versión nueva del aviso del dojo,
 * menores a cargo, o los documentos de BudoDesk para el dueño). En "Ver como" no se piden.
 * Si la consulta falla, no bloquea (se vuelve a pedir la próxima vez).
 */
export function ConsentGate({ children }: { children: React.ReactNode }) {
  useLanguage();
  const { user, dojo, impersonation, logout } = useSession();
  const [pending, setPending] = useState<PendingConsents | null>(null);
  const [state, setState] = useState<ConsentState | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<number | null>(null); // usuario ya revisado

  const load = useCallback(async () => {
    const uid = user?.id ?? null;
    if (impersonation) { setPending(null); setChecked(uid); return; }
    try {
      const p = await legalApi.pending();
      setPending(p); setState(initialConsent(p)); setTried(false);
    } catch { setPending(null); } finally { setChecked(uid); }
  }, [impersonation, user?.id]);

  useEffect(() => { load(); }, [load]);

  if (checked !== (user?.id ?? null) && !impersonation) return <Loading />;

  if (!pending || !state || !hasPending(pending)) return <>{children}</>;

  async function accept() {
    if (!pending || !state) return;
    setTried(true);
    if (!consentComplete(pending, state)) { setError(lt('required')); return; }
    setBusy(true); setError(null);
    try {
      const next = await legalApi.accept(consentAnswer(pending, state));
      setPending(next); setState(initialConsent(next)); setTried(false);
    } catch (e) { setError(errorMessage(e)); await load(); } finally { setBusy(false); }
  }

  return (
    <AuthLayout dojo={(dojo as unknown as PublicDojo) ?? null} maxWidth={620}>
      <View style={{ gap: 6 }}>
        <Text variant="title" accessibilityRole="header">{lt('gateTitle')}</Text>
        <Text color={palette.ink2}>{lt('gateBody')}</Text>
      </View>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <ConsentForm pending={pending} value={state} onChange={setState} tried={tried} />
      <View style={{ gap: space.sm }}>
        <Button label={lt('accept')} onPress={accept} loading={busy} fullWidth />
        <Button label={lt('signOut')} variant="ghost" onPress={() => logout()} fullWidth />
      </View>
    </AuthLayout>
  );
}
