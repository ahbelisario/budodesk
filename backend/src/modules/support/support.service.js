/**
 * Casos de soporte: el personal de un dojo los abre; BudoDesk (superadmin) los atiende.
 *
 *  - Dueño y admin ven todos los casos de su dojo; staff e instructor, solo los suyos.
 *  - Responder desde el dojo reabre un caso resuelto o en espera.
 *  - Responder desde BudoDesk lo deja "esperando tu respuesta" (salvo que se elija otro estado).
 *  - Correos: caso nuevo y respuestas del dojo → superadmins; respuestas y cierre → quien lo abrió.
 */
const { pool, one, withTransaction } = require('../../db/pool');
const { forbidden, notFound } = require('../../utils/errors');
const { sendMail } = require('../../services/mailer');
const env = require('../../config/env');

const STATUSES = ['open', 'in_progress', 'waiting', 'resolved'];
const CATEGORIES = ['problem', 'question', 'idea', 'billing'];
const BRAND = { dojo: 'BudoDesk', color: '#B91C1C' };

const SELECT_TICKET = `
  SELECT t.id, t.dojo_id, d.name AS dojo_name, d.slug AS dojo_slug, t.user_id,
         CONCAT_WS(' ', p.first_name, p.last_name) AS user_name, u.email AS user_email,
         t.category, t.subject, t.status, t.context, t.last_reply_by,
         t.created_at, t.updated_at, t.resolved_at,
         (SELECT COUNT(*) FROM support_messages m WHERE m.ticket_id = t.id) AS messages
    FROM support_tickets t
    JOIN dojos d ON d.id = t.dojo_id
    JOIN users u ON u.id = t.user_id
    LEFT JOIN user_profiles p ON p.user_id = t.user_id`;

const parse = (t) => (t ? { ...t, context: typeof t.context === 'string' ? JSON.parse(t.context) : t.context } : t);

// ---------------------------------------------------------------------------
// Correos
// ---------------------------------------------------------------------------
async function superadmins() {
  const [rows] = await pool.query(
    `SELECT u.email, COALESCE(s.language, 'es') AS lang FROM users u
       LEFT JOIN user_settings s ON s.user_id = u.id
      WHERE u.is_superadmin = 1 AND u.status = 'active' AND u.deleted_at IS NULL AND u.email IS NOT NULL`);
  return rows;
}

function links(t) {
  const { dojoUrl } = require('../signup/signup.service');
  return {
    dojo: dojoUrl(t.dojo_slug, `/support/${t.id}`),
    platform: require('../../utils/urls').generalUrl(`/platform?tab=support&ticket=${t.id}`),
  };
}

async function notifySupport(template, t, body) {
  for (const a of await superadmins()) {
    await sendMail(template, {
      to: a.email, lang: a.lang,
      vars: { ...BRAND, num: t.id, subject: t.subject, dojo_name: t.dojo_name, name: t.user_name, body: body.slice(0, 600), url: links(t).platform },
    });
  }
}

async function notifyOpener(template, t, body = '') {
  if (!t.user_email) return;
  const s = await one(pool, "SELECT COALESCE(language, 'es') AS lang FROM user_settings WHERE user_id = :u", { u: t.user_id });
  await sendMail(template, {
    to: t.user_email, lang: s?.lang ?? 'es',
    vars: { ...BRAND, num: t.id, subject: t.subject, name: t.user_name, body: body.slice(0, 600), url: links(t).dojo },
  });
}

// ---------------------------------------------------------------------------
// Lado del dojo
// ---------------------------------------------------------------------------
const seesAll = (roles) => roles.includes('owner') || roles.includes('admin');

async function getForDojo(auth, id) {
  const t = parse(await one(pool, `${SELECT_TICKET} WHERE t.id = :id AND t.dojo_id = :d`, { id, d: auth.dojoId }));
  if (!t) throw notFound('Caso no encontrado');
  if (!seesAll(auth.roles) && t.user_id !== auth.userId) throw forbidden('Este caso es de otra persona');
  return t;
}

async function messages(ticketId) {
  const [rows] = await pool.query(
    `SELECT m.id, m.user_id, m.from_support, m.body, m.attachment_url, m.created_at,
            CONCAT_WS(' ', p.first_name, p.last_name) AS user_name
       FROM support_messages m LEFT JOIN user_profiles p ON p.user_id = m.user_id
      WHERE m.ticket_id = :t ORDER BY m.id`, { t: ticketId });
  return rows.map((r) => ({ ...r, from_support: !!r.from_support }));
}

async function listForDojo(auth, { status } = {}) {
  const where = ['t.dojo_id = :d'];
  const p = { d: auth.dojoId, u: auth.userId };
  if (!seesAll(auth.roles)) where.push('t.user_id = :u');
  if (status === 'active') where.push("t.status <> 'resolved'");
  else if (status && status !== 'all') { where.push('t.status = :s'); p.s = status; }
  const [rows] = await pool.query(`${SELECT_TICKET} WHERE ${where.join(' AND ')} ORDER BY t.status = 'resolved', t.updated_at DESC LIMIT 200`, p);
  return rows.map(parse);
}

async function create(auth, b) {
  const id = await withTransaction(async (conn) => {
    const [r] = await conn.query(
      `INSERT INTO support_tickets (dojo_id, user_id, category, subject, context)
       VALUES (:d, :u, :c, :s, :ctx)`,
      { d: auth.dojoId, u: auth.userId, c: b.category, s: b.subject, ctx: JSON.stringify(b.context ?? {}) });
    await conn.query(
      `INSERT INTO support_messages (ticket_id, user_id, body, attachment_url) VALUES (:t, :u, :b, :a)`,
      { t: r.insertId, u: auth.userId, b: b.body, a: b.attachment_url ?? null });
    return r.insertId;
  });
  const t = await getForDojo(auth, id);
  await notifySupport('support_new', t, b.body);
  return { ...t, messages: await messages(id) };
}

async function replyFromDojo(auth, id, b) {
  const t = await getForDojo(auth, id);
  await pool.query(
    'INSERT INTO support_messages (ticket_id, user_id, body, attachment_url) VALUES (:t, :u, :b, :a)',
    { t: id, u: auth.userId, b: b.body, a: b.attachment_url ?? null });
  // Si estaba en espera o resuelto, vuelve a quedar abierto para BudoDesk
  await pool.query(
    `UPDATE support_tickets SET last_reply_by = 'dojo', resolved_at = NULL,
            status = IF(status IN ('waiting','resolved'), 'open', status)
      WHERE id = :id`, { id });
  await notifySupport('support_reply_dojo', t, b.body);
  return detailForDojo(auth, id);
}

async function resolveFromDojo(auth, id) {
  await getForDojo(auth, id);
  await pool.query("UPDATE support_tickets SET status = 'resolved', resolved_at = NOW() WHERE id = :id", { id });
  return detailForDojo(auth, id);
}

async function detailForDojo(auth, id) {
  const t = await getForDojo(auth, id);
  return { ...t, messages: await messages(id) };
}

// ---------------------------------------------------------------------------
// Lado de BudoDesk (superadmin)
// ---------------------------------------------------------------------------
async function listAll({ status, dojo_id: dojoId, q } = {}) {
  const where = ['1 = 1']; const p = {};
  if (status === 'active') where.push("t.status <> 'resolved'");
  else if (status && status !== 'all') { where.push('t.status = :s'); p.s = status; }
  if (dojoId) { where.push('t.dojo_id = :d'); p.d = dojoId; }
  if (q) { where.push('(t.subject LIKE :q OR d.name LIKE :q OR CAST(t.id AS CHAR) = :qid)'); p.q = `%${q}%`; p.qid = q.replace(/^#/, ''); }
  const [rows] = await pool.query(
    `${SELECT_TICKET} WHERE ${where.join(' AND ')}
      ORDER BY FIELD(t.status, 'open', 'in_progress', 'waiting', 'resolved'), t.updated_at DESC LIMIT 300`, p);
  const [[c]] = await pool.query(
    `SELECT SUM(status = 'open') AS open, SUM(status = 'in_progress') AS in_progress,
            SUM(status = 'waiting') AS waiting, SUM(status = 'resolved') AS resolved FROM support_tickets`);
  const counts = Object.fromEntries(STATUSES.map((k) => [k, Number(c?.[k] ?? 0)]));
  return { tickets: rows.map(parse), counts };
}

async function detailAll(id) {
  const t = parse(await one(pool, `${SELECT_TICKET} WHERE t.id = :id`, { id }));
  if (!t) throw notFound('Caso no encontrado');
  return { ...t, messages: await messages(id) };
}

async function replyFromSupport(userId, id, b) {
  const t = await detailAll(id);
  const status = b.status ?? 'waiting';
  await pool.query(
    'INSERT INTO support_messages (ticket_id, user_id, from_support, body, attachment_url) VALUES (:t, :u, 1, :b, :a)',
    { t: id, u: userId, b: b.body, a: b.attachment_url ?? null });
  await pool.query(
    `UPDATE support_tickets SET last_reply_by = 'support', status = :s,
            resolved_at = IF(:s = 'resolved', NOW(), NULL) WHERE id = :id`, { s: status, id });
  await notifyOpener(status === 'resolved' ? 'support_resolved' : 'support_reply', t, b.body);
  return detailAll(id);
}

async function setStatus(id, status) {
  const t = await detailAll(id);
  await pool.query(
    'UPDATE support_tickets SET status = :s, resolved_at = IF(:s = \'resolved\', NOW(), NULL) WHERE id = :id', { s: status, id });
  if (status === 'resolved' && t.status !== 'resolved') await notifyOpener('support_resolved', t);
  return detailAll(id);
}

module.exports = {
  STATUSES, CATEGORIES,
  listForDojo, create, detailForDojo, replyFromDojo, resolveFromDojo,
  listAll, detailAll, replyFromSupport, setStatus,
};
