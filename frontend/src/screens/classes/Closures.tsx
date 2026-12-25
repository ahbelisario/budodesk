/**
 * Ajustes → Clases → Días sin clases (feriados, vacaciones, cierres).
 * Las clases de esos días quedan canceladas con el motivo; al quitar el día, regresan.
 */
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { classesApi, todayYmd, type Closure, type HolidaySuggestion } from '../../api/classes';
import { dojoApi } from '../../api/dojo';
import { useApi } from '../../utils/useApi';
import { errorMessage } from '../../utils/errors';
import { Badge, Button, Card, Divider, EmptyState, Field, IconButton, Loading, Notice, Text } from '../../ui/primitives';
import { Dialog } from '../../ui/Dialog';
import { DateField, FormGrid, Select } from '../../ui/forms';
import { Checkbox } from '../../ui/LegalText';
import { palette, space } from '../../theme/tokens';
import { t } from '../../i18n';
import { dayLong, dayYear } from '../../utils/format';
import { ct } from './bits';

type Msg = { tone: 'success' | 'danger' | 'info'; text: string } | null;

/** "25 dic 2026" o "24 dic 2026 – 2 ene 2027" */
export function closureDates(c: Pick<Closure, 'starts_on' | 'ends_on'>) {
  return c.starts_on === c.ends_on ? dayYear(c.starts_on) : `${dayYear(c.starts_on)} – ${dayYear(c.ends_on)}`;
}

function AddDialog({ visible, onClose, onSaved }: { visible: boolean; onClose: () => void; onSaved: (m: string) => void }) {
  const locations = useApi(() => dojoApi.locations(), []);
  const [name, setName] = useState('');
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [loc, setLoc] = useState<number | null>(null);
  const [preview, setPreview] = useState<{ sessions: number; bookings: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { if (visible) { setName(''); setFrom(null); setTo(null); setLoc(null); setPreview(null); setErr(null); } }, [visible]);
  const badRange = !!(from && to && to < from);
  const body = { name: name.trim() || '—', starts_on: from ?? '', ends_on: to || undefined, location_id: loc };

  // Vista previa: cuántas clases y reservas se cancelarían
  useEffect(() => {
    if (!visible || !from || badRange) { setPreview(null); return undefined; }
    let alive = true;
    const id = setTimeout(() => {
      classesApi.closurePreview(body).then((p) => alive && setPreview(p)).catch(() => alive && setPreview(null));
    }, 250);
    return () => { alive = false; clearTimeout(id); };
  }, [visible, from, to, loc]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    if (!name.trim() || !from || badRange) return;
    setBusy(true); setErr(null);
    try {
      const r = await classesApi.createClosure({ ...body, name: name.trim() });
      onSaved(ct('closureSaved', { sessions: r.sessions_cancelled ?? 0, users: r.notified_users }));
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }
  const locs = locations.data ?? [];
  return (
    <Dialog visible={visible} onClose={onClose} title={ct('closureAdd')}
      actions={<>
        <Button label={t('common.cancel')} variant="ghost" onPress={onClose} />
        <Button label={t('common.save')} icon="check" loading={busy} disabled={!name.trim() || !from || badRange} onPress={save} />
      </>}>
      <View style={{ gap: space.md }}>
        <Field label={ct('closureName')} value={name} onChangeText={setName} placeholder={ct('closureNamePh')} maxLength={120} />
        <FormGrid>
          <DateField label={ct('closureFrom')} value={from} onChange={setFrom} />
          <DateField label={ct('closureTo')} value={to} onChange={setTo} hint={ct('closureToHint')}
            error={badRange ? ct('closureBadRange') : null} />
        </FormGrid>
        {locs.length > 1 ? (
          <Select label={ct('closureLocation')} value={loc == null ? 'all' : String(loc)}
            onChange={(v) => setLoc(!v || v === 'all' ? null : Number(v))}
            options={[{ value: 'all', label: ct('closureAllLocations') }, ...locs.map((l) => ({ value: String(l.id), label: l.name }))]} />
        ) : null}
        {preview ? (
          <Notice tone={preview.sessions ? 'warning' : 'info'}>
            {preview.sessions ? ct('closurePreview', preview) : ct('closurePreviewNone')}
          </Notice>
        ) : null}
        {err ? <Notice tone="danger">{err}</Notice> : null}
      </View>
    </Dialog>
  );
}

function SuggestDialog({ visible, onClose, onSaved }: { visible: boolean; onClose: () => void; onSaved: (m: string) => void }) {
  // En diciembre ya pasaron casi todos: abre el año siguiente
  const [year, setYear] = useState(() => Number(todayYmd().slice(0, 4)) + (todayYmd().slice(5, 7) === '12' ? 1 : 0));
  const data = useApi(() => (visible ? classesApi.holidaySuggestions(year) : Promise.resolve(null)), [visible, year]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setPicked(new Set()); setErr(null); }, [visible, year]);

  const list = data.data?.data ?? [];
  const pickable = (x: HolidaySuggestion) => !x.added && !x.past;
  async function save() {
    const items = list.filter((x) => picked.has(x.date)).map((x) => ({ name: x.name, date: x.date }));
    if (!items.length) return;
    setBusy(true); setErr(null);
    try {
      const r = await classesApi.createClosures(items);
      const sessions = r.closures.reduce((n, c) => n + (c.sessions_cancelled ?? 0), 0);
      onSaved(ct('closureSaved', { sessions, users: r.notified_users }));
    } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }
  const group = (kind: 'official' | 'common') => list.filter((x) => x.kind === kind);
  const thisYear = Number(todayYmd().slice(0, 4));

  return (
    <Dialog visible={visible} onClose={onClose} title={ct('suggestTitle', { year })} wide
      actions={<>
        <Button label={t('common.cancel')} variant="ghost" onPress={onClose} />
        <Button label={ct('suggestAddN', { count: picked.size })} icon="plus" loading={busy} disabled={!picked.size} onPress={save} />
      </>}>
      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          {[thisYear, thisYear + 1].map((y) => (
            <Button key={y} label={String(y)} size="sm" variant={y === year ? 'primary' : 'secondary'} onPress={() => setYear(y)} />
          ))}
        </View>
        {data.loading ? <Loading /> : !list.length ? <Notice tone="info">{ct('suggestNone')}</Notice> : (
          <>
            <Text variant="small" color={palette.ink2}>{ct('suggestIntro')}</Text>
            {(['official', 'common'] as const).map((kind) => (
              <View key={kind} style={{ gap: space.xs }}>
                <Text variant="smallStrong">{ct(kind === 'official' ? 'suggestOfficial' : 'suggestCommon')}</Text>
                {group(kind).map((x) => (
                  <View key={x.date} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, opacity: pickable(x) ? 1 : 0.55 }}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      {pickable(x) ? (
                        <Checkbox label={`${x.name} · ${dayLong(x.date)}`} value={picked.has(x.date)}
                          onChange={(on) => setPicked((p) => { const n = new Set(p); if (on) n.add(x.date); else n.delete(x.date); return n; })} />
                      ) : <Text variant="small">{x.name} · {dayLong(x.date)}</Text>}
                    </View>
                    {x.added ? <Badge label={ct('suggestAdded')} tone="success" /> : null}
                  </View>
                ))}
              </View>
            ))}
            <Text variant="caption" color={palette.ink2}>{ct('suggestNote')}</Text>
          </>
        )}
        {err ? <Notice tone="danger">{err}</Notice> : null}
      </View>
    </Dialog>
  );
}

export function ClosuresCard() {
  const data = useApi(() => classesApi.closures(), []);
  const [adding, setAdding] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [removing, setRemoving] = useState<Closure | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);

  const saved = (m: string) => { setAdding(false); setSuggesting(false); setMsg({ tone: 'success', text: m }); data.reload(); };
  async function remove() {
    if (!removing) return;
    setBusy(true);
    try {
      const r = await classesApi.deleteClosure(removing.id);
      setMsg({ tone: 'success', text: ct('closureRemoved', { count: r.restored }) });
      data.reload();
    } catch (e) { setMsg({ tone: 'danger', text: errorMessage(e) }); } finally { setBusy(false); setRemoving(null); }
  }
  const today = todayYmd();
  const list = (data.data ?? []).filter((c) => c.ends_on >= today);

  return (
    <Card style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
        <Text variant="bodyStrong">{ct('closuresTitle')}</Text>
        <View style={{ flexDirection: 'row', gap: space.xs, flexWrap: 'wrap' }}>
          <Button label={ct('closureSuggest')} icon="calendar" size="sm" variant="secondary" onPress={() => setSuggesting(true)} />
          <Button label={ct('closureAdd')} icon="plus" size="sm" onPress={() => setAdding(true)} />
        </View>
      </View>
      <Text variant="small" color={palette.ink2}>{ct('closuresIntro')}</Text>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {data.loading && !data.data ? <Loading /> : data.error ? <Notice tone="danger">{data.error}</Notice>
        : !list.length ? <EmptyState icon="calendar" title={ct('closuresEmpty')} /> : (
          <View>
            {list.map((c, i) => (
              <View key={c.id}>
                {i ? <Divider /> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm }}>
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Text variant="bodyStrong" numberOfLines={1}>{c.name}</Text>
                    <Text variant="small" color={palette.ink2}>
                      {[closureDates(c), c.location_name ?? ct('closureAllLocations'), ct('closureCancelledCount', { count: c.sessions_cancelled ?? 0 })].join(' · ')}
                    </Text>
                  </View>
                  <IconButton icon="trash-2" label={ct('closureRemove')} onPress={() => setRemoving(c)} />
                </View>
              </View>
            ))}
          </View>
        )}
      <AddDialog visible={adding} onClose={() => setAdding(false)} onSaved={saved} />
      <SuggestDialog visible={suggesting} onClose={() => setSuggesting(false)} onSaved={saved} />
      <Dialog visible={!!removing} onClose={() => setRemoving(null)} title={ct('closureRemoveTitle')}
        actions={<>
          <Button label={t('common.cancel')} variant="ghost" onPress={() => setRemoving(null)} />
          <Button label={ct('closureRemove')} variant="danger" loading={busy} onPress={remove} />
        </>}>
        <View style={{ gap: space.sm }}>
          {removing ? <Text variant="bodyStrong">{removing.name} · {closureDates(removing)}</Text> : null}
          <Text>{ct('closureRemoveBody')}</Text>
        </View>
      </Dialog>
    </Card>
  );
}
