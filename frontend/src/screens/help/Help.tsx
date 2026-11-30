import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { HELP_PAGES, HELP_SECTIONS, pagesFor, searchPages, type HelpPage } from '../../help/pages';
import { getLanguage, t, useLanguage } from '../../i18n';
import { useRanksEnabled, useSession } from '../../session/SessionProvider';
import { palette, space } from '../../theme/tokens';
import { SearchField } from '../../ui/forms';
import { LegalText } from '../../ui/LegalText';
import { Button, Card, Divider, EmptyState, Icon, Notice, Text } from '../../ui/primitives';
import { Screen } from '../../ui/Screen';

const T = {
  es: { title: 'Ayuda', intro: 'Cómo usar BudoDesk, paso a paso.', search: 'Buscar en la ayuda', none: 'Sin resultados', noneBody: 'Prueba con otras palabras.', back: 'Ayuda', related: 'También te puede servir', onlyEs: '' },
  en: { title: 'Help', intro: 'How to use BudoDesk, step by step.', search: 'Search help', none: 'No results', noneBody: 'Try other words.', back: 'Help', related: 'You may also find useful', onlyEs: 'The help pages are only available in Spanish for now.' },
};
const tx = () => T[getLanguage() === 'en' ? 'en' : 'es'];

function usePages() {
  const { roles } = useSession();
  const ranks = useRanksEnabled();
  return useMemo(() => pagesFor(roles, { ranks }), [roles, ranks]);
}

function PageRow({ p, first }: { p: HelpPage; first?: boolean }) {
  return (
    <View>
      {first ? null : <Divider />}
      <Pressable accessibilityRole="link" onPress={() => router.push(`/help/${p.slug}` as never)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 12, opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyStrong">{p.title}</Text>
          <Text variant="small" color={palette.ink2}>{p.summary}</Text>
        </View>
        <Icon name="chevron-right" size={18} color={palette.ink3} />
      </Pressable>
    </View>
  );
}

/** /help — índice con búsqueda, solo con las páginas que le tocan a esta persona */
export function HelpHome() {
  useLanguage();
  const pages = usePages();
  const staff = useSession().hasRole('admin', 'staff', 'instructor');
  const [q, setQ] = useState('');
  const found = q.trim() ? searchPages(pages, q) : null;
  return (
    <Screen maxWidth={820}>
      <View style={{ gap: 4 }}>
        <Text variant="title" accessibilityRole="header">{tx().title}</Text>
        <Text color={palette.ink2}>{tx().intro}</Text>
      </View>
      {tx().onlyEs ? <Notice tone="info">{tx().onlyEs}</Notice> : null}
      <SearchField value={q} onChange={setQ} placeholder={tx().search} />
      {found ? (
        found.length ? <Card padding={16}>{found.map((p, i) => <PageRow key={p.slug} p={p} first={i === 0} />)}</Card>
          : <EmptyState icon="search" title={tx().none} body={tx().noneBody} />
      ) : HELP_SECTIONS.map((s) => {
        const list = pages.filter((p) => p.section === s.key);
        if (!list.length) return null;
        return (
          <View key={s.key} style={{ gap: space.xs }}>
            <Text variant="overline" color={palette.ink2}>{s.title}</Text>
            <Card padding={16}>{list.map((p, i) => <PageRow key={p.slug} p={p} first={i === 0} />)}</Card>
          </View>
        );
      })}
      {staff ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' }}>
          <Icon name="life-buoy" size={22} color={palette.ink2} />
          <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
            <Text variant="bodyStrong">{t('support.needHelp')}</Text>
            <Text variant="small" color={palette.ink2}>{t('support.needHelpBody')}</Text>
          </View>
          <Button label={t('support.newTicket')} icon="plus" variant="secondary" onPress={() => router.push('/support/new' as never)} />
        </Card>
      ) : null}
    </Screen>
  );
}

/** /help/[slug] — una página del manual */
export function HelpArticle() {
  useLanguage();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const pages = usePages();
  const page = pages.find((p) => p.slug === slug) ?? HELP_PAGES.find((p) => p.slug === slug && p.audience === 'all');
  const related = page ? pages.filter((p) => p.section === page.section && p.slug !== page.slug) : [];
  return (
    <Screen maxWidth={820}>
      <Pressable accessibilityRole="link" onPress={() => (router.canGoBack() ? router.back() : router.replace('/help' as never))}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
        <Icon name="chevron-left" size={16} color={palette.ink2} />
        <Text variant="smallStrong" color={palette.ink2}>{tx().back}</Text>
      </Pressable>
      {!page ? <EmptyState icon="help-circle" title={tx().none} /> : (
        <>
          <Text variant="title" accessibilityRole="header">{page.title}</Text>
          {tx().onlyEs ? <Notice tone="info">{tx().onlyEs}</Notice> : null}
          <Card style={{ gap: space.md }}><LegalText text={page.body} /></Card>
          {related.length ? (
            <View style={{ gap: space.xs }}>
              <Text variant="overline" color={palette.ink2}>{tx().related}</Text>
              <Card padding={16}>{related.map((p, i) => <PageRow key={p.slug} p={p} first={i === 0} />)}</Card>
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

/** Botón "?" junto al título de una pantalla: abre su página del manual */
export function HelpLink({ slug }: { slug: string }) {
  const label = getLanguage() === 'en' ? 'Help' : 'Ayuda';
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} hitSlop={10}
      onPress={() => router.push(`/help/${slug}` as never)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, opacity: pressed ? 0.6 : 1 })}>
      <Icon name="help-circle" size={18} color={palette.ink3} />
      <Text variant="small" color={palette.ink3}>{label}</Text>
    </Pressable>
  );
}

/** Título de pantalla con su enlace "?" a la ayuda */
export function HelpTitle({ title, slug }: { title: string; slug: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, flexWrap: 'wrap' }}>
      <Text variant="title" accessibilityRole="header">{title}</Text>
      <HelpLink slug={slug} />
    </View>
  );
}
