import React, { useRef, useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import { Link, Redirect } from 'expo-router';
import { useSession } from '@/session/SessionProvider';
import { usePublicDojo } from '@/session/usePublicDojo';
import { AuthLayout } from '@/ui/AuthLayout';
import { Button, Field, Notice, Text } from '@/ui/primitives';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { palette, space } from '@/theme/tokens';
import { t } from '@/i18n';
import { errorMessage } from '@/utils/errors';
import { Checkbox } from '@/ui/LegalText';
import { isStandalone } from '@/push/webPush';

// "Mantener la sesión iniciada": solo en el navegador (en la app y en la app instalada siempre se mantiene).
// Se recuerda la última elección de este navegador, así la computadora de recepción se queda sin marcar.
const REMEMBER_KEY = 'budodesk.remember';
const showRemember = () => Platform.OS === 'web' && !isStandalone();
function initialRemember() {
  if (!showRemember()) return true;
  try { return window.localStorage.getItem(REMEMBER_KEY) !== '0'; } catch { return true; }
}

export default function Login() {
  const { status, login } = useSession();
  const { slug, dojo } = usePublicDojo();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remember, setRemember] = useState(initialRemember);
  const passwordRef = useRef<TextInput>(null);

  if (status === 'ready') return <Redirect href="/home" />;
  if (status === 'chooseDojo') return <Redirect href="/choose-dojo" />;

  async function submit() {
    if (!identifier.trim() || !password) return;
    setBusy(true); setError(null);
    if (showRemember()) { try { window.localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0'); } catch { /* sin almacenamiento */ } }
    try {
      // dojo_slug solo si la persona pertenece a ese dojo; si no, el servidor decide
      await login(identifier.trim(), password, slug, remember).catch(async (e) => {
        if (e?.code === 'NOT_A_MEMBER' && slug) return login(identifier.trim(), password, null, remember);
        throw e;
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ThemeProvider accent={dojo?.color_primary} dojo={dojo}>
      <AuthLayout dojo={dojo}>
        <View style={{ gap: 6 }}>
          <Text variant="title" accessibilityRole="header">{t('auth.signInTitle')}</Text>
          <Text color={palette.ink2}>{t('auth.signInSubtitle')}</Text>
        </View>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <View style={{ gap: space.md }}>
          <Field
            label={t('auth.identifier')} value={identifier} onChangeText={setIdentifier}
            autoCapitalize="none" autoCorrect={false} autoComplete="username" keyboardType="email-address"
            textContentType="username" returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <Field
            ref={passwordRef} label={t('auth.password')} value={password} onChangeText={setPassword}
            secureToggle autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: showRemember() ? 'space-between' : 'flex-end', gap: space.sm, flexWrap: 'wrap' }}>
            {showRemember() ? <Checkbox label={t('security.remember')} value={remember} onChange={setRemember} /> : null}
            <Link href="/forgot-password">
              <Text variant="smallStrong" style={{ textDecorationLine: 'underline' }}>{t('auth.forgot')}</Text>
            </Link>
          </View>
        </View>
        <Button label={t('auth.signIn')} onPress={submit} loading={busy} disabled={!identifier.trim() || !password} fullWidth />
        {/* Alumnos nuevos: registro con el código del dojo */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Text variant="small" color={palette.ink2}>{t('auth.noAccount')}</Text>
          <Link href={(slug ? `/register?dojo=${encodeURIComponent(slug)}` : '/register') as never}>
            <Text variant="smallStrong" style={{ textDecorationLine: 'underline' }}>{t('auth.register')}</Text>
          </Link>
        </View>
        {/* En budodesk.com (sin dojo en la dirección): invitación a registrar un dojo. En la app nativa no:
            los planes de BudoDesk se contratan en la web. */}
        {!slug && Platform.OS === 'web' ? (
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Text variant="small" color={palette.ink2}>{t('signup.ownDojo')}</Text>
            <Link href="/signup"><Text variant="smallStrong" style={{ textDecorationLine: 'underline' }}>{t('signup.ownDojoLink')}</Text></Link>
          </View>
        ) : null}
      </AuthLayout>
    </ThemeProvider>
  );
}
