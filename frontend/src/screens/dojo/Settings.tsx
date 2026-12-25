/** Ajustes del dojo (admin): general, apariencia, clases y alta, cobro, legal y actividad */
import { useSubscription } from '../../session/useSubscription';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { dojoApi, uploadLogo, type DojoSettings, type Location, type PaymentSettings } from '../../api/dojo';
import { API_URL } from '../../config';
import { useSession } from '../../session/SessionProvider';
import { useApi } from '../../utils/useApi';
import { errorMessage } from '../../utils/errors';
import { Screen } from '../../ui/Screen';
import { Badge, Button, Card, Divider, EmptyState, Field, Icon, IconButton, Loading, Notice, SectionHeader, Text } from '../../ui/primitives';
import { Dialog } from '../../ui/Dialog';
import { FormGrid, Select, SwitchRow, Tabs } from '../../ui/forms';
import { palette, radius, space } from '../../theme/tokens';
import { onColor, themePalette } from '../../theme/tokens';
import { ColorPicker } from '../../ui/ColorPicker';
import { useIsWide } from '../../navigation/AppShell';
import { t, useLanguage } from '../../i18n';
import { dateTimeShort, money } from '../../utils/format';
import { isHex } from '../ranks/bits';
import { DisciplinesCard } from '../ranks/Structure';
import { dt } from './Announcements';
import { OnlinePayments } from './OnlinePayments';
import { legalApi, type LegalTemplate, type RenderedTemplate } from '../../api/legal';
import { LegalText } from '../../ui/LegalText';
import { HelpTitle } from '../../screens/help/Help';
import { DojoSecurityTab } from '../security/SessionPolicy';
import { ClosuresCard } from '../classes/Closures';

type Msg = { tone: 'success' | 'danger'; text: string } | null;
type TabKey = 'general' | 'look' | 'classes' | 'payments' | 'legal' | 'security' | 'activity';
type S = Partial<DojoSettings>;

const TIMEZONES = ['America/Mexico_City', 'America/Monterrey', 'America/Chihuahua', 'America/Hermosillo', 'America/Mazatlan', 'America/Tijuana', 'America/Cancun',
  'America/Bogota', 'America/Lima', 'America/Santiago', 'America/Argentina/Buenos_Aires', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Europe/Madrid'];
const CURRENCIES = ['MXN', 'USD', 'COP', 'PEN', 'CLP', 'ARS', 'EUR'];

/** Guarda solo lo que cambió */
function useSettingsForm(base: DojoSettings | undefined) {
  const [v, setV] = useState<S>({});
  useEffect(() => { if (base) setV(base); }, [base]);
  const set = <K extends keyof DojoSettings>(k: K) => (x: DojoSettings[K] | null) => setV((o) => ({ ...o, [k]: x }));
  const txt = (k: keyof DojoSettings) => ({ value: (v[k] as string | null | undefined) ?? '', onChangeText: (x: string) => setV((o) => ({ ...o, [k]: x })) });
  const diff = () => {
    if (!base) return {};
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) {
      let n = typeof val === 'string' ? val.trim() : val;
      if (n === '' && k !== 'name') n = null;
      if ((n ?? null) !== ((base as Record<string, unknown>)[k] ?? null)) out[k] = k === 'require_membership_to_book' || k === 'feature_ranks' ? !!n : n;
    }
    return out;
  };
  return { v, set, txt, diff };
}

function SaveBar({ busy, msg, onSave }: { busy: boolean; msg: Msg; onSave: () => void }) {
  return (
    <View style={{ gap: space.sm }}>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <Button label={dt('save')} variant="dark" icon="check" loading={busy} onPress={onSave} style={{ alignSelf: 'flex-end' }} />
    </View>
  );
}

// ---------------------------------------------------------------------------
function GeneralTab({ base, onSaved }: { base: DojoSettings; onSaved: (d: DojoSettings) => void }) {
  const f = useSettingsForm(base);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<Msg>(null);
  async function save() {
    const body = f.diff();
    if (!f.v.name?.trim()) { setMsg({ tone: 'danger', text: dt('required') }); return; }
    if (!Object.keys(body).length) { setMsg({ tone: 'success', text: dt('saved') }); return; }
    setBusy(true); setMsg(null);
    try { onSaved(await dojoApi.updateSettings(body as never)); setMsg({ tone: 'success', text: dt('saved') }); } catch (e) { setMsg({ tone: 'danger', text: errorMessage(e) }); } finally { setBusy(false); }
  }
  return (
    <View style={{ gap: space.lg }}>
      <Card style={{ gap: space.md }}>
        <Text variant="bodyStrong">{dt('s_identity')}</Text>
        <FormGrid>
          <Field label={`${dt('f_name')} *`} {...f.txt('name')} />
          <Field label={dt('f_shortName')} {...f.txt('short_name')} hint={dt('f_shortNameHint')} maxLength={50} />
          <Field label={dt('f_legalName')} {...f.txt('legal_name')} />
          <Field label={dt('f_taxId')} {...f.txt('tax_id')} autoCapitalize="characters" />
        </FormGrid>
      </Card>
      <Card style={{ gap: space.sm }}>
        <Text variant="bodyStrong">{dt('s_features')}</Text>
        <SwitchRow label={dt('f_featureRanks')} hint={dt('f_featureRanksHint')} value={f.v.feature_ranks !== 0}
          onChange={(x) => f.set('feature_ranks')((x ? 1 : 0) as never)} />
      </Card>
      <Card style={{ gap: space.md }}>
        <Text variant="bodyStrong">{dt('s_contact')}</Text>
        <FormGrid>
          <Field label={dt('f_phone')} {...f.txt('phone')} keyboardType="phone-pad" />
          <Field label={dt('f_email')} {...f.txt('email')} keyboardType="email-address" autoCapitalize="none" />
          <Field label={dt('f_website')} {...f.txt('website')} autoCapitalize="none" keyboardType="url" />
        </FormGrid>
        <Text variant="bodyStrong">{dt('s_social')}</Text>
        <FormGrid>
          <Field label={dt('f_facebook')} {...f.txt('facebook_url')} autoCapitalize="none" />
          <Field label={dt('f_instagram')} {...f.txt('instagram_url')} autoCapitalize="none" />
          <Field label={dt('f_tiktok')} {...f.txt('tiktok_url')} autoCapitalize="none" />
        </FormGrid>
      </Card>
      <Card style={{ gap: space.md }}>
        <Text variant="bodyStrong">{dt('s_address')}</Text>
        <FormGrid>
          <Field label={dt('f_address1')} {...f.txt('address_line1')} />
          <Field label={dt('f_address2')} {...f.txt('address_line2')} />
          <Field label={dt('f_city')} {...f.txt('city')} />
          <Field label={dt('f_state')} {...f.txt('state')} />
          <Field label={dt('f_postal')} {...f.txt('postal_code')} />
          <Field label={dt('f_country')} {...f.txt('country_code')} autoCapitalize="characters" maxLength={2} />
        </FormGrid>
      </Card>
      <Card style={{ gap: space.md }}>
        <Text variant="bodyStrong">{dt('s_region')}</Text>
        <FormGrid>
          <Select label={dt('f_timezone')} value={f.v.timezone ?? null} onChange={(x) => x && f.set('timezone')(x)}
            options={[...new Set([base.timezone, ...TIMEZONES])].map((z) => ({ value: z, label: z.replace(/_/g, ' ') }))} />
          <Select label={dt('f_currency')} value={f.v.currency ?? null} onChange={(x) => x && f.set('currency')(x)}
            options={[...new Set([base.currency, ...CURRENCIES])].map((c) => ({ value: c, label: c }))} />
          <Select label={dt('f_language')} value={f.v.language ?? null} onChange={(x) => x && f.set('language')(x)}
            options={[{ value: 'es', label: dt('lang_es') }, { value: 'en', label: dt('lang_en') }]} />
        </FormGrid>
      </Card>
      <SaveBar busy={busy} msg={msg} onSave={save} />
    </View>
  );
}

// ---------------------------------------------------------------------------
const DEF = themePalette({});

/** Vista previa en miniatura: menú, fondo, tarjeta, texto y botón con los colores elegidos (sin guardar) */
function ThemePreview({ p, primary, name, logo }: { p: ReturnType<typeof themePalette>; primary: string; name: string; logo: string | null }) {
  const wide = useIsWide();
  const item = (label: string, active?: boolean) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 6, backgroundColor: active ? p.navRaised : 'transparent' }}>
      <View style={{ width: 3, height: 12, borderRadius: 2, backgroundColor: active ? primary : 'transparent' }} />
      <Text variant="small" color={active ? p.navText : p.navMuted}>{label}</Text>
    </View>
  );
  const mark = logo
    ? <Image source={{ uri: logo }} style={{ width: 26, height: 26, borderRadius: 6 }} resizeMode="contain" />
    : <View style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: primary, alignItems: 'center', justifyContent: 'center' }}><Text variant="smallStrong" color={onColor(primary)}>{name.slice(0, 1).toUpperCase()}</Text></View>;
  return (
    <View style={{ flexDirection: wide ? 'row' : 'column', borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: palette.line, minHeight: 220 }}>
      <View style={{ backgroundColor: p.nav, padding: space.sm, gap: 4, width: wide ? 180 : undefined }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, paddingBottom: 6 }}>
          {mark}
          <Text variant="smallStrong" color={p.navText} numberOfLines={1} style={{ flex: 1 }}>{name}</Text>
        </View>
        {wide ? <>{item(t('nav.home'), true)}{item(t('nav.members'))}{item(t('nav.classes'))}</> : null}
      </View>
      <View style={{ flex: 1, backgroundColor: p.paper, padding: space.md, gap: space.sm }}>
        <Text variant="heading" color={p.ink}>{dt('c_sampleTitle')}</Text>
        <Text variant="small" color={p.ink2}>{dt('c_sampleText')}</Text>
        <View style={{ backgroundColor: p.surface, borderRadius: radius.md, borderWidth: 1, borderColor: p.line, padding: space.sm, gap: 6 }}>
          <Text variant="bodyStrong" color={p.ink}>{dt('c_sampleCard')}</Text>
          <Text variant="small" color={p.ink2}>{dt('c_sampleCardText')}</Text>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <View style={{ backgroundColor: primary, borderRadius: radius.pill, paddingHorizontal: 14, height: 32, justifyContent: 'center' }}>
              <Text variant="smallStrong" color={onColor(primary)}>{dt('previewButton')}</Text>
            </View>
            <View style={{ backgroundColor: p.ink, borderRadius: radius.pill, paddingHorizontal: 12, height: 28, justifyContent: 'center' }}>
              <Text variant="caption" color={p.inkOnDark}>{dt('c_sampleChip')}</Text>
            </View>
            <View style={{ backgroundColor: p.successBg, borderRadius: radius.pill, paddingHorizontal: 10, height: 24, justifyContent: 'center' }}>
              <Text variant="caption" color={p.success}>{t('members.st_active')}</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

function LookTab({ base, onSaved }: { base: DojoSettings; onSaved: (d: DojoSettings) => void }) {
  const f = useSettingsForm(base);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<Msg>(null);
  const [logo, setLogo] = useState(base.logo_url);
  const [uploading, setUploading] = useState(false);
  const primary = isHex(f.v.color_primary) ? f.v.color_primary! : '#B71C1C';
  const okc = (x: string | null | undefined) => (isHex(x) ? x : null);
  const preview = themePalette({ bg: okc(f.v.color_bg), text: okc(f.v.color_text), nav: okc(f.v.color_nav), navText: okc(f.v.color_nav_text) });

  async function pickLogo() {
    setMsg(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setMsg({ tone: 'danger', text: t('members.photoPermission') }); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 });
    if (res.canceled || !res.assets?.[0]) return;
    setUploading(true);
    try {
      const a = res.assets[0];
      const { url } = await uploadLogo(a.uri, a.mimeType ?? 'image/png');
      setLogo(url); onSaved({ ...base, logo_url: url }); setMsg({ tone: 'success', text: dt('logoUpdated') });
    } catch (e) { setMsg({ tone: 'danger', text: errorMessage(e) }); } finally { setUploading(false); }
  }
  async function save() {
    for (const k of ['color_primary', 'color_bg', 'color_text', 'color_nav', 'color_nav_text'] as const) {
      if (f.v[k] && !isHex(f.v[k])) { setMsg({ tone: 'danger', text: t('ranks.f_colorHint') }); return; }
    }
    const body = f.diff();
    if (!Object.keys(body).length) { setMsg({ tone: 'success', text: dt('saved') }); return; }
    setBusy(true); setMsg(null);
    try { onSaved(await dojoApi.updateSettings(body as never)); setMsg({ tone: 'success', text: dt('saved') }); } catch (e) { setMsg({ tone: 'danger', text: errorMessage(e) }); } finally { setBusy(false); }
  }
  const logoSrc = logo ? (logo.startsWith('http') ? logo : `${API_URL}${logo}`) : null;

  return (
    <View style={{ gap: space.lg }}>
      <Card style={{ gap: space.md }}>
        <Text variant="bodyStrong">{dt('logo')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' }}>
          <View style={{ width: 88, height: 88, borderRadius: radius.lg, backgroundColor: logoSrc ? palette.surface : primary, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {logoSrc ? <Image source={{ uri: logoSrc }} style={{ width: 80, height: 80 }} resizeMode="contain" accessibilityLabel={dt('logo')} />
              : <Text style={{ fontSize: 36 }} color={onColor(primary)}>{(base.short_name ?? base.name).slice(0, 1).toUpperCase()}</Text>}
          </View>
          <View style={{ gap: 6, flex: 1, minWidth: 200 }}>
            <Button label={dt('changeLogo')} size="sm" variant="secondary" icon="image" loading={uploading} onPress={pickLogo} style={{ alignSelf: 'flex-start' }} />
            <Text variant="small" color={palette.ink2}>{dt('logoHint')}</Text>
          </View>
        </View>
      </Card>
      <Card style={{ gap: space.lg }}>
        <Text variant="bodyStrong">{dt('colors')}</Text>
        <ColorPicker label={dt('c_primary')} hint={dt('c_primaryHint')} value={f.v.color_primary ?? null}
          onChange={(x) => f.set('color_primary')(x ?? '')} />
        <Divider />
        <Text variant="bodyStrong">{dt('c_navTitle')}</Text>
        <Text variant="small" color={palette.ink2} style={{ marginTop: -space.sm }}>{dt('c_navHint')}</Text>
        <FormGrid>
          <ColorPicker label={dt('c_navBg')} value={f.v.color_nav ?? null} autoValue={DEF.nav} autoLabel={dt('colorDefault')}
            onChange={(x) => f.set('color_nav')(x)} />
          <ColorPicker label={dt('c_navText')} value={f.v.color_nav_text ?? null} autoValue={preview.navText}
            against={preview.nav} onChange={(x) => f.set('color_nav_text')(x)} />
        </FormGrid>
        <Divider />
        <Text variant="bodyStrong">{dt('c_bgTitle')}</Text>
        <Text variant="small" color={palette.ink2} style={{ marginTop: -space.sm }}>{dt('c_bgHint')}</Text>
        <FormGrid>
          <ColorPicker label={dt('c_bg')} value={f.v.color_bg ?? null} autoValue={DEF.paper} autoLabel={dt('colorDefault')}
            onChange={(x) => f.set('color_bg')(x)} />
          <ColorPicker label={dt('c_text')} value={f.v.color_text ?? null} autoValue={preview.ink}
            against={preview.surface} onChange={(x) => f.set('color_text')(x)} />
        </FormGrid>
        <View style={{ flexDirection: 'row' }}>
          <Button label={dt('c_reset')} size="sm" variant="ghost" icon="rotate-ccw" onPress={() => {
            f.set('color_bg')(null); f.set('color_text')(null); f.set('color_nav')(null); f.set('color_nav_text')(null);
          }} />
        </View>
      </Card>
      <Card style={{ gap: space.sm }}>
        <Text variant="bodyStrong">{dt('preview')}</Text>
        <Text variant="small" color={palette.ink2}>{dt('c_previewHint')}</Text>
        <ThemePreview p={preview} primary={primary} name={base.short_name ?? base.name} logo={logoSrc} />
      </Card>
      <SaveBar busy={busy} msg={msg} onSave={save} />
    </View>
  );
}

// ---------------------------------------------------------------------------
function LocationsCard() {
  const data = useApi(() => dojoApi.locations(), []);
  const { limits, planName } = useSubscription();
  const [dlg, setDlg] = useState<{ open: boolean; loc: Location | null }>({ open: false, loc: null });
  const [name, setName] = useState(''); const [address, setAddress] = useState(''); const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  function open(loc: Location | null) { setDlg({ open: true, loc }); setName(loc?.name ?? ''); setAddress(loc?.address ?? ''); setActive(loc ? !!loc.active : true); setErr(null); }
  async function save() {
    if (!name.trim()) { setErr(dt('required')); return; }
    setBusy(true); setErr(null);
    try {
      if (dlg.loc) await dojoApi.updateLocation(dlg.loc.id, { name: name.trim(), address: address.trim() || null, active });
      else await dojoApi.createLocation({ name: name.trim(), address: address.trim() || null });
      setDlg({ open: false, loc: null }); data.reload();
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <Card style={{ gap: space.sm }}>
      <SectionHeader title={dt('locations')} action={<Button label={dt('newLocation')} size="sm" variant="secondary" icon="plus" onPress={() => open(null)} />} />
      <Text variant="small" color={palette.ink2}>{dt('locationsHint')}{limits?.locations != null ? ` ${t('plan.locationsHint', { plan: planName, limit: limits.locations })}` : ''}</Text>
      {data.loading ? <Loading /> : (data.data ?? []).length === 0 ? <Text color={palette.ink2}>{dt('noLocations')}</Text> : (data.data ?? []).map((l, i) => (
        <View key={l.id}>
          {i > 0 ? <Divider /> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.xs, opacity: l.active ? 1 : 0.55 }}>
            <Icon name="map-pin" size={16} color={palette.ink2} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="bodyStrong">{l.name}</Text>
              {l.address ? <Text variant="caption" color={palette.ink2}>{l.address}</Text> : null}
            </View>
            {!l.active ? <Badge label={dt('inactive')} /> : null}
            <IconButton icon="edit-2" label={dt('editLocation')} size="sm" onPress={() => open(l)} />
          </View>
        </View>
      ))}
      <Dialog visible={dlg.open} title={dlg.loc ? dt('editLocation') : dt('newLocation')} onClose={() => setDlg({ open: false, loc: null })}
        actions={<><Button label={t('common.cancel')} variant="ghost" onPress={() => setDlg({ open: false, loc: null })} /><Button label={t('common.save')} loading={busy} onPress={save} /></>}>
        <Field label={`${dt('l_name')} *`} value={name} onChangeText={setName} />
        <Field label={dt('l_address')} value={address} onChangeText={setAddress} />
        {dlg.loc ? <SwitchRow label={dt('l_active')} value={active} onChange={setActive} /> : null}
        {err ? <Notice tone="danger">{err}</Notice> : null}
      </Dialog>
    </Card>
  );
}

function ClassesTab({ base, onSaved }: { base: DojoSettings; onSaved: (d: DojoSettings) => void }) {
  const f = useSettingsForm(base);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<Msg>(null);
  async function save() {
    const body = f.diff();
    for (const k of ['booking_window_days', 'booking_cancel_hours']) if (k in body) body[k] = Number(body[k] ?? 0);
    if (!Object.keys(body).length) { setMsg({ tone: 'success', text: dt('saved') }); return; }
    setBusy(true); setMsg(null);
    try { onSaved(await dojoApi.updateSettings(body as never)); setMsg({ tone: 'success', text: dt('saved') }); } catch (e) { setMsg({ tone: 'danger', text: errorMessage(e) }); } finally { setBusy(false); }
  }
  const numTxt = (k: 'booking_window_days' | 'booking_cancel_hours') => ({
    value: f.v[k] != null ? String(f.v[k]) : '', onChangeText: (x: string) => f.set(k)(x.replace(/\D/g, '') === '' ? (null as never) : (Number(x.replace(/\D/g, '')) as never)),
  });
  return (
    <View style={{ gap: space.lg }}>
      <Card style={{ gap: space.md }}>
        <Text variant="bodyStrong">{dt('booking')}</Text>
        <FormGrid>
          <Field label={dt('f_window')} {...numTxt('booking_window_days')} keyboardType="number-pad" />
          <Field label={dt('f_cancelHours')} {...numTxt('booking_cancel_hours')} keyboardType="number-pad" hint={dt('f_cancelHoursHint')} />
        </FormGrid>
        <SwitchRow label={dt('f_requireMembership')} hint={dt('f_requireMembershipHint')} value={!!f.v.require_membership_to_book}
          onChange={(x) => f.set('require_membership_to_book')((x ? 1 : 0) as never)} />
      </Card>
      <Card style={{ gap: space.md }}>
        <Text variant="bodyStrong">{dt('signup')}</Text>
        <Select label={dt('f_selfReg')} value={f.v.self_registration ?? null} onChange={(x) => x && f.set('self_registration')(x)}
          options={(['closed', 'approval', 'open'] as const).map((k) => ({ value: k, label: dt(`reg_${k}`) }))} />
        {f.v.self_registration !== 'closed' && !base.privacy_policy?.trim()
          ? <Notice tone="warning">{t('legal.sRegNeedsPrivacy')}</Notice> : null}
        {f.v.self_registration !== 'closed' && base.privacy_policy?.trim()
          ? <Text variant="small" color={palette.ink2}>{t('legal.sRegCode', { code: base.slug })}</Text> : null}
      </Card>
      <SaveBar busy={busy} msg={msg} onSave={save} />
      <ClosuresCard />
      {/* Sin grados y exámenes, las disciplinas (para las clases) se administran aquí */}
      {base.feature_ranks === 0 ? <DisciplinesCard /> : null}
      <LocationsCard />
    </View>
  );
}

// ---------------------------------------------------------------------------
function PaymentsTab() {
  const data = useApi(() => dojoApi.paymentSettings(), []);
  const [v, setV] = useState<Partial<PaymentSettings>>({});
  const [fee, setFee] = useState(''); const [grace, setGrace] = useState('');
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<Msg>(null);
  useEffect(() => {
    if (!data.data) return;
    setV(data.data); setFee(data.data.late_fee_amount != null ? String(data.data.late_fee_amount) : ''); setGrace(data.data.late_fee_grace_days != null ? String(data.data.late_fee_grace_days) : '');
  }, [data.data]);
  if (data.loading) return <Loading />;
  async function save() {
    setBusy(true); setMsg(null);
    try {
      await dojoApi.updatePaymentSettings({
        accepts_cash: !!v.accepts_cash, accepts_transfer: !!v.accepts_transfer, transfer_instructions: v.transfer_instructions?.trim() || null,
        late_fee_amount: fee.trim() ? Number(fee.replace(',', '.')) : null, late_fee_grace_days: grace.trim() ? Number(grace) : null,
        auto_charges: v.auto_charges !== 0, payment_reminders: v.payment_reminders !== 0,
      });
      setMsg({ tone: 'success', text: dt('saved') });
    } catch (e) { setMsg({ tone: 'danger', text: errorMessage(e) }); } finally { setBusy(false); }
  }
  return (
    <View style={{ gap: space.lg }}>
      <Card style={{ gap: space.sm }}>
        <Text variant="bodyStrong">{dt('paymentMethods')}</Text>
        <SwitchRow label={dt('f_cash')} value={!!v.accepts_cash} onChange={(x) => setV({ ...v, accepts_cash: x ? 1 : 0 })} />
        <SwitchRow label={dt('f_transfer')} value={!!v.accepts_transfer} onChange={(x) => setV({ ...v, accepts_transfer: x ? 1 : 0 })} />
        {v.accepts_transfer ? (
          <Field label={dt('f_transferInstructions')} value={v.transfer_instructions ?? ''} onChangeText={(x) => setV({ ...v, transfer_instructions: x })} multiline
            hint={dt('f_transferInstructionsHint')} style={{ minHeight: 96, paddingVertical: 12, textAlignVertical: 'top' }} />
        ) : null}
      </Card>
      <Card style={{ gap: space.sm }}>
        <Text variant="bodyStrong">{dt('automation')}</Text>
        <SwitchRow label={dt('f_autoCharges')} hint={dt(v.auto_charges === 0 ? 'f_autoChargesOff' : 'f_autoChargesHint')}
          value={v.auto_charges !== 0} onChange={(x) => setV({ ...v, auto_charges: x ? 1 : 0 })} />
        <SwitchRow label={dt('f_reminders')} hint={dt('f_remindersHint')}
          value={v.payment_reminders !== 0} onChange={(x) => setV({ ...v, payment_reminders: x ? 1 : 0 })} />
      </Card>
      <Card style={{ gap: space.md }}>
        <Text variant="bodyStrong">{dt('lateFees')}</Text>
        <FormGrid>
          <Field label={dt('f_lateFee')} value={fee} onChangeText={(x) => setFee(x.replace(/[^\d.,]/g, ''))} keyboardType="decimal-pad" hint={fee ? money(Number(fee.replace(',', '.'))) : dt('f_lateFeeHint')} />
          <Field label={dt('f_graceDays')} value={grace} onChangeText={(x) => setGrace(x.replace(/\D/g, ''))} keyboardType="number-pad" hint={dt('f_graceDaysHint')} />
        </FormGrid>
      </Card>
      <SaveBar busy={busy} msg={msg} onSave={save} />
      {data.data ? <OnlinePayments settings={data.data} onSaved={(d) => data.setData(d)} /> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
const lt = (k: string, o?: Record<string, unknown>) => t(`legal.${k}`, o);
/** Igual que el backend: '1.0' → '1.1' */
function nextVersion(v: string | null | undefined) {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(String(v || '').trim());
  return m ? `${m[1]}.${Number(m[2] || 0) + 1}` : '1.0';
}

function LegalTab({ base, onSaved }: { base: DojoSettings; onSaved: (d: DojoSettings) => void }) {
  const f = useSettingsForm(base);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<Msg>(null);
  const [minor, setMinor] = useState(false);
  const [pick, setPick] = useState(false);
  const [preview, setPreview] = useState(false);
  const stats = useApi(() => legalApi.stats(), [base.privacy_version, base.privacy_updated_at]);
  const templates = useApi(() => legalApi.templates(), []);

  const text = (f.v.privacy_policy as string | null | undefined) ?? '';
  const textChanged = text.trim() !== (base.privacy_policy ?? '').trim();
  const versionChanged = ((f.v.privacy_version as string | null | undefined) ?? '').trim() !== (base.privacy_version ?? '');
  const marks = (text.match(/\[\[COMPLETAR:[^\]]*\]\]/g) || []).length;
  const willPublish = textChanged && !!text.trim() && !minor && !versionChanged;
  const tplName = templates.data?.find((x) => x.key === (f.v.privacy_template ?? base.privacy_template))?.title;

  async function save() {
    const body = f.diff() as Record<string, unknown>;
    if (!Object.keys(body).length) { setMsg({ tone: 'success', text: dt('saved') }); return; }
    if (minor && 'privacy_policy' in body) body.privacy_minor_change = true;
    setBusy(true); setMsg(null);
    try {
      onSaved(await dojoApi.updateSettings(body as never));
      setMinor(false);
      setMsg({ tone: 'success', text: dt('saved') });
    } catch (e) { setMsg({ tone: 'danger', text: errorMessage(e) }); } finally { setBusy(false); }
  }
  const area = { multiline: true, style: { minHeight: 320, paddingVertical: 12, textAlignVertical: 'top' as const } };
  return (
    <View style={{ gap: space.lg }}>
      <Card style={{ gap: space.md }}>
        <View style={{ gap: 4 }}>
          <Text variant="bodyStrong">{lt('sPrivacyTitle')}</Text>
          <Text variant="small" color={palette.ink2}>{lt('sPrivacyBody')}</Text>
        </View>
        <Notice tone="warning">{lt('sDisclaimer')}</Notice>
        <View style={{ gap: 2 }}>
          <Text variant="smallStrong">
            {base.privacy_updated_at && base.privacy_policy?.trim()
              ? lt('sCurrent', { v: base.privacy_version || '1.0', date: dateTimeShort(base.privacy_updated_at) })
              : lt('sCurrentNever')}
          </Text>
          {stats.data && base.privacy_policy?.trim() ? (
            <Text variant="small" color={palette.ink2}>{lt('sStats', { accepted: stats.data.accepted, members: stats.data.members })}</Text>
          ) : null}
          {tplName ? <Text variant="caption" color={palette.ink3}>{lt('sFromTemplate', { name: tplName })}</Text> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: space.xs, flexWrap: 'wrap' }}>
          <Button label={lt('sUseTemplate')} icon="file-text" variant="secondary" onPress={() => setPick(true)} />
          {text.trim() ? <Button label={lt('sPreview')} icon="eye" variant="ghost" onPress={() => setPreview(true)} /> : null}
        </View>
        <Field label={dt('privacy')} {...f.txt('privacy_policy')} {...area} />
        {marks ? <Notice tone="warning">{lt('sPendingMarks', { n: marks })}</Notice> : null}
        <View style={{ maxWidth: 260 }}><Field label={dt('f_privacyVersion')} {...f.txt('privacy_version')} hint={dt('f_privacyVersionHint')} maxLength={10} /></View>
        {textChanged && base.privacy_policy?.trim() ? (
          <SwitchRow label={lt('sMinorChange')} hint={lt('sMinorChangeHint')} value={minor} onChange={setMinor} />
        ) : null}
        {willPublish ? (
          <Notice tone="info">{lt('sNextVersion', { v: base.privacy_policy?.trim() ? nextVersion(base.privacy_version) : (base.privacy_version || '1.0') })}</Notice>
        ) : null}
      </Card>
      <Card style={{ gap: space.md }}>
        <Text variant="bodyStrong">{dt('terms')}</Text>
        <Field label={dt('terms')} {...f.txt('terms_conditions')} {...area} />
      </Card>
      <SaveBar busy={busy} msg={msg} onSave={save} />
      <TemplateDialog visible={pick} onClose={() => setPick(false)} hasText={!!text.trim()} templates={templates.data ?? []}
        onPick={(r) => { f.set('privacy_policy')(r.body); f.set('privacy_template')(r.key); setPick(false); }} />
      <Dialog visible={preview} title={lt('sPreview')} onClose={() => setPreview(false)} wide
        actions={<Button label={t('common.close')} variant="secondary" onPress={() => setPreview(false)} />}>
        <LegalText text={text} />
      </Dialog>
    </View>
  );
}

function TemplateDialog({ visible, onClose, onPick, hasText, templates }: {
  visible: boolean; onClose: () => void; onPick: (r: RenderedTemplate) => void; hasText: boolean; templates: LegalTemplate[];
}) {
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (visible) setKey((k) => k ?? templates.find((x) => x.suggested)?.key ?? templates[0]?.key ?? null); }, [visible, templates]);
  async function apply() {
    if (!key) return;
    setBusy(true); setError(null);
    try { onPick(await legalApi.render(key)); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <Dialog visible={visible} title={lt('sTemplateTitle')} onClose={onClose}
      actions={<>
        <Button label={t('common.cancel')} variant="ghost" onPress={onClose} />
        <Button label={lt('sApply')} variant="dark" loading={busy} disabled={!key} onPress={apply} />
      </>}>
      <Text variant="small" color={palette.ink2}>{lt('sTemplateBody')}</Text>
      {hasText ? <Notice tone="warning">{lt('sReplaceWarn')}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <View style={{ gap: space.xs }}>
        {templates.map((x) => {
          const on = x.key === key;
          return (
            <Pressable key={x.key} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setKey(x.key)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.sm, borderRadius: radius.md,
                borderWidth: 1, borderColor: on ? palette.ink : palette.line, backgroundColor: on ? palette.sunken : 'transparent' }}>
              <Icon name={on ? 'check-circle' : 'circle'} size={18} color={on ? palette.ink : palette.ink3} />
              <Text variant="bodyStrong" style={{ flex: 1 }}>{x.title}</Text>
              {x.suggested ? <Badge label={lt('sSuggested')} tone="success" /> : null}
            </Pressable>
          );
        })}
      </View>
      <Text variant="caption" color={palette.ink3}>{lt('sDisclaimer')}</Text>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
function ActivityTab() {
  const data = useApi(() => dojoApi.auditLog(80), []);
  if (data.loading) return <Loading />;
  const rows = data.data ?? [];
  return (
    <Card style={{ gap: space.xs }}>
      <SectionHeader title={dt('activity')} />
      <Text variant="small" color={palette.ink2}>{dt('activityHint')}</Text>
      {rows.length === 0 ? <EmptyState icon="activity" title={dt('noActivity')} /> : rows.map((r, i) => (
        <View key={r.id}>
          {i > 0 ? <Divider /> : null}
          <View style={{ paddingVertical: space.xs, gap: 2 }}>
            <Text variant="body">
              {r.platform ? <Text variant="smallStrong" color={palette.ink2}>{`${dt('platformEntry')} · `}</Text> : null}
              <Text variant="bodyStrong">{r.user_name ?? (r.platform ? 'BudoDesk' : '—')}</Text>
              {r.action.startsWith('impersonate_')
                ? ` · ${dt(r.action === 'impersonate_start' ? 'impStart' : 'impEnd', { name: (r.after_data as { name?: string } | null)?.name ?? `#${r.entity_id}` })}`
                : ` · ${r.action} · ${r.entity}${r.entity_id ? ` #${r.entity_id}` : ''}`}
            </Text>
            <Text variant="caption" color={palette.ink2}>{dateTimeShort(r.created_at)}</Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

// ---------------------------------------------------------------------------
export function Settings() {
  useLanguage();
  const { reload } = useSession();
  const data = useApi(() => dojoApi.settings(), []);
  const [tab, setTab] = useState<TabKey>('general');
  if (data.loading) return <Loading />;
  if (data.error || !data.data) return <Screen><Notice tone="danger">{data.error ?? ''}</Notice></Screen>;
  // Al guardar, se refresca la sesión para que cambien nombre, logo y colores en toda la app
  const onSaved = (d: DojoSettings) => { data.setData(d); reload().catch(() => {}); };

  return (
    <Screen maxWidth={900}>
      <HelpTitle title={dt('settings')} slug="ajustes" />
      <Tabs value={tab} onChange={setTab} tabs={(['general', 'look', 'classes', 'payments', 'legal', 'security', 'activity'] as const).map((k) => ({ key: k, label: dt(`tab_${k}`) }))} />
      <View key={tab}>
        {tab === 'general' ? <GeneralTab base={data.data} onSaved={onSaved} /> : null}
        {tab === 'look' ? <LookTab base={data.data} onSaved={onSaved} /> : null}
        {tab === 'classes' ? <ClassesTab base={data.data} onSaved={onSaved} /> : null}
        {tab === 'payments' ? <PaymentsTab /> : null}
        {tab === 'legal' ? <LegalTab base={data.data} onSaved={onSaved} /> : null}
        {tab === 'security' ? <DojoSecurityTab /> : null}
        {tab === 'activity' ? <ActivityTab /> : null}
      </View>
    </Screen>
  );
}
