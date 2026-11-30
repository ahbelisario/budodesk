import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { legalApi, type DojoPrivacy, type PlatformLegal } from '../../api/legal';
import { getLanguage, t, useLanguage } from '../../i18n';
import { usePublicDojo } from '../../session/usePublicDojo';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { palette, space } from '../../theme/tokens';
import { DojoBrand, LanguageSwitch } from '../../ui/AuthLayout';
import { Tabs } from '../../ui/forms';
import { LegalText } from '../../ui/LegalText';
import { Card, Icon, Loading, Notice, Text } from '../../ui/primitives';
import { dayYear } from '../../utils/format';

type Doc = 'dojo' | 'privacy' | 'terms' | 'dpa';
const lt = (k: string, o?: Record<string, unknown>) => t(`legal.${k}`, o);

/** /privacidad — documentos de BudoDesk y, si se abre desde un dojo, su aviso */
export function LegalPage() {
  useLanguage();
  const narrow = useWindowDimensions().width < 768; // celular: logo más grande
  const lang = getLanguage();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ dojo?: string; doc?: Doc }>();
  const { dojo, slug } = usePublicDojo(params.dojo);
  const [plat, setPlat] = useState<PlatformLegal | null>(null);
  const [dojoDoc, setDojoDoc] = useState<DojoPrivacy | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<Doc>(params.doc ?? 'privacy');

  useEffect(() => {
    legalApi.platform(lang).then(setPlat).catch(() => setError(true));
  }, [lang]);
  useEffect(() => {
    if (!slug) return;
    legalApi.dojoPrivacy(slug).then(setDojoDoc).catch(() => setDojoDoc(null));
  }, [slug]);

  const tabs: { key: Doc; label: string }[] = [
    ...(slug ? [{ key: 'dojo' as const, label: lt('tabDojo', { dojo: dojo?.short_name || dojo?.name || slug }) }] : []),
    { key: 'privacy', label: lt('tabPrivacy') },
    { key: 'terms', label: lt('tabTerms') },
    { key: 'dpa', label: lt('tabDpa') },
  ];
  const doc = plat?.docs.find((d) => d.key === tab);

  return (
    <ThemeProvider accent={dojo?.color_primary} dojo={dojo}>
      <ScrollView style={{ backgroundColor: palette.paper }}
        contentContainerStyle={{ padding: space.lg, paddingTop: space.lg + insets.top, paddingBottom: space.xxl + insets.bottom }}>
        <View style={{ width: '100%', maxWidth: 820, alignSelf: 'center', gap: space.lg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <DojoBrand dojo={dojo ?? null} size={narrow ? 52 : 44} />
            <LanguageSwitch />
          </View>
          <Pressable accessibilityRole="link" onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
            <Icon name="arrow-left" size={16} color={palette.ink2} />
            <Text variant="smallStrong" color={palette.ink2}>{lt('backToApp')}</Text>
          </Pressable>
          <View style={{ gap: 6 }}>
            <Text variant="title" accessibilityRole="header">{lt('pageTitle')}</Text>
            <Text color={palette.ink2}>{lt('pageIntro')}</Text>
          </View>
          <Tabs tabs={tabs} value={tab} onChange={setTab} />
          <Card style={{ gap: space.md }}>
            {tab === 'dojo' ? (
              dojoDoc?.privacy_policy?.trim() ? (
                <>
                  <Text variant="caption" color={palette.ink3}>
                    {lt('version', { v: dojoDoc.privacy_version })}
                    {dojoDoc.privacy_updated_at ? ` · ${lt('updated', { date: dayYear(dojoDoc.privacy_updated_at) })}` : ''}
                  </Text>
                  <LegalText text={dojoDoc.privacy_policy} />
                </>
              ) : <Text color={palette.ink2}>{lt('noDojoNotice')}</Text>
            ) : error ? <Notice tone="danger">{lt('loadError')}</Notice>
              : !doc ? <Loading />
                : (
                  <>
                    <Text variant="heading">{doc.title}</Text>
                    <LegalText text={doc.body} />
                  </>
                )}
          </Card>
        </View>
      </ScrollView>
    </ThemeProvider>
  );
}
