import React, { useEffect, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { api, ApiError } from '../../api/client';
import type { PublicDojo } from '../../api/types';
import { detectDojoSlug } from '../../config';
import { getLanguage, t, useLanguage } from '../../i18n';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { palette, radius, space } from '../../theme/tokens';
import { AuthLayout, DojoBrand } from '../../ui/AuthLayout';
import { DateField, FormGrid, SwitchRow } from '../../ui/forms';
import { Checkbox, LegalBox } from '../../ui/LegalText';
import { PasswordRules, passwordOk, usePasswordPolicy } from '../../ui/PasswordRules';
import { Button, Field, Notice, Text } from '../../ui/primitives';
import { errorMessage } from '../../utils/errors';

type RegDojo = PublicDojo & { privacy_policy: string; privacy_version: string };
const rt = (k: string, o?: Record<string, unknown>) => t(`register.${k}`, o);

/**
 * Convierte lo que escriba la persona en el código del dojo:
 * "Seikoukan", "seikoukan.budodesk.com", "https://seikoukan.budodesk.com/login" o "…?dojo=seikoukan" → "seikoukan"
 */
export function normalizeDojoCode(input: string) {
  let s = input.trim().toLowerCase();
  const q = /[?&]dojo=([a-z0-9-]+)/.exec(s);
  if (q) return q[1];
  s = s.replace(/^[a-z]+:\/\//, '').split(/[/?#]/)[0];
  if (s.includes('.')) s = s.split('.')[0];
  return s.replace(/[^a-z0-9-]/g, '');
}

function isMinor(dob: string | null) {
  if (!dob) return false;
  const d = new Date(`${dob}T00:00:00`);
  const limit = new Date(); limit.setFullYear(limit.getFullYear() - 18);
  return d > limit;
}

/** Registro de un alumno: código del dojo → datos + aviso de privacidad → confirmar el correo */
export function Register() {
  useLanguage();
  const narrow = useWindowDimensions().width < 768; // celular: logo más grande
  const params = useLocalSearchParams<{ dojo?: string }>();
  const policy = usePasswordPolicy();
  const [code, setCode] = useState('');
  const [dojo, setDojo] = useState<RegDojo | null>(null);
  const [finding, setFinding] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [v, setV] = useState({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: null as string | null, password: '', password2: '' });
  const [privacy, setPrivacy] = useState(false);
  const [image, setImage] = useState(false);
  const [health, setHealth] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function find(raw: string) {
    const slug = normalizeDojoCode(raw);
    if (!slug) return;
    setFinding(true); setCodeError(null);
    try {
      setDojo(await api.public.get<RegDojo>(`/account/dojos/${encodeURIComponent(slug)}/registration`));
    } catch (e) {
      setCodeError(e instanceof ApiError && e.status === 404 ? rt('notFound') : errorMessage(e));
    } finally { setFinding(false); }
  }

  // Si ya viene el dojo (subdominio en web o ?dojo= en el enlace), se busca solo
  useEffect(() => {
    const s = params.dojo || detectDojoSlug();
    if (s) { setCode(s); find(s); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: keyof typeof v) => (x: string | null) => setV((o) => ({ ...o, [k]: x ?? '' }));
  const minor = isMinor(v.date_of_birth);
  const mismatch = (v.password2.length > 0 || tried) && v.password !== v.password2;

  async function submit() {
    if (!dojo) return;
    setTried(true); setError(null);
    if (!v.first_name.trim() || !v.email.trim() || !privacy) { setError(rt('required')); return; }
    if (minor) { setError(rt('minor')); return; }
    if (!passwordOk(v.password, policy)) { setError(t('auth.rulesMissing')); return; }
    if (v.password !== v.password2) { setError(t('auth.passwordsDontMatch')); return; }
    setBusy(true);
    try {
      const r = await api.public.post<{ membership_status: string }>('/account/register', {
        dojo_slug: dojo.slug, email: v.email.trim(), password: v.password,
        first_name: v.first_name.trim(), last_name: v.last_name.trim() || undefined,
        date_of_birth: v.date_of_birth || undefined, phone: v.phone.trim() || undefined,
        language: getLanguage(), privacy_accepted: true, privacy_version: dojo.privacy_version,
        image_rights: image, sensitive_data: health,
      });
      setDone(r.membership_status);
    } catch (e) {
      const code = (e as ApiError)?.code;
      setError(code === 'EMAIL_TAKEN' ? rt('emailTaken') : errorMessage(e));
      if (code === 'LEGAL_VERSION_CHANGED') find(dojo.slug);
    } finally { setBusy(false); }
  }

  const loginHref = dojo ? `/login?dojo=${encodeURIComponent(dojo.slug)}` : '/login';
  const footer = (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
      <Text variant="small" color={palette.ink2}>{rt('haveAccount')}</Text>
      <Link href={loginHref as never}><Text variant="smallStrong" style={{ textDecorationLine: 'underline' }}>{t('auth.signIn')}</Text></Link>
    </View>
  );

  return (
    <ThemeProvider accent={dojo?.color_primary} dojo={dojo}>
      <AuthLayout dojo={dojo} maxWidth={dojo ? 560 : 420}>
        {done ? (
          <>
            <View style={{ gap: 6 }}>
              <Text variant="title" accessibilityRole="header">{rt('doneTitle')}</Text>
              <Text color={palette.ink2}>{rt('doneBody', { email: v.email.trim() })}</Text>
              {done !== 'active' ? <Text color={palette.ink2}>{rt('doneApproval')}</Text> : null}
            </View>
            <Button label={t('auth.goToSignIn')} onPress={() => router.replace(loginHref as never)} fullWidth />
          </>
        ) : !dojo ? (
          <>
            <View style={{ gap: 6 }}>
              <Text variant="title" accessibilityRole="header">{rt('title')}</Text>
              <Text color={palette.ink2}>{rt('subtitle')}</Text>
            </View>
            {codeError ? <Notice tone="danger">{codeError}</Notice> : null}
            <Field label={rt('code')} hint={rt('codeHint')} value={code} onChangeText={setCode}
              autoCapitalize="none" autoCorrect={false} returnKeyType="search" onSubmitEditing={() => find(code)} />
            <Button label={rt('find')} onPress={() => find(code)} loading={finding} disabled={!normalizeDojoCode(code)} fullWidth />
            {footer}
          </>
        ) : (
          <>
            <View style={{ gap: 6 }}>
              <Text variant="title" accessibilityRole="header">{rt('title')}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md,
              borderWidth: 1, borderColor: palette.line, backgroundColor: palette.surface }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="caption" color={palette.ink3}>{rt('isYourDojo')}</Text>
                <DojoBrand dojo={dojo} size={narrow ? 52 : 44} />
              </View>
              <Pressable accessibilityRole="button" onPress={() => { setDojo(null); setPrivacy(false); }} hitSlop={8}>
                <Text variant="smallStrong" style={{ textDecorationLine: 'underline' }}>{rt('change')}</Text>
              </Pressable>
            </View>
            {dojo.self_registration === 'approval' ? <Text variant="small" color={palette.ink2}>{rt('approvalNote')}</Text> : null}
            {error ? <Notice tone="danger">{error}</Notice> : null}
            <FormGrid>
              <Field label={`${rt('firstName')} *`} value={v.first_name} onChangeText={set('first_name')} autoComplete="given-name" />
              <Field label={rt('lastName')} value={v.last_name} onChangeText={set('last_name')} autoComplete="family-name" />
            </FormGrid>
            <Field label={`${t('auth.email')} *`} value={v.email} onChangeText={set('email')} autoCapitalize="none"
              autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
            <FormGrid>
              <DateField label={rt('dob')} value={v.date_of_birth} onChange={(x) => setV((o) => ({ ...o, date_of_birth: x }))} />
              <Field label={rt('phone')} value={v.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" />
            </FormGrid>
            {minor ? <Notice tone="warning">{rt('minor')}</Notice> : null}
            <Field label={`${t('auth.password')} *`} value={v.password} onChangeText={set('password')} secureToggle
              autoComplete="new-password" textContentType="newPassword" />
            <PasswordRules password={v.password} policy={policy} showErrors={tried} />
            <Field label={`${t('auth.confirmPassword')} *`} value={v.password2} onChangeText={set('password2')} secureToggle
              autoComplete="new-password" textContentType="newPassword"
              error={mismatch ? t('auth.passwordsDontMatch') : null} onSubmitEditing={submit} />
            <View style={{ gap: space.sm }}>
              <Text variant="bodyStrong">{rt('privacyTitle', { dojo: dojo.name })}</Text>
              <LegalBox text={dojo.privacy_policy} />
              <Checkbox required invalid={tried} value={privacy} onChange={setPrivacy} label={rt('privacyCheck', { dojo: dojo.name })} />
              <View style={{ paddingLeft: 34 }}>
                <Text variant="caption" color={palette.ink3}>{t('legal.optionalSelf')}</Text>
                <SwitchRow label={t('legal.imageRights')} value={image} onChange={setImage} />
                <SwitchRow label={t('legal.sensitive')} value={health} onChange={setHealth} />
                <Text variant="caption" color={palette.ink3}>{t('legal.optionalHint')}</Text>
              </View>
            </View>
            <Button label={rt('submit')} onPress={submit} loading={busy} disabled={minor} fullWidth />
            {footer}
          </>
        )}
      </AuthLayout>
    </ThemeProvider>
  );
}
