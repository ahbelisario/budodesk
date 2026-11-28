import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Link, useLocalSearchParams } from 'expo-router';
import { api } from '../api/client';
import { usePublicDojo } from '../session/usePublicDojo';
import { AuthLayout } from './AuthLayout';
import { Button, Field, Notice, Text } from './primitives';
import { PasswordRules, passwordOk, usePasswordPolicy } from './PasswordRules';
import { ThemeProvider } from '../theme/ThemeProvider';
import { palette, space } from '../theme/tokens';
import { t } from '../i18n';
import { errorMessage } from '../utils/errors';
import { legalApi, type PendingConsents } from '../api/legal';
import { ConsentForm, consentAnswer, consentComplete, hasPending, initialConsent, type ConsentState } from './ConsentForm';

/** Crear contraseña (acceso nuevo) o restablecerla, a partir del token del correo */
export function SetPasswordForm({ mode }: { mode: 'reset' | 'set' }) {
  const params = useLocalSearchParams<{ token?: string; dojo?: string }>();
  const { dojo } = usePublicDojo(params.dojo);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const policy = usePasswordPolicy();
  const [tried, setTried] = useState(false);
  const mismatch = (pw2.length > 0 || tried) && pw !== pw2;
  // Avisos de privacidad que esta persona tiene pendientes (el del dojo; el de BudoDesk si es dueño)
  const [pending, setPending] = useState<PendingConsents | null>(null);
  const [consent, setConsent] = useState<ConsentState | null>(null);
  useEffect(() => {
    if (!params.token) return;
    legalApi.pendingForToken(params.token)
      .then((p) => { if (hasPending(p)) { setPending(p); setConsent(initialConsent(p)); } })
      .catch(() => {}); // si falla, se piden al entrar
  }, [params.token]);

  async function submit() {
    // El botón siempre se puede presionar: si falta algo, se marca en rojo qué es
    setTried(true);
    if (!passwordOk(pw, policy)) { setError(t('auth.rulesMissing')); return; }
    if (pw !== pw2) { setError(t('auth.passwordsDontMatch')); return; }
    if (pending && consent && !consentComplete(pending, consent)) { setError(t('legal.required')); return; }
    if (!params.token) return;
    setBusy(true); setError(null);
    try {
      await api.public.post('/account/password/reset', {
        token: params.token, password: pw,
        consents: pending && consent ? consentAnswer(pending, consent) : undefined,
      });
      setDone(true);
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <ThemeProvider accent={dojo?.color_primary} dojo={dojo}>
      <AuthLayout dojo={dojo} maxWidth={pending ? 560 : 420}>
        <View style={{ gap: 6 }}>
          <Text variant="title" accessibilityRole="header">{mode === 'set' ? t('auth.setTitle') : t('auth.resetTitle')}</Text>
          {mode === 'set' ? <Text color={palette.ink2}>{t('auth.setBody')}</Text> : null}
        </View>
        {!params.token ? <Notice tone="danger">{t('auth.missingToken')}</Notice>
          : done ? <Notice tone="success">{t('auth.passwordUpdated')}</Notice> : (
            <View style={{ gap: space.md }}>
              {error ? <Notice tone="danger">{error}</Notice> : null}
              <Field label={t('auth.newPassword')} value={pw} onChangeText={setPw} secureToggle autoComplete="new-password"
                textContentType="newPassword" />
              <PasswordRules password={pw} policy={policy} showErrors={tried} />
              <Field label={t('auth.confirmPassword')} value={pw2} onChangeText={setPw2} secureToggle autoComplete="new-password"
                error={mismatch ? t('auth.passwordsDontMatch') : null} onSubmitEditing={submit} />
              {pending && consent ? <ConsentForm pending={pending} value={consent} onChange={setConsent} tried={tried} /> : null}
              <Button label={t('common.save')} onPress={submit} loading={busy} fullWidth />
            </View>
          )}
        <Link href="/login" style={{ alignSelf: 'center' }}>
          <Text variant="smallStrong" style={{ textDecorationLine: 'underline' }}>{t('auth.goToSignIn')}</Text>
        </Link>
      </AuthLayout>
    </ThemeProvider>
  );
}
