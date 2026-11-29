/**
 * Avisos de privacidad: documentos de BudoDesk, plantillas por país, versiones, aceptación
 * propia y del tutor a nombre de menores, enlace para crear contraseña y registro de dojos.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { resetDatabase, PASSWORD } = require('./helpers');

let request; let app; let pool; let account;
const T = {};

before(async () => {
  await resetDatabase();
  request = require('supertest');
  ({ pool } = require('../src/db/pool'));
  account = require('../src/modules/account/account.service');
  app = require('../src/app').createApp();
  // Menor (10 años) a cargo del alumno 2, miembro del dojo 1
  await pool.query(`INSERT INTO users (id, email) VALUES (5, NULL)`);
  await pool.query(`INSERT INTO user_profiles (user_id, first_name, date_of_birth) VALUES (5, 'Peque', CURDATE() - INTERVAL 10 YEAR)`);
  await pool.query(`INSERT INTO dojo_members (dojo_id, user_id, status) VALUES (1, 5, 'active')`);
  await pool.query(`INSERT INTO dojo_member_roles (dojo_id, user_id, role) VALUES (1, 5, 'student')`);
  await pool.query(`INSERT INTO user_guardians (guardian_user_id, minor_user_id, relationship) VALUES (2, 5, 'mother')`);
  await pool.query('UPDATE users SET is_superadmin = 1 WHERE id = 1');
  T.owner = await login('admin@seikoukan.mx');
  T.student = await login('alumno@seikoukan.mx');
  T.sensei = await login('sensei@ambos.mx');
});
after(async () => { await pool.end(); });

async function login(identifier) {
  const r = await request(app).post('/api/v2/auth/login').send({ identifier, password: PASSWORD, dojo_slug: 'seikoukan' });
  if (r.status !== 200) assert.fail(`login ${identifier}: ${r.status} ${JSON.stringify(r.body)}`);
  return r.body.data.access_token;
}
const api = (method, url, token, body) => {
  const r = request(app)[method](`/api/v2${url}`);
  if (token) r.set('Authorization', `Bearer ${token}`);
  return body ? r.send(body) : r;
};
const ok = (r, status = 200) => {
  if (r.status !== status) assert.fail(`HTTP ${r.status} (esperado ${status}): ${JSON.stringify(r.body)}`);
  return r.body.data;
};
const consentsOf = async (uid) => (await pool.query(
  'SELECT dojo_id, document, version, accepted, on_behalf_of FROM user_consents WHERE user_id = ? ORDER BY id', [uid]))[0];

test('documentos de BudoDesk: públicos, en dos idiomas, con lo que falta marcado', async () => {
  const es = ok(await api('get', '/legal/platform'));
  assert.deepEqual(es.docs.map((d) => d.key), ['privacy', 'terms', 'dpa']);
  assert.match(es.docs[0].body, /\[\[COMPLETAR: razón social\]\]/);
  assert.doesNotMatch(es.docs[0].body, /\{\{/, 'no quedan variables sin reemplazar');
  const en = ok(await api('get', '/legal/platform?lang=en'));
  assert.equal(en.docs[0].title, 'BudoDesk Privacy Notice');
  assert.equal(en.version, es.version);
});

test('el dueño acepta los documentos de BudoDesk una vez por versión', async () => {
  let p = ok(await api('get', '/me/consents/pending', T.owner));
  assert.ok(p.platform, 'al dueño se le piden');
  assert.equal(ok(await api('get', '/me/consents/pending', T.student)).platform, null, 'al alumno no');
  assert.equal((await api('post', '/me/consents', T.owner, { platform_version: '0.1' })).status, 409);
  p = ok(await api('post', '/me/consents', T.owner, { platform_version: p.platform.version }));
  assert.equal(p.platform, null);
  const docs = (await consentsOf(1)).filter((c) => c.dojo_id === null).map((c) => c.document);
  assert.deepEqual(docs.sort(), ['dpa', 'privacy_notice', 'terms']);
});

test('plantillas: la de México se sugiere y se llena con los datos del dojo', async () => {
  assert.equal((await api('get', '/dojo/legal/templates', T.student)).status, 403);
  const list = ok(await api('get', '/dojo/legal/templates', T.owner));
  assert.ok(list.length >= 5);
  assert.equal(list.find((t) => t.suggested)?.key, 'mx-lfpdppp');
  await pool.query("UPDATE dojos SET legal_name = 'Seikoukan A.C.', phone = '555 123', address_line1 = NULL WHERE id = 1");
  const r = ok(await api('post', '/dojo/legal/templates/mx-lfpdppp/render', T.owner));
  assert.match(r.body, /Seikoukan A\.C\./);
  assert.match(r.body, /Persona a cargo de la privacidad: Admin/);
  assert.ok(r.pending.includes('[[COMPLETAR: domicilio completo]]'));
  assert.doesNotMatch(r.body, /\{\{/);
  assert.equal((await api('post', '/dojo/legal/templates/xx/render', T.owner)).status, 404);
});

test('publicar el aviso del dojo: versión 1.0 y se pide a los miembros, no al dueño', async () => {
  const bad = await api('patch', '/dojo', T.owner, { privacy_policy: 'Hola [[COMPLETAR: domicilio completo]]' });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.code, 'PRIVACY_INCOMPLETE');
  assert.match(bad.body.message, /domicilio completo/);
  const d = ok(await api('patch', '/dojo', T.owner, { privacy_policy: 'Aviso del dojo v1', privacy_template: 'mx-lfpdppp' }));
  assert.equal(d.privacy_version, '1.0');
  assert.ok(d.privacy_updated_at);
  assert.equal(d.privacy_template, 'mx-lfpdppp');
  assert.deepEqual(ok(await api('get', '/me/consents/pending', T.owner)).dojos, []);

  const p = ok(await api('get', '/me/consents/pending', T.student));
  assert.equal(p.dojos.length, 1);
  assert.equal(p.dojos[0].version, '1.0');
  assert.deepEqual(p.dojos[0].people.map((x) => [x.user_id, x.self]), [[2, true], [5, false]], 'el tutor acepta por su menor');
  // El menor con tutor no acepta por sí mismo
  const consents = require('../src/modules/legal/consents.service');
  assert.deepEqual((await consents.pending(5)).dojos, []);
  assert.deepEqual(ok(await api('get', '/dojo/legal/stats', T.owner)), { version: '1.0', members: 3, accepted: 0 });
});

test('aceptar por uno mismo y por el menor, con opcionales; nadie acepta por menores ajenos', async () => {
  const mine = { dojo_id: 1, version: '1.0', people: [{ user_id: 5 }] };
  assert.equal((await api('post', '/me/consents', T.sensei, { dojos: [mine] })).status, 403);
  assert.equal((await api('post', '/me/consents', T.student, { dojos: [{ ...mine, version: '0.9' }] })).status, 409);

  const p = ok(await api('post', '/me/consents', T.student, { dojos: [{ dojo_id: 1, version: '1.0', people: [
    { user_id: 2, image_rights: true, sensitive_data: false },
    { user_id: 5, image_rights: false, sensitive_data: true },
  ] }] }));
  assert.deepEqual(p.dojos, []);
  const minor = await consentsOf(5);
  assert.deepEqual(minor.map((c) => [c.document, c.accepted, c.on_behalf_of]), [
    ['privacy_notice', 1, 2], ['minor_consent', 1, 2], ['image_rights', 0, 2], ['sensitive_data', 1, 2]]);
  const hist = ok(await api('get', '/dojo/legal/members/5', T.owner));
  assert.equal(hist[0].on_behalf_of_name, 'Alumno');
  assert.equal(ok(await api('get', '/dojo/legal/stats', T.owner)).accepted, 2);
});

test('cambiar el texto sube la versión y se pide de nuevo; un cambio menor no', async () => {
  let d = ok(await api('patch', '/dojo', T.owner, { privacy_policy: 'Aviso del dojo v2' }));
  assert.equal(d.privacy_version, '1.1');
  let p = ok(await api('get', '/me/consents/pending', T.student));
  assert.equal(p.dojos[0].version, '1.1');
  assert.equal(p.dojos[0].people[0].image_rights, true, 'recuerda lo que eligió antes');
  ok(await api('post', '/me/consents', T.student, { dojos: [{ dojo_id: 1, version: '1.1', people: [{ user_id: 2 }, { user_id: 5 }] }] }));

  d = ok(await api('patch', '/dojo', T.owner, { privacy_policy: 'Aviso del dojo v2 (typo)', privacy_minor_change: true }));
  assert.equal(d.privacy_version, '1.1');
  assert.deepEqual(ok(await api('get', '/me/consents/pending', T.student)).dojos, []);

  d = ok(await api('patch', '/dojo', T.owner, { privacy_policy: 'Aviso del dojo v3', privacy_version: '2.0' }));
  assert.equal(d.privacy_version, '2.0', 'la versión a mano se respeta');
});

test('enlace para crear contraseña: muestra el aviso pendiente y lo acepta junto con la contraseña', async () => {
  const token = await account.issueToken(pool, 3, 'password_reset', 60);
  assert.deepEqual(ok(await api('get', `/account/password/consents?token=${'x'.repeat(40)}`)), { platform: null, dojos: [] });
  const p = ok(await api('get', `/account/password/consents?token=${token}`));
  assert.deepEqual(p.dojos.map((x) => [x.dojo_id, x.version]), [[1, '2.0']], 'el aviso del dojo 2 no existe: no se pide');
  ok(await api('post', '/account/password/reset', null, {
    token, password: 'OtraClave-2026!',
    consents: { dojos: [{ dojo_id: 1, version: '2.0', people: [{ user_id: 3, image_rights: false }] }] },
  }));
  const c = await consentsOf(3);
  assert.deepEqual(c.map((x) => [x.dojo_id, x.document, x.version, x.accepted]), [[1, 'privacy_notice', '2.0', 1], [1, 'image_rights', '2.0', 0]]);
});

test('registro de dojo: guarda la versión aceptada y al aprobar queda a nombre del dueño', async () => {
  const form = { dojo_name: 'Judo Sur', slug: 'judo-sur', first_name: 'Ana', email: 'ana@judosur.mx', terms_accepted: true };
  assert.equal((await api('post', '/signup', null, { ...form, legal_version: '0.1' })).status, 409);
  const s = ok(await api('post', '/signup', null, { ...form, legal_version: '1.0' }), 201);
  const superT = await login('admin@seikoukan.mx');
  const d = ok(await api('post', `/platform/signups/${s.id}/approve`, superT, {}), 201);
  const c = await consentsOf(d.owner.id);
  assert.deepEqual(c.map((x) => [x.dojo_id, x.document, x.version]).sort(),
    [[null, 'dpa', '1.0'], [null, 'privacy_notice', '1.0'], [null, 'terms', '1.0']]);
  // Ya aceptó: al entrar no se le vuelve a pedir
  const consents = require('../src/modules/legal/consents.service');
  assert.equal((await consents.pending(d.owner.id)).platform, null);
});

test('en "Ver como" no se piden avisos', async () => {
  const imp = ok(await api('post', '/impersonation', T.owner, { user_id: 3 }), 201);
  ok(await api('patch', '/dojo', T.owner, { privacy_policy: 'Aviso del dojo v4' }));
  assert.deepEqual(ok(await api('get', '/me/consents/pending', imp.access_token)), { platform: null, dojos: [] });
});

test('registro en la app: el código del dojo solo responde si acepta registros y tiene aviso', async () => {
  await pool.query("UPDATE dojos SET self_registration = 'approval', privacy_policy = NULL WHERE id = 1");
  assert.equal((await api('get', '/account/dojos/seikoukan/registration')).status, 404, 'sin aviso publicado');
  const noPolicy = await api('post', '/account/register', null, {
    dojo_slug: 'seikoukan', email: 'sin.aviso@x.mx', password: 'Registro-2026!', first_name: 'Sin', privacy_accepted: true });
  assert.equal(noPolicy.body.code, 'REGISTRATION_CLOSED');

  ok(await api('patch', '/dojo', T.owner, { privacy_policy: 'Aviso para registro' }));
  const d = ok(await api('get', '/account/dojos/SEIKOUKAN/registration'));
  assert.equal(d.slug, 'seikoukan');
  assert.equal(d.privacy_policy, 'Aviso para registro');
  assert.equal((await api('get', '/account/dojos/no-existe/registration')).status, 404);
  await pool.query("UPDATE dojos SET self_registration = 'closed' WHERE id = 1");
  assert.equal((await api('get', '/account/dojos/seikoukan/registration')).status, 404, 'cerrado = igual que no existe');
  await pool.query("UPDATE dojos SET self_registration = 'approval' WHERE id = 1");

  const base = { dojo_slug: 'seikoukan', password: 'Registro-2026!', first_name: 'Nueva', privacy_accepted: true, privacy_version: d.privacy_version };
  const minor = await api('post', '/account/register', null, { ...base, email: 'menor@x.mx', date_of_birth: '2015-01-01' });
  assert.equal(minor.body.code, 'MINOR_NEEDS_GUARDIAN');
  assert.equal((await api('post', '/account/register', null, { ...base, email: 'vieja@x.mx', privacy_version: '0.1' })).status, 409);

  const r = ok(await api('post', '/account/register', null, { ...base, email: 'nueva@x.mx', date_of_birth: '1990-05-05', image_rights: false, sensitive_data: true }), 201);
  assert.deepEqual((await consentsOf(r.user_id)).map((c) => [c.document, c.version, c.accepted]),
    [['privacy_notice', d.privacy_version, 1], ['image_rights', d.privacy_version, 0], ['sensitive_data', d.privacy_version, 1]]);
});
