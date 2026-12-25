/**
 * Días sin clases: cancelan las clases de esos días (con motivo), avisan a quien reservó,
 * las series nuevas respetan los días ya registrados, y al quitarlos las clases regresan.
 */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { resetDatabase, PASSWORD, today } = require('./helpers');

let request; let app; let pool;
const T = {};
before(async () => {
  await resetDatabase();
  request = require('supertest');
  ({ pool } = require('../src/db/pool'));
  app = require('../src/app').createApp();
  const login = async (identifier) =>
    (await request(app).post('/api/v2/auth/login').send({ identifier, password: PASSWORD })).body.data.access_token;
  T.admin = await login('admin@seikoukan.mx');
  T.student = await login('alumno@seikoukan.mx');
  T.other = await login('admin@otro.mx');
});
after(async () => { await pool.end(); });

const api = (method, url, token, body) => {
  const r = request(app)[method](`/api/v2${url}`);
  if (token) r.set('Authorization', `Bearer ${token}`);
  return body ? r.send(body) : r;
};
const ok = (r, status = 200) => {
  if (r.status !== status) assert.fail(`HTTP ${r.status} (esperado ${status}): ${JSON.stringify(r.body)}`);
  return r.body.data;
};
const sessionsOn = async (d) => (await pool.query(
  "SELECT id, status, cancel_reason, closure_id, is_modified FROM class_sessions WHERE dojo_id = 1 AND session_date = ? ORDER BY id", [d]))[0];

describe('días sin clases', () => {
  let day; let series;
  test('preparar: una serie diaria', async () => {
    series = ok(await api('post', '/classes/series', T.admin, {
      title: 'Aikido diario', discipline_id: 1, days_of_week: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      start_time: '19:00', end_time: '20:00', starts_on: today(), capacity: 10,
    }), 201);
    day = today(3);
    assert.equal((await sessionsOn(day)).length >= 1, true);
  });

  test('vista previa y alta: cancela las clases del día con su motivo y avisa a quien reservó', async () => {
    const [s] = (await sessionsOn(day)).filter((x) => x.status === 'scheduled');
    await pool.query("INSERT INTO class_bookings (dojo_id, session_id, user_id, status, booked_at) VALUES (1, ?, 2, 'booked', NOW())", [s.id]);
    await pool.query('UPDATE class_sessions SET booked_count = 1 WHERE id = ?', [s.id]);

    assert.equal((await api('post', '/classes/closures', T.student, { name: 'x', starts_on: day })).status, 403);
    const pv = ok(await api('post', '/classes/closures/preview', T.admin, { name: 'Navidad', starts_on: day }));
    assert.ok(pv.sessions >= 1);
    assert.equal(pv.bookings, 1);

    const c = ok(await api('post', '/classes/closures', T.admin, { name: 'Navidad', starts_on: day }), 201);
    assert.equal(c.ends_on, day);
    assert.equal(c.notified_users, 1);
    assert.ok(c.sessions_cancelled >= 1);
    for (const x of await sessionsOn(day)) {
      assert.equal(x.status, 'cancelled');
      assert.equal(x.cancel_reason, 'Navidad');
      assert.equal(x.closure_id, c.id);
    }
    const [[b]] = await pool.query('SELECT status FROM class_bookings WHERE session_id = ? AND user_id = 2', [s.id]);
    assert.equal(b.status, 'cancelled');

    // el calendario la muestra cancelada con el motivo y marca el día
    const cal = await api('get', `/classes/sessions?from=${day}&to=${day}&include_cancelled=true`, T.student);
    const list = ok(cal);
    assert.ok(list.every((x) => x.status === 'cancelled' && x.cancel_reason === 'Navidad'));
    assert.equal(cal.body.meta.closures.length, 1);
    assert.equal(cal.body.meta.closures[0].name, 'Navidad');
    // otro dojo no lo ve
    assert.equal(ok(await api('get', '/classes/closures', T.other)).length, 0);
  });

  test('una serie nueva no programa clases en días sin clases', async () => {
    const s2 = ok(await api('post', '/classes/series', T.admin, {
      title: 'Iaido', discipline_id: 1, days_of_week: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
      start_time: '07:00', end_time: '08:00', starts_on: today(), capacity: 10,
    }), 201);
    const [[x]] = await pool.query('SELECT status, cancel_reason FROM class_sessions WHERE series_id = ? AND session_date = ?', [s2.id, day]);
    assert.equal(x.status, 'cancelled');
    assert.equal(x.cancel_reason, 'Navidad');
  });

  test('al quitarlo, las clases regresan (menos las que se cambiaron a mano)', async () => {
    const [c] = ok(await api('get', '/classes/closures', T.admin));
    const sess = await sessionsOn(day);
    // una se reactiva a mano y se vuelve a cancelar a mano: ya no depende del día sin clases
    ok(await api('post', `/classes/sessions/${sess[0].id}/restore`, T.admin));
    ok(await api('post', `/classes/sessions/${sess[0].id}/cancel`, T.admin, { reason: 'Maestro enfermo' }));

    const r = ok(await api('delete', `/classes/closures/${c.id}`, T.admin));
    assert.equal(r.restored, sess.length - 1);
    const after = await sessionsOn(day);
    assert.equal(after.find((x) => x.id === sess[0].id).cancel_reason, 'Maestro enfermo');
    assert.ok(after.filter((x) => x.id !== sess[0].id).every((x) => x.status === 'scheduled' && !x.closure_id));
    assert.equal(ok(await api('get', '/classes/closures', T.admin)).length, 0);
  });

  test('rangos y días que se traslapan: quitar uno respeta el otro', async () => {
    const a = ok(await api('post', '/classes/closures', T.admin, { name: 'Vacaciones', starts_on: today(5), ends_on: today(8) }), 201);
    const b = ok(await api('post', '/classes/closures', T.admin, { name: 'Año Nuevo', starts_on: today(7) }), 201);
    assert.ok(a.sessions_cancelled >= 4);
    assert.equal(b.sessions_cancelled, 0, 'ya estaban canceladas por las vacaciones');
    ok(await api('delete', `/classes/closures/${a.id}`, T.admin));
    for (const x of await sessionsOn(today(7))) assert.equal(x.cancel_reason, 'Año Nuevo');
    for (const x of await sessionsOn(today(6))) assert.equal(x.status, 'scheduled');
    ok(await api('delete', `/classes/closures/${b.id}`, T.admin));

    assert.equal((await api('post', '/classes/closures', T.admin, { name: 'x', starts_on: today(5), ends_on: today(4) })).status, 400);
    assert.equal((await api('post', '/classes/closures', T.admin, { name: 'x', starts_on: today(5), location_id: 9999 })).status, 400);
  });

  test('festivos sugeridos de México y alta en bloque', async () => {
    const s = await api('get', '/classes/closures/suggestions?year=2027', T.admin);
    const list = ok(s);
    assert.equal(s.body.meta.country, 'MX');
    const by = Object.fromEntries(list.map((x) => [x.date, x]));
    assert.equal(by['2027-02-01'].kind, 'official'); // primer lunes de febrero
    assert.equal(by['2027-03-15'].kind, 'official'); // tercer lunes de marzo
    assert.equal(by['2027-11-15'].kind, 'official'); // tercer lunes de noviembre
    assert.equal(by['2027-12-25'].name, 'Navidad');
    assert.equal(by['2027-03-26'].name, 'Viernes Santo');
    assert.equal(by['2027-03-26'].kind, 'common');
    assert.equal(by['2027-10-01'], undefined); // solo cada seis años
    assert.ok(ok(await api('get', '/classes/closures/suggestions?year=2030', T.admin)).some((x) => x.date === '2030-10-01'));

    const r = ok(await api('post', '/classes/closures/bulk', T.admin, {
      items: [{ name: 'Navidad', date: '2027-12-25' }, { name: 'Año Nuevo', date: '2027-01-01' }],
    }), 201);
    assert.equal(r.closures.length, 2);
    const again = ok(await api('get', '/classes/closures/suggestions?year=2027', T.admin));
    assert.equal(again.find((x) => x.date === '2027-12-25').added, true);
    assert.equal(again.find((x) => x.date === '2027-05-01').added, false);
  });
});
