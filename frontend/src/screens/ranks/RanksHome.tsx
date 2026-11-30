/** Grados y exámenes (personal): Exámenes · Listos para examen · Estructura */
import React, { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Tabs } from '../../ui/forms';
import { useLanguage } from '../../i18n';
import { ExamsTab, ReadyTab } from './Exams';
import { StructureTab } from './Structure';
import { rt } from './bits';
import { HelpTitle } from '../../screens/help/Help';

type TabKey = 'exams' | 'ready' | 'structure';

export function RanksHome() {
  useLanguage();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<TabKey>((['exams', 'ready', 'structure'].includes(params.tab ?? '') ? params.tab : 'exams') as TabKey);
  return (
    <Screen maxWidth={1100}>
      <HelpTitle title={rt('title')} slug="estructura-de-grados" />
      <Tabs value={tab} onChange={setTab} tabs={[
        { key: 'exams', label: rt('tab_exams') }, { key: 'ready', label: rt('tab_ready') }, { key: 'structure', label: rt('tab_structure') },
      ]} />
      {tab === 'exams' ? <ExamsTab /> : tab === 'ready' ? <ReadyTab /> : <StructureTab />}
    </Screen>
  );
}
