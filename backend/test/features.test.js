/**
 * Módulo de grados y exámenes opcional (dojos.feature_ranks)
 */
const { test, before, after } = require('node:test');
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

const login = async (identifier) => {
  const r = await request(app).post('/api/v2/auth/login').send({ identifier, password: PASSWORD, dojo_slug: 'seikoukan' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return r.body.data;
};

test('grados y exámenes: encendido por omisión, el admin lo apaga y la sesión lo refleja', async () => {
  let s = await login('admin@seikoukan.mx');
  assert.equal(s.dojo.feature_ranks, 1);
  const auth = { Authorization: `Bearer ${s.access_token}` };
  assert.equal((await request(app).patch('/api/v2/dojo').set(auth).send({ feature_ranks: false })).body.data.feature_ranks, 0);

  const student = await login('alumno@seikoukan.mx');
  assert.equal(student.dojo.feature_ranks, 0, 'el alumno también lo ve apagado');
  const st = { Authorization: `Bearer ${student.access_token}` };
  assert.equal((await request(app).patch('/api/v2/dojo').set(st).send({ feature_ranks: true })).status, 403, 'solo admin');

  // Apagado no borra nada: la estructura sigue ahí
  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM ranks WHERE dojo_id = 1');
  assert.ok(n > 0);
  assert.equal((await request(app).patch('/api/v2/dojo').set(auth).send({ feature_ranks: true })).body.data.feature_ranks, 1);
  s = await login('admin@seikoukan.mx');
  assert.equal(s.dojo.feature_ranks, 1);
});
