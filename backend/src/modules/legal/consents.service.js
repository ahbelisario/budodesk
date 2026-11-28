/**
 * Aceptación de avisos de privacidad.
 *
 *  - Plataforma (dojo_id NULL): aviso, términos y acuerdo de tratamiento de BudoDesk. Los
 *    acepta el DUEÑO de un dojo (al registrarlo, o al entrar si cambia la versión).
 *  - Cada dojo: su propio aviso. Lo acepta cada miembro (salvo el dueño, que es quien lo
 *    publica) y el tutor a nombre de cada menor a su cargo. Un menor con tutor registrado no
 *    acepta por sí mismo: lo cubre su tutor.
 *  - Opcionales por persona: uso de imagen (image_rights) y datos de salud (sensitive_data).
 *    Se guardan como aceptado sí/no; se pueden cambiar después.
 *
 * "Pendiente" = no hay registro aceptado de la versión vigente.
 */
const { pool, one } = require('../../db/pool');
const { AppError, badRequest, forbidden } = require('../../utils/errors');

const changed = (msg) => new AppError(409, 'LEGAL_VERSION_CHANGED', msg);
const platform = require('./platform');

const DOJO_VERSION = "COALESCE(NULLIF(d.privacy_version, ''), '1.0')";

async function hasAccepted(executor, userId, dojoId, document, version) {
  const row = await one(executor,
    `SELECT accepted FROM user_consents
      WHERE user_id = :u AND dojo_id <=> :d AND document = :doc AND version = :v
      ORDER BY id DESC LIMIT 1`, { u: userId, d: dojoId, doc: document, v: version });
  return !!row?.accepted;
}

/** Elección vigente (sí/no) de un consentimiento opcional, sin importar la versión */
async function lastChoice(executor, userId, dojoId, document) {
  const row = await one(executor,
    `SELECT accepted FROM user_consents WHERE user_id = :u AND dojo_id <=> :d AND document = :doc
      ORDER BY id DESC LIMIT 1`, { u: userId, d: dojoId, doc: document });
  return row ? !!row.accepted : null;
}

async function isOwnerSomewhere(executor, userId) {
  return !!(await one(executor,
    `SELECT 1 AS ok FROM dojo_member_roles r
       JOIN dojo_members m ON m.dojo_id = r.dojo_id AND m.user_id = r.user_id AND m.status IN ('active','pending')
       JOIN dojos d ON d.id = r.dojo_id AND d.status IN ('trial','active','expired')
      WHERE r.user_id = :u AND r.role = 'owner' LIMIT 1`, { u: userId }));
}

/** Menor de edad con al menos un tutor registrado: no acepta por sí mismo */
async function coveredByGuardian(executor, userId) {
  return !!(await one(executor,
    `SELECT 1 AS ok FROM user_profiles p
       JOIN user_guardians g ON g.minor_user_id = p.user_id
      WHERE p.user_id = :u AND p.date_of_birth IS NOT NULL
        AND p.date_of_birth > CURDATE() - INTERVAL 18 YEAR LIMIT 1`, { u: userId }));
}

/** Dojos (con aviso publicado) de los que es miembro y en los que no es dueño */
async function memberDojos(executor, userId) {
  const [rows] = await executor.query(
    `SELECT d.id, d.slug, d.name, d.logo_url, d.color_primary, d.privacy_policy, ${DOJO_VERSION} AS version,
            d.privacy_updated_at
       FROM dojo_members m
       JOIN dojos d ON d.id = m.dojo_id AND d.status IN ('trial','active','expired')
      WHERE m.user_id = :u AND m.status IN ('active','pending')
        AND d.privacy_policy IS NOT NULL AND TRIM(d.privacy_policy) <> ''
        AND NOT EXISTS (SELECT 1 FROM dojo_member_roles r WHERE r.dojo_id = d.id AND r.user_id = :u AND r.role = 'owner')
      ORDER BY d.name`, { u: userId });
  return rows;
}

/** Menores a cargo del usuario que son miembros de ese dojo */
async function minorsIn(executor, guardianId, dojoId) {
  const [rows] = await executor.query(
    `SELECT g.minor_user_id AS user_id, CONCAT_WS(' ', p.first_name, p.last_name) AS name
       FROM user_guardians g
       JOIN dojo_members m ON m.user_id = g.minor_user_id AND m.dojo_id = :d AND m.status IN ('active','pending')
       LEFT JOIN user_profiles p ON p.user_id = g.minor_user_id
      WHERE g.guardian_user_id = :u
      ORDER BY p.first_name`, { u: guardianId, d: dojoId });
  return rows;
}

/**
 * Lo que el usuario tiene pendiente de aceptar.
 * → { platform: { version, date, docs } | null, dojos: [{ dojo_id, name, slug, version, privacy_policy, people }] }
 */
async function pending(userId, { lang = 'es', executor = pool } = {}) {
  let plat = null;
  if (await isOwnerSomewhere(executor, userId)) {
    const v = platform.PLATFORM_LEGAL_VERSION;
    const docs = Object.values(platform.CONSENT_DOCS);
    const done = await Promise.all(docs.map((doc) => hasAccepted(executor, userId, null, doc, v)));
    if (done.some((x) => !x)) plat = platform.platformDocs(lang);
  }

  const covered = await coveredByGuardian(executor, userId);
  const me = await one(executor, "SELECT CONCAT_WS(' ', first_name, last_name) AS name FROM user_profiles WHERE user_id = :u", { u: userId });
  const dojos = [];
  for (const d of await memberDojos(executor, userId)) {
    const people = [];
    // Un menor que es miembro y cuyo tutor no está en el dojo sí acepta él mismo
    if (!covered) people.push({ user_id: userId, name: me?.name ?? '', self: true });
    for (const m of await minorsIn(executor, userId, d.id)) people.push({ ...m, self: false });
    const out = [];
    for (const p of people) {
      const accepted = await hasAccepted(executor, p.user_id, d.id, 'privacy_notice', d.version);
      out.push({
        ...p, accepted,
        image_rights: await lastChoice(executor, p.user_id, d.id, 'image_rights'),
        sensitive_data: await lastChoice(executor, p.user_id, d.id, 'sensitive_data'),
      });
    }
    if (out.some((p) => !p.accepted)) {
      dojos.push({
        dojo_id: d.id, name: d.name, slug: d.slug, logo_url: d.logo_url, color_primary: d.color_primary,
        version: d.version, updated_at: d.privacy_updated_at, privacy_policy: d.privacy_policy, people: out,
      });
    }
  }
  return { platform: plat, dojos };
}

async function record(conn, { userId, dojoId, document, version, accepted = true, onBehalfOf = null, ip = null }) {
  await conn.query(
    `INSERT INTO user_consents (user_id, dojo_id, document, version, accepted, on_behalf_of, ip_address)
     VALUES (:u, :d, :doc, :v, :a, :ob, :ip)`,
    { u: userId, d: dojoId ?? null, doc: document, v: version, a: accepted ? 1 : 0, ob: onBehalfOf, ip });
}

/** Los tres documentos de BudoDesk (dueño de un dojo) */
async function acceptPlatform(conn, userId, version, ip) {
  if (version !== platform.PLATFORM_LEGAL_VERSION) {
    throw changed('El aviso de BudoDesk cambió; vuelve a cargar la página');
  }
  for (const doc of Object.values(platform.CONSENT_DOCS)) {
    await record(conn, { userId, dojoId: null, document: doc, version, ip });
  }
}

/**
 * Acepta el aviso de un dojo por uno mismo y/o por menores a cargo.
 * item: { dojo_id, version, people: [{ user_id, image_rights?, sensitive_data? }] }
 */
async function acceptDojo(conn, userId, item, ip) {
  const d = await one(conn,
    `SELECT d.id, ${DOJO_VERSION} AS version FROM dojos d WHERE d.id = :id`, { id: item.dojo_id });
  if (!d) throw badRequest('Dojo no encontrado');
  if (d.version !== item.version) {
    throw changed('El aviso de privacidad del dojo cambió; vuelve a cargar la página');
  }
  const member = await one(conn,
    `SELECT 1 AS ok FROM dojo_members WHERE dojo_id = :d AND user_id = :u AND status IN ('active','pending')`,
    { d: d.id, u: userId });
  const minors = new Set((await minorsIn(conn, userId, d.id)).map((m) => m.user_id));
  for (const p of item.people) {
    const self = p.user_id === userId;
    if (self ? !member : !minors.has(p.user_id)) throw forbidden('No puedes aceptar el aviso a nombre de esta persona');
    const base = { userId: p.user_id, dojoId: d.id, version: d.version, onBehalfOf: self ? null : userId, ip };
    await record(conn, { ...base, document: 'privacy_notice' });
    if (!self) await record(conn, { ...base, document: 'minor_consent' });
    if (typeof p.image_rights === 'boolean') await record(conn, { ...base, document: 'image_rights', accepted: p.image_rights });
    if (typeof p.sensitive_data === 'boolean') await record(conn, { ...base, document: 'sensitive_data', accepted: p.sensitive_data });
  }
}

/** body: { platform_version?, dojos?: [...] } */
async function accept(conn, userId, body, ip) {
  if (body.platform_version) await acceptPlatform(conn, userId, body.platform_version, ip);
  for (const item of body.dojos ?? []) await acceptDojo(conn, userId, item, ip);
}

/** Historial de aceptaciones de un miembro en un dojo (para el admin) */
async function historyFor(dojoId, userId) {
  const [rows] = await pool.query(
    `SELECT c.document, c.version, c.accepted, c.created_at, c.on_behalf_of,
            CONCAT_WS(' ', p.first_name, p.last_name) AS on_behalf_of_name
       FROM user_consents c
       LEFT JOIN user_profiles p ON p.user_id = c.on_behalf_of
      WHERE c.user_id = :u AND c.dojo_id = :d
      ORDER BY c.id DESC LIMIT 50`, { u: userId, d: dojoId });
  return rows;
}

/** Cuántos miembros aceptaron la versión vigente (Ajustes → Legal) */
async function dojoStats(dojoId) {
  const d = await one(pool, `SELECT ${DOJO_VERSION} AS version FROM dojos d WHERE d.id = :d`, { d: dojoId });
  const s = await one(pool,
    `SELECT COUNT(*) AS members,
            SUM(EXISTS (SELECT 1 FROM user_consents c WHERE c.user_id = m.user_id AND c.dojo_id = m.dojo_id
                         AND c.document = 'privacy_notice' AND c.version = :v AND c.accepted = 1)) AS accepted
       FROM dojo_members m
      WHERE m.dojo_id = :d AND m.status IN ('active','pending')
        AND NOT EXISTS (SELECT 1 FROM dojo_member_roles r WHERE r.dojo_id = m.dojo_id AND r.user_id = m.user_id AND r.role = 'owner')`,
    { d: dojoId, v: d.version });
  return { version: d.version, members: Number(s.members || 0), accepted: Number(s.accepted || 0) };
}

module.exports = { pending, accept, acceptPlatform, acceptDojo, record, historyFor, dojoStats };
