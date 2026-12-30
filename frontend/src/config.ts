import { Platform } from 'react-native';

/** URL del API. Vacío = mismo origen (web detrás de nginx). */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

const RESERVED_SUBDOMAINS = new Set(['www', 'app', 'api', 'login', 'localhost', 'qa', 'test', 'dev']);

/** Subdominio de la entrada general (entrar, registrar dojo, plataforma): login.budodesk.com */
export const GENERAL_SUBDOMAIN = 'login';

/**
 * Dojo de la pantalla de inicio de sesión:
 *  1. subdominio en web (seikoukan.budodesk.com → "seikoukan")
 *  2. ?dojo= en la URL (enlaces de correo)
 *  3. EXPO_PUBLIC_DOJO_SLUG, solo en local (localhost / IP) o en la app nativa:
 *     en login.budodesk.com no hay dojo (entrada general)
 */
export function detectDojoSlug(): string | null {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const fromQuery = new URLSearchParams(window.location.search).get('dojo');
    if (fromQuery) return fromQuery;
    const fromHost = slugFromHost();
    if (fromHost) return fromHost;
    // En un dominio real sin dojo (login.budodesk.com) no se adivina:
    // es la entrada general de BudoDesk (registro de dojos, elegir dojo).
    if (!isLocalHost()) return null;
  }
  return process.env.EXPO_PUBLIC_DOJO_SLUG || null;
}

function isLocalHost() {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return host === 'localhost' || !host.includes('.') || /^\d+(\.\d+){3}$/.test(host);
}

/** Dojo tomado del subdominio (seikoukan.budodesk.com → "seikoukan"); null en local o sin subdominio */
export function slugFromHost(): string | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || isLocalHost()) return null;
  const parts = window.location.hostname.split('.');
  return parts.length >= 3 && !RESERVED_SUBDOMAINS.has(parts[0]) ? parts[0] : null;
}

/**
 * El subdominio no es de ningún dojo (prueba123.budodesk.com): manda a la entrada general,
 * al registro, con esa dirección ya escrita.
 */
export function redirectUnknownDojo(slug: string) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  const { protocol, hostname, port } = window.location;
  const parent = hostname.split('.').slice(1).join('.');
  window.location.replace(`${protocol}//${GENERAL_SUBDOMAIN}.${parent}${port ? `:${port}` : ''}/signup?from=${encodeURIComponent(slug)}`);
}

/**
 * La app no vive en budodesk.com ni en www (ahí está la página de presentación): si se llega
 * a ellos, se pasa a login.budodesk.com con la misma ruta. nginx ya lo hace; esto es por si acaso.
 * @returns true si redirigió
 */
export function redirectApexToGeneral(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || isLocalHost()) return false;
  const { protocol, hostname, port, pathname, search, hash } = window.location;
  const labels = hostname.split('.');
  const apex = labels.length === 2 || (labels.length === 3 && labels[0] === 'www');
  if (!apex) return false;
  const root = labels.slice(-2).join('.');
  window.location.replace(`${protocol}//${GENERAL_SUBDOMAIN}.${root}${port ? `:${port}` : ''}${pathname}${search}${hash}`);
  return true;
}

/**
 * Dirección web de un dojo: en login.budodesk.com o seikoukan.budodesk.com → slug.budodesk.com.
 * En local (localhost / IP) no hay subdominios: se muestra el dominio de producción.
 */
export function dojoHost(slug: string) {
  let parent = 'budodesk.com';
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const labels = window.location.hostname.split('.');
    const local = labels.length < 2 || /^\d+$/.test(labels[labels.length - 1]);
    if (!local) parent = (labels.length >= 3 ? labels.slice(1) : labels).join('.');
  }
  return `${slug}.${parent}`;
}
