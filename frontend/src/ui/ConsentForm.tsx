import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { ConsentAnswer, PendingConsents } from '../api/legal';
import { t } from '../i18n';
import { palette, space } from '../theme/tokens';
import { Checkbox, LegalBox } from './LegalText';
import { Card, Icon, Text } from './primitives';
import { SwitchRow } from './forms';

const lt = (k: string, o?: Record<string, unknown>) => t(`legal.${k}`, o);

type PersonState = { ok: boolean; image: boolean; sensitive: boolean };
export type ConsentState = { platform: boolean; people: Record<string, PersonState> };

const pkey = (dojoId: number, userId: number) => `${dojoId}:${userId}`;

/** Personas que todavía tienen que aceptar en cada dojo */
const todo = (p: PendingConsents) => p.dojos.map((d) => ({ ...d, people: d.people.filter((x) => !x.accepted) }));

export function initialConsent(p: PendingConsents): ConsentState {
  const people: Record<string, PersonState> = {};
  for (const d of p.dojos) {
    for (const x of d.people) people[pkey(d.dojo_id, x.user_id)] = { ok: false, image: !!x.image_rights, sensitive: !!x.sensitive_data };
  }
  return { platform: false, people };
}

export const hasPending = (p: PendingConsents | null | undefined) =>
  !!p && (!!p.platform || p.dojos.some((d) => d.people.some((x) => !x.accepted)));

export function consentComplete(p: PendingConsents, s: ConsentState) {
  if (p.platform && !s.platform) return false;
  return todo(p).every((d) => d.people.every((x) => s.people[pkey(d.dojo_id, x.user_id)]?.ok));
}

export function consentAnswer(p: PendingConsents, s: ConsentState): ConsentAnswer {
  return {
    platform_version: p.platform && s.platform ? p.platform.version : undefined,
    dojos: todo(p).filter((d) => d.people.length).map((d) => ({
      dojo_id: d.dojo_id, version: d.version,
      people: d.people.map((x) => {
        const st = s.people[pkey(d.dojo_id, x.user_id)];
        return { user_id: x.user_id, image_rights: st.image, sensitive_data: st.sensitive };
      }),
    })),
  };
}

/** Avisos pendientes: BudoDesk (dueños) y el de cada dojo, por uno mismo y por cada menor */
export function ConsentForm({ pending, value, onChange, tried }: {
  pending: PendingConsents; value: ConsentState; onChange: (s: ConsentState) => void; tried?: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const setPerson = (k: string, patch: Partial<PersonState>) =>
    onChange({ ...value, people: { ...value.people, [k]: { ...value.people[k], ...patch } } });

  return (
    <View style={{ gap: space.md }}>
      {pending.platform ? (
        <Card style={{ gap: space.sm }}>
          <Text variant="bodyStrong">{lt('platformTitle')}</Text>
          <Text variant="small" color={palette.ink2}>{lt('platformBody')}</Text>
          {pending.platform.docs.map((d) => (
            <View key={d.key} style={{ gap: space.xs }}>
              <Pressable onPress={() => setOpen(open === d.key ? null : d.key)} accessibilityRole="button"
                style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingVertical: 4 }}>
                <Icon name={open === d.key ? 'chevron-down' : 'chevron-right'} size={16} color={palette.ink2} />
                <Text variant="smallStrong" style={{ textDecorationLine: 'underline' }}>{d.title}</Text>
              </Pressable>
              {open === d.key ? <LegalBox text={d.body} /> : null}
            </View>
          ))}
          <Checkbox label={lt('platformCheck')} value={value.platform} required invalid={tried}
            onChange={(v) => onChange({ ...value, platform: v })} />
        </Card>
      ) : null}

      {todo(pending).filter((d) => d.people.length).map((d) => (
        <Card key={d.dojo_id} style={{ gap: space.sm }}>
          <Text variant="bodyStrong">{lt('dojoTitle', { dojo: d.name })}</Text>
          {d.version !== '1.0' ? <Text variant="small" color={palette.ink2}>{lt('dojoUpdated', { v: d.version })}</Text> : null}
          <LegalBox text={d.privacy_policy} />
          {d.people.map((x) => {
            const k = pkey(d.dojo_id, x.user_id);
            const st = value.people[k];
            if (!st) return null;
            return (
              <View key={k} style={{ gap: space.xxs }}>
                <Checkbox required invalid={tried} value={st.ok} onChange={(v) => setPerson(k, { ok: v })}
                  label={x.self ? lt('checkSelf', { dojo: d.name }) : lt('checkMinor', { name: x.name })} />
                <View style={{ paddingLeft: 34 }}>
                  <Text variant="caption" color={palette.ink3}>{x.self ? lt('optionalSelf') : lt('optionalFor', { name: x.name })}</Text>
                  <SwitchRow label={x.self ? lt('imageRights') : lt('imageRightsMinor', { name: x.name })}
                    value={st.image} onChange={(v) => setPerson(k, { image: v })} />
                  <SwitchRow label={x.self ? lt('sensitive') : lt('sensitiveMinor', { name: x.name })}
                    value={st.sensitive} onChange={(v) => setPerson(k, { sensitive: v })} />
                </View>
              </View>
            );
          })}
          <Text variant="caption" color={palette.ink3}>{lt('optionalHint')}</Text>
        </Card>
      ))}
    </View>
  );
}
