import React, { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { API_URL } from '../../config';
import { pagesFor, searchPages } from '../../help/pages';
import { t, useLanguage } from '../../i18n';
import { supportApi, uploadSupportImage, type Ticket, type TicketCategory, type TicketDetail, type TicketStatus } from '../../api/support';
import { useRanksEnabled, useSession } from '../../session/SessionProvider';
import { palette, radius, space } from '../../theme/tokens';
import { FilterChips, Select } from '../../ui/forms';
import { Badge, Button, Card, Divider, EmptyState, Field, Icon, Loading, Notice, Text, type Tone } from '../../ui/primitives';
import { Screen } from '../../ui/Screen';
import { errorMessage } from '../../utils/errors';
import { dateTimeShort } from '../../utils/format';
import { useApi } from '../../utils/useApi';

export const st = (k: string, o?: Record<string, unknown>) => t(`support.${k}`, o);
const CATS: TicketCategory[] = ['problem', 'question', 'idea', 'billing'];
const fullUrl = (u: string) => (u.startsWith('http') ? u : `${API_URL}${u}`);

export const STATUS_TONE: Record<TicketStatus, Tone> = { open: 'info', in_progress: 'warning', waiting: 'danger', resolved: 'success' };

/** Etiqueta del estado. Del lado de BudoDesk, "waiting" es "Esperando al dojo" */
export function StatusBadge({ s, platform }: { s: TicketStatus; platform?: boolean }) {
  return <Badge tone={STATUS_TONE[s]} label={platform && s === 'waiting' ? st('stp_waiting') : st(`st_${s}`)} />;
}

export function TicketRow({ tk, first, onPress, platform, showOpener }: {
  tk: Ticket; first?: boolean; onPress: () => void; platform?: boolean; showOpener?: boolean;
}) {
  return (
    <View>
      {first ? null : <Divider />}
      <Pressable accessibilityRole="link" onPress={onPress}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 12, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
          <Text variant="bodyStrong" numberOfLines={1}>#{tk.id} · {tk.subject}</Text>
          <Text variant="caption" color={palette.ink2} numberOfLines={1}>
            {[platform ? tk.dojo_name : null, showOpener || platform ? tk.user_name : null, st(`cat_${tk.category}`),
              st('updated', { when: dateTimeShort(tk.updated_at) })].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <StatusBadge s={tk.status} platform={platform} />
          {!platform && tk.status === 'waiting' ? <Text variant="caption" color={palette.danger}>{st('answered')}</Text> : null}
        </View>
        <Icon name="chevron-right" size={18} color={palette.ink3} />
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------------------
/** /support — casos del dojo */
export function SupportHome() {
  useLanguage();
  const { hasRole } = useSession();
  const [filter, setFilter] = useState<'active' | 'resolved' | 'all'>('active');
  const data = useApi(() => supportApi.list(filter), [filter]);
  return (
    <Screen maxWidth={900} onRefresh={data.reload}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 220, gap: 4 }}>
          <Text variant="title" accessibilityRole="header">{st('title')}</Text>
          <Text color={palette.ink2}>{st('intro')}</Text>
        </View>
        <Button label={st('newTicket')} icon="plus" onPress={() => router.push('/support/new' as never)} />
      </View>
      <FilterChips label={st('title')} value={filter} onChange={setFilter}
        options={(['active', 'resolved', 'all'] as const).map((k) => ({ key: k, label: st(`f_${k}`) }))} />
      {data.error ? <Notice tone="danger">{data.error}</Notice> : null}
      {data.loading && !data.data ? <Loading /> : !data.data?.length ? (
        <EmptyState icon="life-buoy" title={st('empty')} body={st('emptyBody')} />
      ) : (
        <Card padding={16}>
          {data.data.map((tk, i) => (
            <TicketRow key={tk.id} tk={tk} first={i === 0} showOpener={hasRole('admin')} onPress={() => router.push(`/support/${tk.id}` as never)} />
          ))}
        </Card>
      )}
    </Screen>
  );
}

// ---------------------------------------------------------------------------
async function pickImage(): Promise<{ uri: string; mime?: string } | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
  if (res.canceled || !res.assets?.[0]) return null;
  return { uri: res.assets[0].uri, mime: res.assets[0].mimeType ?? undefined };
}

function Attachment({ url, size = 120 }: { url: string; size?: number }) {
  const u = fullUrl(url);
  return (
    <Pressable accessibilityRole="link" onPress={() => (Platform.OS === 'web' ? window.open(u, '_blank') : Linking.openURL(u))}>
      <Image source={{ uri: u }} style={{ width: size, height: size * 0.75, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.line }} contentFit="cover" />
    </Pressable>
  );
}

/** Botón para adjuntar una captura; sube al elegirla */
function AttachButton({ url, onChange }: { url: string | null; onChange: (u: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function pick() {
    const img = await pickImage();
    if (!img) return;
    setBusy(true); setErr(null);
    try { onChange((await uploadSupportImage(img.uri, img.mime)).url); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <View style={{ gap: space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
        <Button label={url ? st('attachChange') : st('attach')} icon="image" variant="secondary" size="sm" loading={busy} onPress={pick} />
        {url ? <Button label={st('attachRemove')} variant="ghost" size="sm" onPress={() => onChange(null)} /> : null}
      </View>
      {url ? <Attachment url={url} size={96} /> : null}
      {err ? <Notice tone="danger">{err}</Notice> : null}
    </View>
  );
}

/** /support/new — abrir un caso. Mientras se escribe el asunto, sugiere páginas de la ayuda */
export function NewTicket() {
  useLanguage();
  const { roles } = useSession();
  const ranks = useRanksEnabled();
  const pages = useMemo(() => pagesFor(roles, { ranks }), [roles, ranks]);
  const [category, setCategory] = useState<TicketCategory>('problem');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [attachment, setAttachment] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const suggestions = subject.trim().length >= 4 ? searchPages(pages, subject).slice(0, 3) : [];

  async function send() {
    setBusy(true); setError(null);
    try {
      const tk = await supportApi.create({ category, subject: subject.trim(), body: body.trim(), attachment_url: attachment });
      router.replace(`/support/${tk.id}?sent=1` as never);
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }

  return (
    <Screen maxWidth={720}>
      <Pressable accessibilityRole="link" onPress={() => (router.canGoBack() ? router.back() : router.replace('/support' as never))}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
        <Icon name="chevron-left" size={16} color={palette.ink2} />
        <Text variant="smallStrong" color={palette.ink2}>{st('title')}</Text>
      </Pressable>
      <Text variant="title" accessibilityRole="header">{st('newTicket')}</Text>
      <Card style={{ gap: space.md }}>
        <Select label={st('category')} value={category} onChange={(v) => v && setCategory(v)}
          options={CATS.map((c) => ({ value: c, label: st(`cat_${c}`) }))} />
        <Field label={`${st('subject')} *`} hint={st('subjectHint')} value={subject} onChangeText={setSubject} maxLength={160} />
        {suggestions.length ? (
          <View style={{ gap: 4, padding: space.sm, borderRadius: radius.md, backgroundColor: palette.sunken }}>
            <Text variant="smallStrong">{st('maybe')}</Text>
            {suggestions.map((p) => (
              <Pressable key={p.slug} accessibilityRole="link" onPress={() => router.push(`/help/${p.slug}` as never)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 }}>
                <Icon name="help-circle" size={15} color={palette.ink2} />
                <Text variant="small" style={{ textDecorationLine: 'underline', flex: 1 }}>{p.title}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <Field label={`${st('body')} *`} hint={st('bodyHint')} value={body} onChangeText={setBody} multiline maxLength={8000}
          style={{ minHeight: 160, paddingVertical: 12, textAlignVertical: 'top' }} />
        <AttachButton url={attachment} onChange={setAttachment} />
        <Text variant="caption" color={palette.ink3}>{st('contextNote')}</Text>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <Button label={st('send')} icon="send" onPress={send} loading={busy}
          disabled={subject.trim().length < 3 || body.trim().length < 10} />
      </Card>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
/** Conversación del caso (la usan el dojo y la plataforma) */
export function Thread({ tk, platform }: { tk: TicketDetail; platform?: boolean }) {
  const { user } = useSession();
  return (
    <View style={{ gap: space.sm }}>
      {tk.messages.map((m) => {
        const mine = platform ? m.from_support : !m.from_support && m.user_id === user?.id;
        const who = m.from_support ? (platform ? (m.user_name ?? st('team')) : st('team')) : mine ? st('you') : (m.user_name ?? '');
        return (
          <View key={m.id} style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
            <View style={{
              maxWidth: '88%', gap: 6, padding: space.md, borderRadius: radius.md,
              backgroundColor: m.from_support ? palette.infoBg : palette.surface, borderWidth: 1, borderColor: palette.line,
            }}>
              <Text variant="caption" color={palette.ink2}>{who} · {dateTimeShort(m.created_at)}</Text>
              <Text variant="body" selectable>{m.body}</Text>
              {m.attachment_url ? <Attachment url={m.attachment_url} /> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function ReplyBox({ onSend, extra, attach = true }: { onSend: (body: string, attachment: string | null) => Promise<void>; extra?: React.ReactNode; attach?: boolean }) {
  const [body, setBody] = useState('');
  const [attachment, setAttachment] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function send() {
    setBusy(true); setError(null);
    try { await onSend(body.trim(), attachment); setBody(''); setAttachment(null); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }
  return (
    <Card style={{ gap: space.sm }}>
      <Field label={st('reply')} placeholder={st('replyPh')} value={body} onChangeText={setBody} multiline maxLength={8000}
        style={{ minHeight: 100, paddingVertical: 12, textAlignVertical: 'top' }} />
      {attach ? <AttachButton url={attachment} onChange={setAttachment} /> : null}
      {extra}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <Button label={st('reply')} icon="send" onPress={send} loading={busy} disabled={!body.trim()} style={{ alignSelf: 'flex-end' }} />
    </Card>
  );
}

/** /support/[id] — un caso, del lado del dojo */
export function TicketScreen() {
  useLanguage();
  const params = useLocalSearchParams<{ id: string; sent?: string }>();
  const id = Number(params.id);
  const data = useApi(() => supportApi.get(id), [id]);
  const [busy, setBusy] = useState(false);
  const tk = data.data;
  return (
    <Screen maxWidth={820} onRefresh={data.reload}>
      <Pressable accessibilityRole="link" onPress={() => router.replace('/support' as never)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
        <Icon name="chevron-left" size={16} color={palette.ink2} />
        <Text variant="smallStrong" color={palette.ink2}>{st('title')}</Text>
      </Pressable>
      {data.error ? <Notice tone="danger">{data.error}</Notice> : null}
      {!tk ? <Loading /> : (
        <>
          <View style={{ gap: 6 }}>
            <Text variant="title" accessibilityRole="header">#{tk.id} · {tk.subject}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
              <StatusBadge s={tk.status} />
              <Text variant="small" color={palette.ink2}>{st(`cat_${tk.category}`)} · {st('openedBy', { name: tk.user_name })}</Text>
            </View>
          </View>
          {params.sent ? <Notice tone="success">{st('sent')}</Notice> : null}
          <Thread tk={tk} />
          <ReplyBox onSend={async (b, a) => data.setData(await supportApi.reply(id, b, a))} />
          {tk.status !== 'resolved' ? (
            <Button label={st('resolve')} icon="check" variant="ghost" loading={busy} style={{ alignSelf: 'flex-start' }}
              onPress={async () => { setBusy(true); try { data.setData(await supportApi.resolve(id)); } finally { setBusy(false); } }} />
          ) : <Text variant="small" color={palette.ink2}>{st('reopenHint')}</Text>}
        </>
      )}
    </Screen>
  );
}

// ---------------------------------------------------------------------------
/** Plataforma → Soporte: todos los casos de todos los dojos */
export function PlatformSupportTab({ onActiveChange }: { onActiveChange?: (n: number) => void }) {
  useLanguage();
  const params = useLocalSearchParams<{ ticket?: string }>();
  const [filter, setFilter] = useState<'active' | 'resolved' | 'all'>('active');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<number | null>(params.ticket ? Number(params.ticket) : null);
  const list = useApi(async () => {
    const r = await supportApi.all({ status: filter, q: q.trim() || undefined });
    onActiveChange?.(r.counts.open + r.counts.in_progress);
    return r;
  }, [filter, q]);
  if (open) return <PlatformTicket id={open} onBack={() => { setOpen(null); list.reload(); }} />;
  const c = list.data?.counts;
  return (
    <View style={{ gap: space.md }}>
      <FilterChips label={st('pStatus')} value={filter} onChange={setFilter}
        options={(['active', 'resolved', 'all'] as const).map((k) => ({
          key: k, label: `${st(`f_${k}`)}${c ? ` (${k === 'active' ? c.open + c.in_progress + c.waiting : k === 'resolved' ? c.resolved : c.open + c.in_progress + c.waiting + c.resolved})` : ''}`,
        }))} />
      <Field label={st('pSearch')} value={q} onChangeText={setQ} autoCapitalize="none" />
      {list.loading && !list.data ? <Loading /> : !list.data?.tickets.length ? <EmptyState icon="life-buoy" title={st('empty')} /> : (
        <Card padding={16}>
          {list.data.tickets.map((tk, i) => <TicketRow key={tk.id} tk={tk} first={i === 0} platform onPress={() => setOpen(tk.id)} />)}
        </Card>
      )}
    </View>
  );
}

function PlatformTicket({ id, onBack }: { id: number; onBack: () => void }) {
  const { switchDojo } = useSession();
  const data = useApi(() => supportApi.detail(id), [id]);
  const [after, setAfter] = useState<TicketStatus>('waiting');
  const [entering, setEntering] = useState(false);
  const tk = data.data;
  const statusOpts = (['open', 'in_progress', 'waiting', 'resolved'] as const).map((s) => ({ value: s, label: s === 'waiting' ? st('stp_waiting') : st(`st_${s}`) }));
  return (
    <View style={{ gap: space.md }}>
      <Pressable accessibilityRole="link" onPress={onBack} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
        <Icon name="chevron-left" size={16} color={palette.ink2} />
        <Text variant="smallStrong" color={palette.ink2}>{st('pBack')}</Text>
      </Pressable>
      {!tk ? <Loading /> : (
        <>
          <View style={{ gap: 6 }}>
            <Text variant="heading">#{tk.id} · {tk.subject}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
              <StatusBadge s={tk.status} platform />
              <Text variant="small" color={palette.ink2}>{tk.dojo_name} · {tk.user_name}{tk.user_email ? ` (${tk.user_email})` : ''} · {st(`cat_${tk.category}`)}</Text>
            </View>
          </View>
          <Card style={{ gap: space.sm }}>
            <View style={{ flexDirection: 'row', gap: space.md, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <View style={{ minWidth: 220 }}>
                <Select label={st('pStatus')} value={tk.status} options={statusOpts}
                  onChange={async (v) => { if (v && v !== tk.status) data.setData(await supportApi.setStatus(id, v)); }} />
              </View>
              <Button label={st('pEnterDojo')} icon="log-in" variant="secondary" loading={entering}
                onPress={async () => { setEntering(true); try { await switchDojo(tk.dojo_id); router.replace(`/members/${tk.user_id}` as never); } finally { setEntering(false); } }} />
            </View>
            <Text variant="caption" color={palette.ink3}>{st('pEnterHint')}</Text>
            {tk.context ? (
              <Text variant="caption" color={palette.ink2} selectable>
                {st('pContext')}: {[tk.context.app_version && `v${tk.context.app_version}`, tk.context.platform, tk.context.path, tk.context.user_agent].filter(Boolean).join(' · ')}
              </Text>
            ) : null}
          </Card>
          <Thread tk={tk} platform />
          <ReplyBox attach={false} onSend={async (b) => data.setData(await supportApi.answer(id, b, after))}
            extra={<Select label={st('pReplyAs')} value={after} options={statusOpts} onChange={(v) => v && setAfter(v)} />} />
        </>
      )}
    </View>
  );
}
