/**
 * Casos de soporte: el dojo abre y responde; BudoDesk (superadmin) responde y cierra.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { resetDatabase, PASSWORD } = require('./helpers');

let request; let app; let pool; let outbox;
const T = {};

before(async () => {
  await resetDatabase();
  request = require('supertest');
  ({ pool } = require('../src/db/pool'));
  ({ outbox } = require('../src/services/mailer'));
  app = require('../src/app').createApp();
  await pool.query('UPDATE users SET is_superadmin = 1 WHERE id = 4'); // admin@otro.mx también atiende soporte
  T.owner = await login('admin@seikoukan.mx');
  T.student = await login('alumno@seikoukan.mx');
  T.sensei = await login('sensei@ambos.mx');
  T.support = await login('admin@otro.mx', 'otro');
});
after(async () => { await pool.end(); });

async function login(identifier, dojo = 'seikoukan') {
  const r = await request(app).post('/api/v2/auth/login').send({ identifier, password: PASSWORD, dojo_slug: dojo });
  if (r.status !== 200) assert.fail(`login ${identifier}: ${r.status} ${JSON.stringify(r.body)}`);
  return r.body.data.access_token;
}
const api = (method, url, token, body) => {
  const r = request(app)[method](`/api/v2${url}`).set('Authorization', `Bearer ${token}`);
  return body ? r.send(body) : r;
};
const ok = (r, status = 200) => {
  if (r.status !== status) assert.fail(`HTTP ${r.status} (esperado ${status}): ${JSON.stringify(r.body)}`);
  return r.body.data;
};
const mails = (template) => outbox.filter((m) => m.template === template);

test('el personal abre un caso; los alumnos no', async () => {
  assert.equal((await api('get', '/support/tickets', T.student)).status, 403);
  const bad = await api('post', '/support/tickets', T.sensei, { subject: 'x', body: 'corto' });
  assert.equal(bad.status, 400);
  const ext = await api('post', '/support/tickets', T.sensei, {
    subject: 'Foto', body: 'Una descripción suficiente', attachment_url: 'https://malo.com/x.png' });
  assert.equal(ext.status, 400, 'solo adjuntos subidos a BudoDesk');

  const before = mails('support_new').length;
  const t = ok(await api('post', '/support/tickets', T.sensei, {
    category: 'problem', subject: 'No puedo pasar lista', body: 'Al guardar la asistencia sale un error.',
    context: { app_version: '1.0.30', platform: 'web', path: '/classes/5' },
  }), 201);
  T.ticket = t.id;
  assert.equal(t.status, 'open');
  assert.equal(t.messages.length, 1);
  assert.equal(t.context.path, '/classes/5');
  assert.equal(t.dojo_name, 'Tendoryu Aikido - Seikoukan');
  assert.ok(mails('support_new').length > before, 'avisa a los superadmins');

  ok(await api('post', '/support/tickets', T.owner, { subject: 'Duda de cobros', body: '¿Cómo adelanto meses?', category: 'question' }), 201);
});

test('dueño ve todos los casos del dojo; el instructor solo los suyos; otro dojo no los ve', async () => {
  assert.equal(ok(await api('get', '/support/tickets', T.owner)).length, 2);
  const mine = ok(await api('get', '/support/tickets', T.sensei));
  assert.deepEqual(mine.map((x) => x.subject), ['No puedo pasar lista']);
  const ownerTicket = ok(await api('get', '/support/tickets', T.owner)).find((x) => x.subject === 'Duda de cobros');
  assert.equal((await api('get', `/support/tickets/${ownerTicket.id}`, T.sensei)).status, 403);
  // admin@otro.mx entra a su dojo: no ve los de Seikoukan desde el lado del dojo
  assert.equal((await api('get', `/support/tickets/${T.ticket}`, T.support)).status, 404);
});

test('BudoDesk responde (queda esperando al dojo), el dojo contesta (se reabre) y se resuelve', async () => {
  const all = ok(await api('get', '/platform/support/tickets?status=active', T.support));
  assert.equal(all.counts.open, 2);
  assert.ok(all.tickets.some((x) => x.id === T.ticket));
  assert.equal((await api('get', '/platform/support/tickets', T.owner)).status, 403, 'solo superadmin');

  let d = ok(await api('post', `/platform/support/tickets/${T.ticket}/messages`, T.support, { body: '¿Qué navegador usas?' }), 201);
  assert.equal(d.status, 'waiting');
  assert.equal(d.last_reply_by, 'support');
  assert.equal(mails('support_reply').at(-1).to, 'sensei@ambos.mx');

  d = ok(await api('post', `/support/tickets/${T.ticket}/messages`, T.sensei, { body: 'Chrome en Android' }), 201);
  assert.equal(d.status, 'open', 'la respuesta del dojo lo reabre');
  assert.deepEqual(d.messages.map((m) => m.from_support), [false, true, false]);

  d = ok(await api('patch', `/platform/support/tickets/${T.ticket}`, T.support, { status: 'resolved' }));
  assert.equal(d.status, 'resolved');
  assert.ok(d.resolved_at);
  assert.equal(mails('support_resolved').at(-1).to, 'sensei@ambos.mx');

  // Responder un caso resuelto lo vuelve a abrir
  d = ok(await api('post', `/support/tickets/${T.ticket}/messages`, T.sensei, { body: 'Volvió a pasar' }), 201);
  assert.equal(d.status, 'open');
  d = ok(await api('post', `/support/tickets/${T.ticket}/resolve`, T.sensei));
  assert.equal(d.status, 'resolved');
});
