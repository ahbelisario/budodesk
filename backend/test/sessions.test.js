/**
 * Política de sesiones: duración máxima, inactividad, "mantener la sesión iniciada",
 * ajustes de plataforma y del dojo (solo puede acortarlas) y cierre masivo.
 */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { resetDatabase, PASSWORD } = require('./helpers');

let request; let app; let pool;
before(async () => {
  await resetDatabase();
  request = require('supertest');
  ({ pool } = require('../src/db/pool'));
  app = require('../src/app').createApp();
});
after(async () => { await pool.end(); });

const H = 60; const D = 24 * H;
const login = async (identifier, extra = {}) => {
  const r = await request(app).post('/api/v2/auth/login').send({ identifier, password: PASSWORD, ...extra });
  if (r.status !== 200) assert.fail(`login ${identifier}: ${r.status} ${JSON.stringify(r.body)}`);
  return r.body.data;
};
const api = (method, url, token, body) => {
  const r = request(app)[method](`/api/v2${url}`);
  if (token) r.set('Authorization', `Bearer ${token}`);
  return body ? r.send(body) : r;
};
const ok = (r, status = 200) => {
  if (r.status !== status) assert.fail(`HTTP ${r.status} (esperado ${status}): ${JSON.stringify(r.body)}`);
  return r.body.data;
};
const refresh = (token) => request(app).post('/api/v2/auth/refresh').send({ refresh_token: token });
/** minutos que faltan para que venza el refresh token */
const left = (d) => (new Date(d.refresh_token_expires_at).getTime() - Date.now()) / 60_000;
const near = (got, want, msg) => assert.ok(Math.abs(got - want) < 3, `${msg}: ${Math.round(got)} vs ${want}`);

describe('política de sesiones', () => {
  test('por omisión: el staff/admin se cierra por inactividad a los 7 días y el alumno a los 30', async () => {
    near(left(await login('admin@seikoukan.mx')), 7 * D, 'admin');
    near(left(await login('alumno@seikoukan.mx')), 30 * D, 'alumno');
  });

  test('sin "mantener la sesión iniciada" dura como máximo 12 horas', async () => {
    near(left(await login('alumno@seikoukan.mx', { remember: false })), 12 * H, 'alumno');
    near(left(await login('admin@seikoukan.mx', { remember: false })), 12 * H, 'admin');
  });

  test('la duración máxima se cumple aunque la sesión se use a diario', async () => {
    const s = await login('alumno@seikoukan.mx');
    await pool.query('UPDATE auth_sessions SET started_at = NOW() - INTERVAL 91 DAY WHERE refresh_token_hash = SHA2(?, 256)', [s.refresh_token]);
    const r = await refresh(s.refresh_token);
    assert.equal(r.status, 401);
    assert.equal(r.body.code, 'SESSION_EXPIRED');

    // a los 89 días renueva, pero solo hasta completar los 90
    const s2 = await login('alumno@seikoukan.mx');
    await pool.query('UPDATE auth_sessions SET started_at = NOW() - INTERVAL 89 DAY WHERE refresh_token_hash = SHA2(?, 256)', [s2.refresh_token]);
    const r2 = ok(await refresh(s2.refresh_token));
    near(left(r2), 1 * D, 'resto hasta los 90 días');
  });

  test('el dojo puede acortar sus sesiones, pero no alargarlas más que la plataforma', async () => {
    const admin = (await login('admin@seikoukan.mx')).access_token;
    const student = (await login('alumno@seikoukan.mx')).access_token;
    assert.equal((await api('get', '/dojo/security', student)).status, 403);

    const v = ok(await api('put', '/dojo/security', admin, {
      student: { max_min: null, idle_min: 300 * D }, // más largo que la plataforma → no cuenta
      staff: { max_min: 8 * H, idle_min: 2 * H },
      web_min: null,
    }));
    assert.equal(v.effective.staff.idle_min, 2 * H);
    assert.equal(v.effective.staff.max_min, 8 * H);
    assert.equal(v.effective.student.idle_min, 30 * D, 'el alumno se queda con lo de la plataforma');
    assert.equal(v.platform.staff.idle_min, 7 * D);

    near(left(await login('admin@seikoukan.mx')), 2 * H, 'admin con la política del dojo');
    near(left(await login('alumno@seikoukan.mx')), 30 * D, 'alumno sin cambio');
    // otro dojo no se ve afectado
    near(left(await login('admin@otro.mx')), 7 * D, 'admin de otro dojo');

    ok(await api('put', '/dojo/security', admin, { student: { max_min: null, idle_min: null }, staff: { max_min: null, idle_min: null }, web_min: null }));
    near(left(await login('admin@seikoukan.mx')), 7 * D, 'de vuelta a la plataforma');
  });

  test('el dojo cierra todas sus sesiones menos la propia', async () => {
    const me = await login('admin@seikoukan.mx');
    const st = await login('alumno@seikoukan.mx');
    const other = await login('admin@otro.mx');
    const r = ok(await api('post', '/dojo/security/revoke-sessions', me.access_token));
    assert.ok(r.closed >= 1);
    assert.equal((await api('get', '/auth/me', st.access_token)).status, 401, 'el alumno quedó fuera');
    ok(await api('get', '/auth/me', me.access_token));
    ok(await api('get', '/auth/me', other.access_token));
  });

  test('plataforma: solo el superadmin cambia la política; su propia sesión es corta', async () => {
    const plain = (await login('admin@seikoukan.mx')).access_token;
    assert.equal((await api('get', '/platform/security/session-policy', plain)).status, 403);

    await pool.query('UPDATE users SET is_superadmin = 1 WHERE id = 1');
    try {
      const sup = await login('admin@seikoukan.mx');
      near(left(sup), 1 * H, 'superadmin: 1 hora de inactividad');
      const g = ok(await api('get', '/platform/security/session-policy', sup.access_token));
      assert.equal(g.policy.staff.idle_min, 7 * D);
      assert.ok(g.active_sessions >= 1);

      const p = ok(await api('put', '/platform/security/session-policy', sup.access_token, {
        student: { max_min: 60 * D, idle_min: 14 * D },
        staff: { max_min: 30 * D, idle_min: 3 * D },
        superadmin: { max_min: 12 * H, idle_min: 5 }, // por debajo del mínimo → 15 minutos
        web_min: 8 * H,
      }));
      assert.equal(p.superadmin.idle_min, 15);
      near(left(await login('alumno@seikoukan.mx')), 14 * D, 'alumno con la nueva política');
      near(left(await login('admin@otro.mx', { remember: false })), 8 * H, 'web sin recordar');

      const st = await login('alumno@seikoukan.mx');
      const r = ok(await api('post', '/platform/security/revoke-sessions', sup.access_token));
      assert.ok(r.closed >= 1);
      assert.equal((await api('get', '/auth/me', st.access_token)).status, 401);
      ok(await api('get', '/auth/me', sup.access_token)); // la propia sigue abierta

      ok(await api('put', '/platform/security/session-policy', sup.access_token, {
        student: { max_min: 90 * D, idle_min: 30 * D }, staff: { max_min: 30 * D, idle_min: 7 * D },
        superadmin: { max_min: 12 * H, idle_min: 1 * H }, web_min: 12 * H,
      }));
    } finally {
      await pool.query('UPDATE users SET is_superadmin = 0 WHERE id = 1');
    }
  });
});
