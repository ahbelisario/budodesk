/**
 * Direcciones públicas, a partir de APP_BASE_URL (p. ej. https://seikoukan.budodesk.com).
 *
 *  · dojoUrl('nuevo', '/login')  → https://nuevo.budodesk.com/login
 *  · generalUrl('/platform')     → https://login.budodesk.com/platform  (entrada general:
 *    entrar sin dojo, registrar dojo, plataforma). budodesk.com es la página de presentación.
 *  · En local (localhost / IP) no hay subdominios: todo va a APP_BASE_URL, con ?dojo= para el dojo.
 */
const env = require('../config/env');

const GENERAL_SUBDOMAIN = 'login';

function parts() {
  const base = new URL(env.APP_BASE_URL);
  const host = base.hostname;
  const local = host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host) || !host.includes('.');
  const labels = host.split('.');
  // seikoukan.budodesk.com → budodesk.com · budodesk.com → budodesk.com
  const root = labels.length >= 3 ? labels.slice(1).join('.') : host;
  const origin = (sub) => `${base.protocol}//${sub}.${root}${base.port ? `:${base.port}` : ''}`;
  return { base, local, origin };
}

function dojoUrl(slug, path = '/') {
  const { base, local, origin } = parts();
  if (local) {
    const u = new URL(path, base);
    u.searchParams.set('dojo', slug);
    return u.toString();
  }
  return new URL(path, origin(slug)).toString();
}

function generalUrl(path = '/') {
  const { base, local, origin } = parts();
  return new URL(path, local ? base : origin(GENERAL_SUBDOMAIN)).toString();
}

module.exports = { dojoUrl, generalUrl, GENERAL_SUBDOMAIN };
