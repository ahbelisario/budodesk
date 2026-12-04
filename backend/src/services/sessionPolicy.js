/**
 * Política de sesiones: cuánto dura una sesión y cuánto puede estar sin usarse.
 *
 * - La plataforma (Plataforma → Seguridad) fija los valores por tipo de cuenta.
 * - Cada dojo (Ajustes → Seguridad) puede hacerlos MÁS CORTOS para su gente, nunca más largos.
 * - Todo se guarda en minutos. La pantalla muestra días u horas.
 *
 * Tipos de cuenta:
 *   student    → alumnos (y quien no tiene dojo activo)
 *   staff      → instructor, staff, admin y dueño
 *   superadmin → cuenta de plataforma (no se puede cambiar por dojo)
 *
 * max_min  = duración máxima desde que se inició sesión, aunque se use a diario
 * idle_min = se cierra si no se usa en este tiempo
 * web_min  = duración máxima en web cuando NO se marcó "Mantener la sesión iniciada"
 */
const { pool, one } = require('../db/pool');
const env = require('../config/env');

const H = 60; const D = 24 * H;
const DEFAULT = {
  student: { max_min: 90 * D, idle_min: (env.REFRESH_TOKEN_TTL_DAYS || 30) * D },
  staff: { max_min: 30 * D, idle_min: 7 * D },
  superadmin: { max_min: 12 * H, idle_min: 1 * H },
  web_min: 12 * H,
};
// Límites que la pantalla respeta (para no dejar a nadie fuera por error)
const BOUNDS = {
  student: { max_min: [1 * D, 365 * D], idle_min: [1 * H, 365 * D] },
  staff: { max_min: [1 * H, 180 * D], idle_min: [15, 180 * D] },
  superadmin: { max_min: [1 * H, 7 * D], idle_min: [15, 1 * D] },
  web_min: [1 * H, 7 * D],
};
const KINDS = ['student', 'staff', 'superadmin'];
const STAFF_ROLES = ['owner', 'admin', 'staff', 'instructor'];

let cache = null; let cachedAt = 0;

const num = (v, def) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : def);
const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v));
const parse = (v) => { if (!v) return null; if (typeof v === 'object') return v; try { return JSON.parse(v); } catch { return null; } };

/** Completa y acota una política de plataforma (idle nunca mayor que max) */
function normalizePlatform(raw) {
  const r = raw || {};
  const out = {};
  for (const k of KINDS) {
    const max = clamp(num(r[k]?.max_min, DEFAULT[k].max_min), BOUNDS[k].max_min);
    const idle = clamp(num(r[k]?.idle_min, DEFAULT[k].idle_min), BOUNDS[k].idle_min);
    out[k] = { max_min: max, idle_min: Math.min(idle, max) };
  }
  out.web_min = clamp(num(r.web_min, DEFAULT.web_min), BOUNDS.web_min);
  return out;
}

/** Ajustes del dojo: solo valores presentes; null = usa el de la plataforma */
function normalizeDojo(raw) {
  const r = raw || {};
  const out = {};
  for (const k of ['student', 'staff']) {
    out[k] = {
      max_min: r[k]?.max_min ? clamp(num(r[k].max_min, 0), BOUNDS[k].max_min) : null,
      idle_min: r[k]?.idle_min ? clamp(num(r[k].idle_min, 0), BOUNDS[k].idle_min) : null,
    };
  }
  out.web_min = r.web_min ? clamp(num(r.web_min, 0), BOUNDS.web_min) : null;
  return out;
}

async function getPlatform() {
  if (cache && Date.now() - cachedAt < 60_000) return cache;
  const s = await one(pool, 'SELECT session_policy FROM platform_settings WHERE id = 1');
  cache = normalizePlatform(parse(s?.session_policy));
  cachedAt = Date.now();
  return cache;
}

async function setPlatform(p, userId) {
  const n = normalizePlatform(p);
  await pool.query('UPDATE platform_settings SET session_policy = :p, updated_by = :by WHERE id = 1',
    { p: JSON.stringify(n), by: userId });
  cache = null;
  return getPlatform();
}

async function getDojo(dojoId, executor = pool) {
  if (!dojoId) return normalizeDojo(null);
  const d = await one(executor, 'SELECT session_policy FROM dojos WHERE id = :id', { id: dojoId });
  return normalizeDojo(parse(d?.session_policy));
}

async function setDojo(dojoId, p) {
  const n = normalizeDojo(p);
  await pool.query('UPDATE dojos SET session_policy = :p WHERE id = :id', { p: JSON.stringify(n), id: dojoId });
  return n;
}

/** Lo que de verdad aplica: el menor entre plataforma y dojo */
function combine(platform, dojo) {
  const out = { superadmin: { ...platform.superadmin } };
  for (const k of ['student', 'staff']) {
    const max = Math.min(platform[k].max_min, dojo?.[k]?.max_min || Infinity);
    const idle = Math.min(platform[k].idle_min, dojo?.[k]?.idle_min || Infinity, max);
    out[k] = { max_min: max, idle_min: idle };
  }
  out.web_min = Math.min(platform.web_min, dojo?.web_min || Infinity);
  return out;
}

function kindOf({ isSuperadmin, roles }) {
  if (isSuperadmin) return 'superadmin';
  return (roles || []).some((r) => STAFF_ROLES.includes(r)) ? 'staff' : 'student';
}

/**
 * Cuándo vence la sesión que se va a emitir.
 * @returns {{ expiresAt: Date, kind: string } | null}  null = ya pasó la duración máxima
 */
async function expiryFor({ executor = pool, dojoId, isSuperadmin, roles, startedAt, remember, now = new Date() }) {
  const eff = combine(await getPlatform(), await getDojo(dojoId, executor));
  const kind = kindOf({ isSuperadmin, roles });
  const p = eff[kind];
  const maxMin = remember ? p.max_min : Math.min(p.max_min, eff.web_min);
  const hardEnd = new Date(new Date(startedAt).getTime() + maxMin * 60_000);
  if (hardEnd <= now) return null;
  const idleEnd = new Date(now.getTime() + p.idle_min * 60_000);
  return { expiresAt: idleEnd < hardEnd ? idleEnd : hardEnd, kind };
}

module.exports = {
  DEFAULT, BOUNDS, getPlatform, setPlatform, getDojo, setDojo, combine, kindOf, expiryFor,
  normalizePlatform, normalizeDojo,
};
