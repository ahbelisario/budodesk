/**
 * Política de sesiones: tarjeta de Plataforma → Seguridad y pestaña Seguridad del dojo.
 * Todo viaja en minutos; aquí se muestra en minutos, horas o días.
 */
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { api } from '../../api/client';
import { useApi } from '../../utils/useApi';
import { errorMessage } from '../../utils/errors';
import { Button, Card, Divider, Field, Loading, Notice, SectionHeader, Text } from '../../ui/primitives';
import { Select } from '../../ui/forms';
import { Dialog } from '../../ui/Dialog';
import { useIsWide } from '../../navigation/AppShell';
import { palette, space } from '../../theme/tokens';
import { t } from '../../i18n';

const st = (k: string, o?: Record<string, unknown>) => t(`security.${k}`, o);

type Pair = { max_min: number; idle_min: number };
type OptPair = { max_min: number | null; idle_min: number | null };
type Range = [number, number];
type PlatformPolicy = { student: Pair; staff: Pair; superadmin: Pair; web_min: number };
type PlatformView = { policy: PlatformPolicy; bounds: { student: { max_min: Range; idle_min: Range }; staff: { max_min: Range; idle_min: Range }; superadmin: { max_min: Range; idle_min: Range }; web_min: Range }; active_sessions: number };
type DojoPolicy = { student: OptPair; staff: OptPair; web_min: number | null };
type DojoView = {
  platform: { student: Pair; staff: Pair; web_min: number };
  dojo: DojoPolicy;
  effective: { student: Pair; staff: Pair; web_min: number };
  bounds: { student: { max_min: Range; idle_min: Range }; staff: { max_min: Range; idle_min: Range }; web_min: Range };
  active_sessions: number;
};

type Unit = 'min' | 'h' | 'd';
const UNIT: Record<Unit, number> = { min: 1, h: 60, d: 1440 };

/** "30 días", "12 horas", "90 minutos" */
export function fmtMinutes(m: number) {
  const unit = unitOf(m);
  const count = m / UNIT[unit];
  return st(`n_${unit}_${count === 1 ? 'one' : 'other'}`, { count });
}

/** Valor en edición: número como texto + unidad */
type Draft = { num: string; unit: Unit };
const unitOf = (m: number): Unit => (m % 1440 === 0 ? 'd' : m % 60 === 0 ? 'h' : 'min');
const toDraft = (m: number | null, fallbackUnit: Unit = 'd'): Draft => {
  if (m == null) return { num: '', unit: fallbackUnit };
  const unit = unitOf(m);
  return { num: String(m / UNIT[unit]), unit };
};
/** null = vacío; NaN = inválido */
const fromDraft = (d: Draft): number | null => {
  if (!d.num.trim()) return null;
  const n = Number(d.num.replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return NaN;
  return Math.round(n * UNIT[d.unit]);
};

function rangeError(v: number | null, r: Range, required: boolean) {
  if (v == null) return required ? st('outOfRange', { min: fmtMinutes(r[0]), max: fmtMinutes(r[1]) }) : null;
  if (Number.isNaN(v) || v < r[0] || v > r[1]) return st('outOfRange', { min: fmtMinutes(r[0]), max: fmtMinutes(r[1]) });
  return null;
}

function Duration({ label, hint, value, onChange, error, placeholder }: {
  label: string; hint?: string; value: Draft; onChange: (d: Draft) => void; error?: string | null; placeholder?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Field label={label} value={value.num} onChangeText={(num) => onChange({ ...value, num })} keyboardType="number-pad"
          placeholder={placeholder} hint={error ? undefined : hint} error={error} />
      </View>
      <View style={{ width: 130 }}>
        <Select<Unit> label={st('unit')} value={value.unit} onChange={(u) => u && onChange({ ...value, unit: u })}
          options={(['min', 'h', 'd'] as Unit[]).map((u) => ({ value: u, label: st(`u_${u}`) }))} />
      </View>
    </View>
  );
}

function Group({ title, hint, children, foot }: { title: string; hint?: string; children: React.ReactNode; foot?: string }) {
  const wide = useIsWide();
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        {hint ? <Text variant="small" color={palette.ink2}>{hint}</Text> : null}
      </View>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: space.md }}>
        {React.Children.toArray(children).map((c, i) => <View key={i} style={{ flex: 1, minWidth: 0 }}>{c}</View>)}
      </View>
      {foot ? <Text variant="small" color={palette.ink2}>{foot}</Text> : null}
    </View>
  );
}

function RevokeCard({ body, confirm, url, active, onDone }: { body: string; confirm: string; url: string; active: number; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  async function run() {
    setBusy(true); setMsg(null);
    try {
      const r = await api.post<{ closed: number }>(url);
      setMsg({ tone: 'success', text: st(r.closed === 1 ? 'revoked_one' : 'revoked_other', { count: r.closed }) });
      onDone();
    } catch (e) { setMsg({ tone: 'danger', text: errorMessage(e) }); } finally { setBusy(false); setOpen(false); }
  }
  return (
    <Card style={{ gap: space.sm }}>
      <SectionHeader title={st('revokeTitle')} />
      <Text variant="small" color={palette.ink2}>{body}</Text>
      <Text variant="small" color={palette.ink2}>{st('activeSessions', { count: active })}</Text>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <Button label={st('revokeBtn')} variant="secondary" icon="log-out" onPress={() => setOpen(true)} style={{ alignSelf: 'flex-start' }} />
      <Dialog visible={open} onClose={() => setOpen(false)} title={st('revokeConfirmTitle')}
        actions={<>
          <Button label={t('common.cancel')} variant="ghost" onPress={() => setOpen(false)} />
          <Button label={st('revokeBtn')} variant="danger" loading={busy} onPress={run} />
        </>}>
        <Text>{confirm}</Text>
      </Dialog>
    </Card>
  );
}

// ===========================================================================
// Plataforma → Seguridad
// ===========================================================================
type PDraft = { student: { max: Draft; idle: Draft }; staff: { max: Draft; idle: Draft }; superadmin: { max: Draft; idle: Draft }; web: Draft };
const pdraft = (p: PlatformPolicy): PDraft => ({
  student: { max: toDraft(p.student.max_min), idle: toDraft(p.student.idle_min) },
  staff: { max: toDraft(p.staff.max_min), idle: toDraft(p.staff.idle_min) },
  superadmin: { max: toDraft(p.superadmin.max_min, 'h'), idle: toDraft(p.superadmin.idle_min, 'h') },
  web: toDraft(p.web_min, 'h'),
});

export function PlatformSessionsCard() {
  const data = useApi(() => api.get<PlatformView>('/platform/security/session-policy'), []);
  const [d, setD] = useState<PDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  useEffect(() => { if (data.data) setD(pdraft(data.data.policy)); }, [data.data]);
  if (!d || !data.data) return data.error ? <Notice tone="danger">{errorMessage(data.error)}</Notice> : <Loading />;
  const b = data.data.bounds;

  const kinds = ['student', 'staff', 'superadmin'] as const;
  const vals = Object.fromEntries(kinds.map((k) => [k, { max: fromDraft(d[k].max), idle: fromDraft(d[k].idle) }])) as Record<typeof kinds[number], { max: number | null; idle: number | null }>;
  const web = fromDraft(d.web);
  const errs: Record<string, string | null> = {};
  for (const k of kinds) {
    errs[`${k}.max`] = rangeError(vals[k].max, b[k].max_min, true);
    errs[`${k}.idle`] = rangeError(vals[k].idle, b[k].idle_min, true)
      ?? (vals[k].max != null && vals[k].idle != null && vals[k].idle! > vals[k].max! ? st('idleOverMax') : null);
  }
  errs.web = rangeError(web, b.web_min, true);
  const invalid = Object.values(errs).some(Boolean);

  async function save() {
    if (invalid) return;
    setBusy(true); setMsg(null);
    try {
      const body = {
        ...Object.fromEntries(kinds.map((k) => [k, { max_min: vals[k].max, idle_min: vals[k].idle }])),
        web_min: web,
      };
      const p = await api.put<PlatformPolicy>('/platform/security/session-policy', body);
      setD(pdraft(p)); setMsg({ tone: 'success', text: st('saved') });
    } catch (e) { setMsg({ tone: 'danger', text: errorMessage(e) }); } finally { setBusy(false); }
  }
  const set = (k: typeof kinds[number], f: 'max' | 'idle') => (v: Draft) => setD({ ...d, [k]: { ...d[k], [f]: v } });

  return (
    <>
      <Card style={{ gap: space.md }}>
        <SectionHeader title={st('sessionsTitle')} />
        <Text variant="small" color={palette.ink2}>{st('platformIntro')}</Text>
        {kinds.map((k) => (
          <React.Fragment key={k}>
            <Divider />
            <Group title={st(`k_${k}`)} hint={st(`k_${k}Hint`)}>
              <Duration label={st('max')} hint={st('maxHint')} value={d[k].max} onChange={set(k, 'max')} error={errs[`${k}.max`]} />
              <Duration label={st('idle')} hint={st('idleHint')} value={d[k].idle} onChange={set(k, 'idle')} error={errs[`${k}.idle`]} />
            </Group>
          </React.Fragment>
        ))}
        <Divider />
        <Group title={st('k_web')} hint={st('k_webHint')}>
          <Duration label={st('webMax')} value={d.web} onChange={(v) => setD({ ...d, web: v })} error={errs.web} />
          <View />
        </Group>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <Button label={t('common.save')} icon="check" loading={busy} disabled={invalid} onPress={save} style={{ alignSelf: 'flex-start' }} />
      </Card>
      <RevokeCard body={st('revokePlatformBody')} confirm={st('revokeConfirmPlatform')} url="/platform/security/revoke-sessions"
        active={data.data.active_sessions} onDone={() => data.reload()} />
    </>
  );
}

// ===========================================================================
// Ajustes del dojo → Seguridad
// ===========================================================================
type DDraft = { student: { max: Draft; idle: Draft }; staff: { max: Draft; idle: Draft }; web: Draft };
/** Vacío = usa el de la plataforma; la unidad por omisión es la del valor de la plataforma */
const ddraft = (v: DojoView): DDraft => ({
  student: { max: toDraft(v.dojo.student.max_min, unitOf(v.platform.student.max_min)), idle: toDraft(v.dojo.student.idle_min, unitOf(v.platform.student.idle_min)) },
  staff: { max: toDraft(v.dojo.staff.max_min, unitOf(v.platform.staff.max_min)), idle: toDraft(v.dojo.staff.idle_min, unitOf(v.platform.staff.idle_min)) },
  web: toDraft(v.dojo.web_min, unitOf(v.platform.web_min)),
});

export function DojoSecurityTab() {
  const data = useApi(() => api.get<DojoView>('/dojo/security'), []);
  const [v, setV] = useState<DojoView | null>(null);
  const [d, setD] = useState<DDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  useEffect(() => { if (data.data) { setV(data.data); setD(ddraft(data.data)); } }, [data.data]);
  if (!d || !v) return data.error ? <Notice tone="danger">{errorMessage(data.error)}</Notice> : <Loading />;

  const kinds = ['student', 'staff'] as const;
  const vals = Object.fromEntries(kinds.map((k) => [k, { max: fromDraft(d[k].max), idle: fromDraft(d[k].idle) }])) as Record<typeof kinds[number], { max: number | null; idle: number | null }>;
  const web = fromDraft(d.web);
  const errs: Record<string, string | null> = {};
  const check = (val: number | null, r: Range, plat: number) =>
    rangeError(val, r, false) ?? (val != null && val > plat ? st('tooLong', { value: fmtMinutes(plat) }) : null);
  for (const k of kinds) {
    errs[`${k}.max`] = check(vals[k].max, v.bounds[k].max_min, v.platform[k].max_min);
    const maxEff = Math.min(vals[k].max ?? Infinity, v.platform[k].max_min);
    errs[`${k}.idle`] = check(vals[k].idle, v.bounds[k].idle_min, v.platform[k].idle_min)
      ?? (vals[k].idle != null && vals[k].idle! > maxEff ? st('idleOverMax') : null);
  }
  errs.web = check(web, v.bounds.web_min, v.platform.web_min);
  const invalid = Object.values(errs).some(Boolean);

  async function save() {
    if (invalid) return;
    setBusy(true); setMsg(null);
    try {
      const r = await api.put<DojoView>('/dojo/security', {
        student: { max_min: vals.student.max, idle_min: vals.student.idle },
        staff: { max_min: vals.staff.max, idle_min: vals.staff.idle },
        web_min: web,
      });
      setV(r); setD(ddraft(r)); setMsg({ tone: 'success', text: st('saved') });
    } catch (e) { setMsg({ tone: 'danger', text: errorMessage(e) }); } finally { setBusy(false); }
  }
  const set = (k: typeof kinds[number], f: 'max' | 'idle') => (x: Draft) => setD({ ...d, [k]: { ...d[k], [f]: x } });
  const ph = (m: number) => String(toDraft(m).num);

  return (
    <View style={{ gap: space.md }}>
      <Card style={{ gap: space.md }}>
        <SectionHeader title={st('sessionsTitle')} />
        <Text variant="small" color={palette.ink2}>{st('dojoIntro')}</Text>
        {kinds.map((k) => (
          <React.Fragment key={k}>
            <Divider />
            <Group title={st(`k_${k}`)} hint={st(`k_${k}Hint`)}
              foot={st('applies', { value: `${fmtMinutes(v.effective[k].max_min)} · ${fmtMinutes(v.effective[k].idle_min)}` })}>
              <Duration label={st('max')} hint={st('platformValue', { value: fmtMinutes(v.platform[k].max_min) })}
                value={d[k].max} onChange={set(k, 'max')} error={errs[`${k}.max`]} placeholder={ph(v.platform[k].max_min)} />
              <Duration label={st('idle')} hint={st('platformValue', { value: fmtMinutes(v.platform[k].idle_min) })}
                value={d[k].idle} onChange={set(k, 'idle')} error={errs[`${k}.idle`]} placeholder={ph(v.platform[k].idle_min)} />
            </Group>
          </React.Fragment>
        ))}
        <Divider />
        <Group title={st('k_web')} hint={st('k_webHint')} foot={st('applies', { value: fmtMinutes(v.effective.web_min) })}>
          <Duration label={st('webMax')} hint={st('platformValue', { value: fmtMinutes(v.platform.web_min) })}
            value={d.web} onChange={(x) => setD({ ...d, web: x })} error={errs.web} placeholder={ph(v.platform.web_min)} />
          <View />
        </Group>
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        <Button label={t('common.save')} icon="check" loading={busy} disabled={invalid} onPress={save} style={{ alignSelf: 'flex-start' }} />
      </Card>
      <RevokeCard body={st('revokeDojoBody')} confirm={st('revokeConfirmDojo')} url="/dojo/security/revoke-sessions"
        active={v.active_sessions} onDone={() => data.reload()} />
    </View>
  );
}
