/**
 * Marco de la app: barra lateral en pantallas anchas, pestañas abajo en celular.
 */
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DojoLogo, isWideLogo } from '../ui/DojoLogo';
import { rememberPath } from '../api/support';
import { useSession } from '../session/SessionProvider';
import { useTheme } from '../theme/ThemeProvider';
import { palette, radius, space, WIDE_BREAKPOINT, fonts } from '../theme/tokens';
import { Avatar, Icon, Text } from '../ui/primitives';
import { navFor, type NavItem } from './nav';
import { t } from '../i18n';
import { fullName } from '../utils/format';
import { API_URL } from '../config';
import { TrialBanner } from './TrialBanner';

export const TAB_BAR_HEIGHT = 64;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

const logoUri = (u: string | null | undefined) => (u ? (u.startsWith('http') ? u : `${API_URL}${u}`) : null);

export function DojoMark({ size = 48, maxWidth, onRatio }: { size?: number; maxWidth?: number; onRatio?: (r: number) => void }) {
  const { dojo } = useSession();
  const { accent, onAccent } = useTheme();
  const name = dojo?.short_name || dojo?.name || 'BudoDesk';
  const uri = logoUri(dojo?.logo_url);
  if (uri) return <DojoLogo uri={uri} height={size} maxWidth={maxWidth} label={name} onRatio={onRatio} />;
  return (
    <View accessibilityLabel={name} style={{ width: size, height: size, borderRadius: size / 4, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: fonts.display, fontSize: size * 0.45 }} color={onAccent}>{name[0]?.toUpperCase()}</Text>
    </View>
  );
}

function SidebarItem({ item, active, onPress, badge }: { item: NavItem; active: boolean; onPress: () => void; badge?: number }) {
  const { accent, onAccent } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ hovered, pressed }: any) => ({
        flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: radius.sm,
        backgroundColor: active ? palette.navRaised : hovered || pressed ? palette.navHover : 'transparent',
      })}
    >
      <View style={{ width: 4, height: 18, borderRadius: 2, backgroundColor: active ? accent : 'transparent' }} />
      <Icon name={item.icon} size={18} color={active ? palette.navText : palette.navMuted} />
      <Text variant={active ? 'bodyStrong' : 'body'} color={active ? palette.navText : palette.navMuted} style={{ flex: 1 }}>{t(item.label)}</Text>
      {badge ? (
        <View style={{ backgroundColor: accent, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 }}>
          <Text variant="caption" color={onAccent}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Celular: barra de arriba con el logo y el nombre del dojo (como en la barra lateral de la web) */
function MobileTopBar() {
  const { dojo, dojos } = useSession();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const canSwitch = dojos.length > 1 || !!dojo?.support;
  // Un logo ancho ya trae el nombre: no se repite al lado
  const [wide, setWide] = useState(() => isWideLogo(logoUri(dojo?.logo_url)));
  return (
    <View style={{ backgroundColor: palette.nav, paddingTop: insets.top, paddingHorizontal: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 64 }}>
        <Pressable accessibilityRole="link" accessibilityLabel={t('nav.home')} onPress={() => router.push('/' as never)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
          <DojoMark size={44} maxWidth={200} onRatio={(r) => setWide(r >= 2)} />
          {!wide || !dojo?.logo_url ? (
            <Text variant="bodyStrong" color={palette.navText} numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 17, flexShrink: 1 }}>
              {dojo?.short_name || dojo?.name || 'BudoDesk'}
            </Text>
          ) : null}
        </Pressable>
        {canSwitch ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/choose-dojo')} hitSlop={8}>
            <Text variant="caption" color={palette.navSubtle}>{t('nav.switchDojo')}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function Sidebar() {
  const { dojo, dojos, user, roles, logout } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { main } = navFor(roles, !!user?.is_superadmin, { ranks: dojo?.feature_ranks !== 0 });
  const BOTTOM = ['settings', 'platform', 'help', 'support'];
  const top = main.filter((n) => !BOTTOM.includes(n.key));
  const bottom = main.filter((n) => BOTTOM.includes(n.key));
  const mainRole = roles.includes('owner') ? 'owner' : roles.includes('admin') ? 'admin' : roles[0];
  // Logo ancho: arriba, a todo lo ancho, con el nombre debajo
  const [wideSide, setWideSide] = useState(() => isWideLogo(logoUri(dojo?.logo_url)));

  return (
    <View style={{ width: 248, backgroundColor: palette.nav, paddingVertical: space.lg, paddingHorizontal: space.md, gap: space.lg }}>
      <View style={{ flexDirection: wideSide ? 'column' : 'row', alignItems: wideSide ? 'flex-start' : 'center', gap: wideSide ? 8 : 12, paddingHorizontal: 8 }}>
        <DojoMark size={wideSide ? 56 : 52} maxWidth={200} onRatio={(r) => setWideSide(r >= 2)} />
        <View style={{ flex: wideSide ? undefined : 1, alignSelf: 'stretch' }}>
          <Text variant="bodyStrong" color={palette.navText} numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 16 }}>{dojo?.short_name || dojo?.name}</Text>
          {dojos.length > 1 || dojo?.support ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/choose-dojo')}>
              <Text variant="caption" color={palette.navSubtle}>{t('nav.switchDojo')}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 2 }}>
        {top.map((item) => (
          <SidebarItem key={item.key} item={item} active={isActive(pathname, item.href)} onPress={() => router.push(item.href as any)} />
        ))}
      </ScrollView>
      <View style={{ borderTopWidth: 1, borderTopColor: palette.navLine, paddingTop: space.md, gap: 2 }}>
        {bottom.map((item) => (
          <SidebarItem key={item.key} item={item} active={isActive(pathname, item.href)} onPress={() => router.push(item.href as any)} />
        ))}
        <Pressable accessibilityRole="link" onPress={() => router.push('/profile')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
          <Avatar name={user ? fullName(user) : '?'} photoUrl={user?.photo_url} size={32} />
          <View style={{ flex: 1 }}>
            <Text variant="smallStrong" color={palette.navText} numberOfLines={1}>{user ? fullName(user) : ''}</Text>
            <Text variant="caption" color={palette.navSubtle}>{mainRole ? t(`roles.${mainRole}`) : ''}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('auth.signOut')} onPress={logout} hitSlop={8}>
            <Icon name="log-out" size={18} color={palette.navSubtle} />
          </Pressable>
        </Pressable>
      </View>
      {/* Abajo a la izquierda: aviso de privacidad (del dojo y de BudoDesk) */}
      <Pressable accessibilityRole="link" onPress={() => router.push(`/privacidad${dojo?.slug ? `?dojo=${encodeURIComponent(dojo.slug)}` : ''}` as any)}
        style={{ paddingHorizontal: 10, marginTop: -space.sm }}>
        <Text variant="caption" color={palette.navSubtle} style={{ textDecorationLine: 'underline' }}>{t('legal.pageTitle')}</Text>
      </Pressable>
    </View>
  );
}

function TabBar() {
  const { roles, user, dojo } = useSession();
  const { accent } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { tabs, more, staff } = navFor(roles, !!user?.is_superadmin, { ranks: dojo?.feature_ranks !== 0 });
  const items: NavItem[] = staff ? [...tabs, { key: 'more', href: '/more', label: 'Más', icon: 'menu' }] : tabs;
  const moreActive = staff && more.some((m) => isActive(pathname, m.href));

  return (
    <View accessibilityRole="tablist" style={{
      flexDirection: 'row', backgroundColor: palette.surface, borderTopWidth: 1, borderTopColor: palette.line,
      paddingTop: 6, paddingBottom: Math.max(insets.bottom, 8), minHeight: TAB_BAR_HEIGHT,
    }}>
      {items.map((item) => {
        const active = item.key === 'more' ? moreActive || isActive(pathname, '/more') : isActive(pathname, item.href);
        const color = active ? accent : palette.ink2;
        return (
          <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: active }}
            onPress={() => router.push(item.href as any)}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 48 }}>
            <Icon name={item.icon} size={22} color={color} />
            <Text variant="caption" color={color} style={{ fontSize: 11, fontFamily: active ? fonts.bodySemibold : fonts.body }}>
              {item.label.startsWith('nav.') ? t(item.short ?? item.label) : item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Aviso fijo mientras se ve la app como otra persona ("ver como", solo lectura) */
function ImpersonationBanner({ inset = true }: { inset?: boolean }) {
  const { impersonation, endImpersonation } = useSession();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = React.useState(false);
  if (!impersonation) return null;
  async function exit() {
    const back = `/members/${impersonation!.user_id}`;
    setBusy(true);
    try { await endImpersonation(); router.replace(back as never); } finally { setBusy(false); }
  }
  const until = new Date(impersonation.expires_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return (
    <View accessibilityRole="alert" style={{
      flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap',
      backgroundColor: '#5B2A86', paddingHorizontal: space.lg, paddingVertical: space.sm, paddingTop: space.sm + (inset ? insets.top : 0),
    }}>
      <Icon name="eye" size={16} color="#FFFFFF" />
      <Text variant="small" color="#FFFFFF" style={{ flex: 1, minWidth: 180 }}>{t('members.impBanner', { name: impersonation.name, time: until })}</Text>
      <Pressable accessibilityRole="button" onPress={exit} disabled={busy} hitSlop={6}
        style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: '#FFFFFF' }}>
        <Text variant="smallStrong" color="#5B2A86">{t('members.impExit')}</Text>
      </Pressable>
    </View>
  );
}

/** Aviso fijo arriba cuando el superadmin está dentro de un dojo en modo soporte */
function SupportBanner({ inset = true }: { inset?: boolean }) {
  const { dojo, dojos, switchDojo } = useSession();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = React.useState(false);
  if (!dojo?.support) return null;
  const home = dojos[0];
  async function exit() {
    if (!home) { router.replace('/platform'); return; }
    setBusy(true);
    try { await switchDojo(home.id); router.replace('/platform'); } finally { setBusy(false); }
  }
  return (
    <View accessibilityRole="alert" style={{
      flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap',
      backgroundColor: palette.ink, paddingHorizontal: space.lg, paddingVertical: space.sm, paddingTop: space.sm + (inset ? insets.top : 0),
    }}>
      <Icon name="tool" size={16} color="#F5C451" />
      <Text variant="small" color="#FFFFFF" style={{ flex: 1, minWidth: 180 }}>{t('platform.supportBanner', { dojo: dojo.short_name || dojo.name })}</Text>
      {home ? (
        <Pressable accessibilityRole="button" onPress={exit} disabled={busy} hitSlop={6}
          style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: '#5A5852' }}>
          <Text variant="smallStrong" color="#FFFFFF">{t('platform.supportExit')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  // Última pantalla visitada: va como contexto en los casos de soporte
  const path = usePathname();
  useEffect(() => { rememberPath(path); }, [path]);
  const wide = width >= WIDE_BREAKPOINT;
  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: palette.paper }}>
        <Sidebar />
        <View style={{ flex: 1 }}>
          <ImpersonationBanner />
          <SupportBanner />
          <TrialBanner />
          {children}
        </View>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: palette.paper }}>
      <MobileTopBar />
      <ImpersonationBanner inset={false} />
      <SupportBanner inset={false} />
      <TrialBanner topInset={false} />
      <View style={{ flex: 1 }}>{children}</View>
      <TabBar />
    </View>
  );
}

export function useIsWide() {
  const { width } = useWindowDimensions();
  return width >= WIDE_BREAKPOINT;
}
