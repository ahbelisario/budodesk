/**
 * /api/v2/dojo      — ajustes del dojo activo, sedes, cobro
 * /api/v2/uploads   — logo del dojo y fotos de perfil
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const { z } = require('zod');
const env = require('../../config/env');
const { pool } = require('../../db/pool');
const { authenticate, requireDojo, requireRole, hasRole } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { notFound, badRequest, AppError } = require('../../utils/errors');
const cipher = require('../platform/crypto');
const online = require('../online/online.service');
const { auditReq } = require('../../utils/audit');
const { buildSet } = require('../../utils/sql');
const { actingUser } = require('../../utils/acting');
const legalTemplates = require('../legal/dojoTemplates');
const consentsSvc = require('../legal/consents.service');

const id = z.coerce.number().int().positive();
const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color #RRGGBB');
const optStr = (n) => z.string().trim().max(n).nullish();

// ===========================================================================
// Ajustes
// ===========================================================================
const subscription = require('../../services/subscription');
const { assertLocations } = subscription;
const dojo = express.Router();
dojo.use(authenticate, requireDojo);

const PUBLIC_COLS = `id, slug, name, short_name, logo_url, phone, email, website, address_line1, address_line2, city, state,
  postal_code, country_code, facebook_url, instagram_url, tiktok_url, currency, timezone, language,
  color_primary, color_secondary, color_accent, color_bg, color_text, color_nav, color_nav_text, booking_cancel_hours, booking_window_days, require_membership_to_book, feature_ranks`;
const ADMIN_COLS = `${PUBLIC_COLS}, legal_name, tax_id, self_registration, privacy_policy, privacy_version, privacy_template, privacy_updated_at, terms_conditions,
  plan, status, trial_ends_at, created_at`;

const settingsFields = {
  name: z.string().trim().min(1).max(255),
  short_name: optStr(50), legal_name: optStr(255), tax_id: optStr(50),
  phone: optStr(50), email: z.email().max(150).nullish(), website: optStr(255),
  address_line1: optStr(255), address_line2: optStr(255), city: optStr(100), state: optStr(100), postal_code: optStr(20),
  country_code: z.string().trim().length(2).toUpperCase().optional(),
  facebook_url: optStr(255), instagram_url: optStr(255), tiktok_url: optStr(255),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  timezone: z.string().trim().max(50).refine((tz) => { try { Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; } }, 'Zona horaria inválida').optional(),
  language: z.enum(['es', 'en']).optional(),
  color_primary: hex.optional(), color_secondary: hex.optional(), color_accent: hex.optional(),
  // null = automático / por defecto
  color_bg: hex.nullable().optional(), color_text: hex.nullable().optional(), color_nav: hex.nullable().optional(), color_nav_text: hex.nullable().optional(),
  booking_cancel_hours: z.coerce.number().int().min(0).max(168).optional(),
  booking_window_days: z.coerce.number().int().min(1).max(180).optional(),
  require_membership_to_book: z.boolean().optional(),
  feature_ranks: z.boolean().optional(),
  self_registration: z.enum(['closed', 'approval', 'open']).optional(),
  privacy_policy: z.string().max(100000).nullish(),
  privacy_version: optStr(10),
  privacy_template: optStr(30),
  terms_conditions: z.string().max(100000).nullish(),
};

dojo.get('/', async (req, res) => {
  const cols = hasRole(req, 'admin') ? ADMIN_COLS : PUBLIC_COLS;
  res.json({ status: 'success', data: await req.tdb.one(`SELECT ${cols} FROM dojos WHERE id = :dojoId`) });
});

/** '1.0' → '1.1' · '2' → '2.1' · vacío → '1.0' */
function nextVersion(v) {
  const m = /^(\d+)(?:\.(\d+))?$/.exec(String(v || '').trim());
  if (!m) return '1.0';
  return `${m[1]}.${Number(m[2] || 0) + 1}`.slice(0, 10);
}

dojo.patch('/', requireRole('admin'), validate({
  body: z.object({
    ...Object.fromEntries(Object.entries(settingsFields).map(([k, v]) => [k, v.optional()])),
    // true = corrección menor del aviso: no sube la versión ni pide aceptarlo de nuevo
    privacy_minor_change: z.boolean().optional(),
  }).refine((o) => Object.keys(o).length > 0, 'Nada que actualizar'),
}), async (req, res) => {
  const { privacy_minor_change: minor, ...body } = req.valid.body;
  // No se publica un aviso con datos sin llenar de la plantilla
  const marks = legalTemplates.pendingMarks(body.privacy_policy);
  if (marks.length) {
    throw new AppError(400, 'PRIVACY_INCOMPLETE',
      `Completa o borra lo marcado antes de publicar el aviso: ${[...new Set(marks)].slice(0, 5).join(', ')}`);
  }
  const before = await req.tdb.one(`SELECT ${ADMIN_COLS} FROM dojos WHERE id = :dojoId`);
  // Aviso de privacidad: si cambia el texto se publica como versión nueva (y se pedirá aceptarlo otra vez)
  let publish = false;
  if (body.privacy_policy !== undefined && (body.privacy_policy || '').trim() !== (before.privacy_policy || '').trim()) {
    const hasText = !!(body.privacy_policy || '').trim();
    const manual = body.privacy_version !== undefined && (body.privacy_version || '') !== (before.privacy_version || '');
    if (hasText && !manual && !minor) {
      body.privacy_version = before.privacy_policy?.trim() ? nextVersion(before.privacy_version) : (before.privacy_version || '1.0');
    }
    publish = hasText && (!minor || !before.privacy_updated_at);
  } else if (body.privacy_version !== undefined && (body.privacy_version || '') !== (before.privacy_version || '')) {
    publish = true; // subió la versión a mano sin cambiar el texto
  }
  const set = buildSet(body, Object.fromEntries(Object.keys(settingsFields).map((k) => [k, k])));
  await req.tdb.query(`UPDATE dojos SET ${set.sql}${publish ? ', privacy_updated_at = NOW()' : ''} WHERE id = :dojoId`, set.params);
  const after = await req.tdb.one(`SELECT ${ADMIN_COLS} FROM dojos WHERE id = :dojoId`);
  const changed = Object.keys(body).filter((k) => !['privacy_policy', 'terms_conditions'].includes(k));
  await auditReq(req, req.tdb.executor, { action: 'update', entity: 'dojo', entityId: req.auth.dojoId,
    before: Object.fromEntries(changed.map((k) => [k, before[k]])), after: Object.fromEntries(changed.map((k) => [k, after[k]])) });
  res.json({ status: 'success', data: after });
});

// Aviso de privacidad: plantillas por país y quiénes ya aceptaron la versión vigente

dojo.get('/legal/templates', requireRole('admin'), async (req, res) => {
  const d = await req.tdb.one('SELECT country_code, language FROM dojos WHERE id = :dojoId');
  res.json({ status: 'success', data: legalTemplates.listTemplates(d) });
});

dojo.post('/legal/templates/:key/render', requireRole('admin'),
  validate({ params: z.object({ key: z.string().max(30) }) }), async (req, res) => {
    const d = await req.tdb.one(`SELECT name, legal_name, email, phone, website, address_line1, address_line2, city, state,
                                        postal_code, country_code, timezone FROM dojos WHERE id = :dojoId`);
    const owner = await req.tdb.one(
      `SELECT CONCAT_WS(' ', p.first_name, p.last_name) AS name FROM dojo_member_roles r
         JOIN user_profiles p ON p.user_id = r.user_id
        WHERE r.dojo_id = :dojoId AND r.role = 'owner' ORDER BY r.user_id LIMIT 1`);
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: d.timezone || 'UTC' }).format(new Date());
    const out = legalTemplates.renderTemplate(req.valid.params.key, d, { ownerName: owner?.name, today });
    if (!out) throw notFound('Plantilla no encontrada');
    res.json({ status: 'success', data: { ...out, pending: legalTemplates.pendingMarks(out.body) } });
  });

dojo.get('/legal/stats', requireRole('admin'), async (req, res) => {
  res.json({ status: 'success', data: await consentsSvc.dojoStats(req.auth.dojoId) });
});

dojo.get('/legal/members/:userId', requireRole('admin', 'instructor'),
  validate({ params: z.object({ userId: id }) }), async (req, res) => {
    res.json({ status: 'success', data: await consentsSvc.historyFor(req.auth.dojoId, req.valid.params.userId) });
  });

// Cobro. PayPal y Mercado Pago guardan credenciales de prueba y reales por separado
// (columnas <prov>_test_* y <prov>_live_*); el "modo" solo elige cuáles se usan.
const SLOTS = ['test', 'live'];
const PP_PLAIN = ['client_id', 'webhook_id'];
const MP_PLAIN = ['public_key'];
const SECRET_COLS = Object.fromEntries(SLOTS.flatMap((k) => [
  [`paypal_${k}_secret`, `paypal_${k}_secret_enc`],
  [`mp_${k}_access_token`, `mp_${k}_access_token_enc`],
  [`mp_${k}_webhook_secret`, `mp_${k}_webhook_secret_enc`],
]));
const PAY_COLS = [
  'paypal_enabled', 'paypal_mode', 'paypal_fee_percent', 'paypal_fee_fixed',
  'mp_enabled', 'mp_mode', 'mp_fee_percent', 'mp_fee_fixed',
  ...SLOTS.flatMap((k) => [...PP_PLAIN.map((c) => `paypal_${k}_${c}`), ...MP_PLAIN.map((c) => `mp_${k}_${c}`)]),
  ...Object.entries(SECRET_COLS).map(([k, col]) => `(\`${col}\` IS NOT NULL) AS ${k}_set`),
  'accepts_cash', 'accepts_transfer', 'transfer_instructions', 'late_fee_amount', 'late_fee_grace_days',
  'auto_charges', 'payment_reminders',
].join(', ');

async function paymentSettings(req) {
  await req.tdb.query('INSERT IGNORE INTO dojo_payment_settings (dojo_id) VALUES (:dojoId)');
  const row = await req.tdb.one(`SELECT ${PAY_COLS} FROM dojo_payment_settings WHERE dojo_id = :dojoId`);
  const urls = (p) => Object.fromEntries(SLOTS.map((k) => [k, online.webhookUrl(p, req.auth.dojoId, k)]));
  return {
    ...row,
    encryption_available: cipher.hasKey(),
    webhook_urls: { paypal: urls('paypal'), mercadopago: urls('mercadopago') },
  };
}

dojo.get('/payment-settings', requireRole('admin'), async (req, res) => {
  res.json({ status: 'success', data: await paymentSettings(req) });
});

const txt = (n) => z.string().trim().max(n).nullish();
const credFields = Object.fromEntries(SLOTS.flatMap((k) => [
  [`paypal_${k}_client_id`, txt(255)], [`paypal_${k}_secret`, txt(500)], [`paypal_${k}_webhook_id`, txt(100)],
  [`mp_${k}_public_key`, txt(255)], [`mp_${k}_access_token`, txt(500)], [`mp_${k}_webhook_secret`, txt(500)],
]));
const PLAIN_MAP = Object.fromEntries(SLOTS.flatMap((k) => [
  ...PP_PLAIN.map((c) => [`paypal_${k}_${c}`, `paypal_${k}_${c}`]), ...MP_PLAIN.map((c) => [`mp_${k}_${c}`, `mp_${k}_${c}`]),
]));

dojo.patch('/payment-settings', requireRole('admin'), validate({
  body: z.object({
    accepts_cash: z.boolean().optional(), accepts_transfer: z.boolean().optional(),
    transfer_instructions: z.string().trim().max(2000).nullish(),
    late_fee_amount: z.coerce.number().min(0).max(1000000).nullish(),
    late_fee_grace_days: z.coerce.number().int().min(0).max(60).nullish(),
    auto_charges: z.boolean().optional(), payment_reminders: z.boolean().optional(),
    paypal_enabled: z.boolean().optional(), paypal_mode: z.enum(['sandbox', 'live']).optional(),
    paypal_fee_percent: z.coerce.number().min(0).max(20).nullish(), paypal_fee_fixed: z.coerce.number().min(0).max(1000).nullish(),
    mp_enabled: z.boolean().optional(), mp_mode: z.enum(['test', 'live']).optional(),
    mp_fee_percent: z.coerce.number().min(0).max(20).nullish(), mp_fee_fixed: z.coerce.number().min(0).max(1000).nullish(),
    ...credFields,
  }).refine((o) => Object.keys(o).length > 0, 'Nada que actualizar'),
}), async (req, res) => {
  const set = buildSet(req.valid.body, { accepts_cash: 'accepts_cash', accepts_transfer: 'accepts_transfer',
    transfer_instructions: 'transfer_instructions', late_fee_amount: 'late_fee_amount', late_fee_grace_days: 'late_fee_grace_days',
    auto_charges: 'auto_charges', payment_reminders: 'payment_reminders',
    paypal_enabled: 'paypal_enabled', paypal_mode: 'paypal_mode', paypal_fee_percent: 'paypal_fee_percent', paypal_fee_fixed: 'paypal_fee_fixed',
    mp_enabled: 'mp_enabled', mp_mode: 'mp_mode', mp_fee_percent: 'mp_fee_percent', mp_fee_fixed: 'mp_fee_fixed',
    ...PLAIN_MAP });
  const b = req.valid.body;
  // Llaves secretas: solo se escriben (cifradas), nunca se devuelven. Vacío = conservar la actual.
  const wantsSecret = Object.keys(SECRET_COLS).some((k) => b[k]);
  if ((wantsSecret || b.paypal_enabled || b.mp_enabled) && !cipher.hasKey()) {
    throw new AppError(409, 'NO_ENCRYPTION_KEY', 'Falta BACKUP_ENCRYPTION_KEY en el servidor: corre ./deploy.sh config y ./deploy.sh up');
  }

  // No se puede dejar activo un método sin las credenciales del ambiente elegido (se revisa ANTES de guardar)
  const cur = await paymentSettings(req);
  const merged = { ...cur };
  for (const [k, v] of Object.entries(b)) if (!(k in SECRET_COLS)) merged[k] = v;
  for (const k of Object.keys(SECRET_COLS)) if (b[k]) merged[`${k}_set`] = 1;
  const slotOf = (m) => (m === 'live' ? 'live' : 'test');
  const envName = (k) => (k === 'live' ? 'reales' : 'de prueba');
  const pk = slotOf(merged.paypal_mode);
  if (merged.paypal_enabled && !(merged[`paypal_${pk}_client_id`] && merged[`paypal_${pk}_secret_set`])) {
    throw badRequest(`Para activar PayPal llena el Client ID y el Secret ${envName(pk)}`);
  }
  const mk = slotOf(merged.mp_mode);
  if (merged.mp_enabled && !merged[`mp_${mk}_access_token_set`]) {
    throw badRequest(`Para activar Mercado Pago llena el Access Token ${envName(mk)}`);
  }

  for (const [k, col] of Object.entries(SECRET_COLS)) {
    if (!b[k]) continue;
    set.sql = [set.sql, `\`${col}\` = :set_${k}`].filter(Boolean).join(', ');
    set.params[`set_${k}`] = cipher.encryptText(b[k]);
  }
  if (!set.sql) throw badRequest('Nada que actualizar');
  await req.tdb.query(`UPDATE dojo_payment_settings SET ${set.sql} WHERE dojo_id = :dojoId`, set.params);
  const logged = { ...b };
  for (const k of Object.keys(SECRET_COLS)) if (logged[k]) logged[k] = '(cambiada)';
  await auditReq(req, req.tdb.executor, { action: 'update', entity: 'payment_settings', entityId: req.auth.dojoId, after: logged });
  res.json({ status: 'success', data: await paymentSettings(req) });
});

// Probar las credenciales de un ambiente (las del formulario o, si vienen vacías, las guardadas)
dojo.post('/payment-settings/test/:provider', requireRole('admin'), validate({
  params: z.object({ provider: z.enum(['paypal', 'mercadopago']) }),
  body: z.object({
    mode: z.enum(['test', 'live']).optional(),
    client_id: txt(255), secret: txt(500), access_token: txt(500),
  }),
}), async (req, res) => {
  res.json({ status: 'success', data: await online.testProvider(req.auth.dojoId, req.valid.params.provider, req.valid.body) });
});

// Instrucciones de pago visibles para alumnos
dojo.get('/payment-methods', async (req, res) => {
  const row = await req.tdb.one(
    `SELECT paypal_enabled, accepts_cash, accepts_transfer, transfer_instructions FROM dojo_payment_settings WHERE dojo_id = :dojoId`);
  res.json({ status: 'success', data: row ?? { paypal_enabled: 0, accepts_cash: 1, accepts_transfer: 1, transfer_instructions: null } });
});

// Plan de BudoDesk del dojo: límites y uso (para avisos en la app)
dojo.get('/subscription', async (req, res) => {
  res.json({ status: 'success', data: await subscription.summary(req.auth.dojoId) });
});

// Sedes
dojo.get('/locations', async (req, res) => {
  res.json({ status: 'success', data: await req.tdb.query('SELECT id, name, address, active FROM dojo_locations WHERE dojo_id = :dojoId ORDER BY active DESC, name') });
});
// ---------------------------------------------------------------------------
// Seguridad: el dojo puede acortar las sesiones de la plataforma (nunca alargarlas)
// ---------------------------------------------------------------------------
const sessionPolicy = require('../../services/sessionPolicy');
const optMins = z.coerce.number().int().positive().max(366 * 24 * 60).nullable();
const optPair = z.object({ max_min: optMins, idle_min: optMins });

async function securityView(req) {
  const platform = await sessionPolicy.getPlatform();
  const own = await sessionPolicy.getDojo(req.auth.dojoId, req.tdb.executor);
  const eff = sessionPolicy.combine(platform, own);
  const act = await req.tdb.one(
    `SELECT COUNT(*) AS n FROM auth_sessions s JOIN users u ON u.id = s.user_id
      WHERE s.dojo_id = :dojoId AND s.revoked_at IS NULL AND s.expires_at > NOW() AND u.is_superadmin = 0`);
  return {
    platform: { student: platform.student, staff: platform.staff, web_min: platform.web_min },
    dojo: own,
    effective: { student: eff.student, staff: eff.staff, web_min: eff.web_min },
    bounds: { student: sessionPolicy.BOUNDS.student, staff: sessionPolicy.BOUNDS.staff, web_min: sessionPolicy.BOUNDS.web_min },
    active_sessions: Number(act.n),
  };
}

dojo.get('/security', requireRole('admin'), async (req, res) => {
  res.json({ status: 'success', data: await securityView(req) });
});

dojo.put('/security', requireRole('admin'), validate({
  body: z.object({ student: optPair, staff: optPair, web_min: optMins }),
}), async (req, res) => {
  const before = await sessionPolicy.getDojo(req.auth.dojoId, req.tdb.executor);
  const after = await sessionPolicy.setDojo(req.auth.dojoId, req.valid.body);
  await auditReq(req, req.tdb.executor, { action: 'update', entity: 'session_policy', entityId: req.auth.dojoId, before, after });
  res.json({ status: 'success', data: await securityView(req) });
});

// Cierra las sesiones abiertas en este dojo (menos la tuya). El superadmin no se ve afectado.
dojo.post('/security/revoke-sessions', requireRole('admin'), async (req, res) => {
  const r = await req.tdb.query(
    `UPDATE auth_sessions s JOIN users u ON u.id = s.user_id SET s.revoked_at = NOW()
      WHERE s.dojo_id = :dojoId AND s.revoked_at IS NULL AND s.id <> :sid AND u.is_superadmin = 0`,
    { sid: req.auth.sessionId });
  await auditReq(req, req.tdb.executor, { action: 'revoke_all', entity: 'auth_sessions', entityId: req.auth.dojoId, after: { closed: r.affectedRows } });
  res.json({ status: 'success', data: { closed: r.affectedRows } });
});

dojo.post('/locations', requireRole('admin'), validate({ body: z.object({ name: z.string().trim().min(1).max(120), address: optStr(255) }) }), async (req, res) => {
  await assertLocations(req.auth.dojoId);
  const r = await req.tdb.query('INSERT INTO dojo_locations (dojo_id, name, address) VALUES (:dojoId, :name, :address)',
    { name: req.valid.body.name, address: req.valid.body.address ?? null });
  res.status(201).json({ status: 'success', data: { id: r.insertId, ...req.valid.body, active: 1 } });
});
dojo.patch('/locations/:id', requireRole('admin'), validate({
  params: z.object({ id }),
  body: z.object({ name: z.string().trim().min(1).max(120).optional(), address: optStr(255), active: z.boolean().optional() })
    .refine((o) => Object.keys(o).length > 0, 'Nada que actualizar'),
}), async (req, res) => {
  if (req.valid.body.active === true) {
    const loc = await req.tdb.one('SELECT active FROM dojo_locations WHERE dojo_id = :dojoId AND id = :id', { id: req.valid.params.id });
    if (loc && !loc.active) await assertLocations(req.auth.dojoId);
  }
  const set = buildSet(req.valid.body, { name: 'name', address: 'address', active: 'active' });
  const r = await req.tdb.query(`UPDATE dojo_locations SET ${set.sql} WHERE dojo_id = :dojoId AND id = :id`, { ...set.params, id: req.valid.params.id });
  if (r.affectedRows === 0) throw notFound('Sede no encontrada');
  res.json({ status: 'success' });
});

// Bitácora de auditoría
dojo.get('/audit-log', requireRole('admin'), validate({
  query: z.object({ entity: z.string().max(50).optional(), entity_id: z.string().max(50).optional(), limit: z.coerce.number().int().min(1).max(200).default(50) }),
}), async (req, res) => {
  const q = req.valid.query;
  // Lo que hace la plataforma con el dojo (alta, aprobación de la solicitud, plan, estado, fin de
  // prueba) es administración de BudoDesk: solo lo ve el superadmin. Incluye los registros de antes
  // de 'platform_dojo' (entity 'dojo' con create/expire, o update con plan/estado/prueba).
  const PLATFORM = `(a.entity IN ('platform_dojo','dojo_signup')
      OR (a.entity = 'dojo' AND a.action IN ('create','expire'))
      OR (a.entity = 'dojo' AND a.action = 'update'
          AND JSON_CONTAINS_PATH(a.after_data, 'one', '$.plan', '$.status', '$.trial_ends_at')))`;
  const rows = await req.tdb.query(
    `SELECT a.id, a.action, a.entity, a.entity_id, a.before_data, a.after_data, a.created_at,
            CONCAT_WS(' ', p.first_name, p.last_name) AS user_name, ${PLATFORM} AS platform
       FROM audit_log a LEFT JOIN user_profiles p ON p.user_id = a.user_id
      WHERE a.dojo_id = :dojoId ${req.auth.isSuperadmin ? '' : `AND NOT ${PLATFORM}`}
            ${q.entity ? 'AND a.entity = :entity' : ''} ${q.entity_id ? 'AND a.entity_id = :eid' : ''}
      ORDER BY a.id DESC LIMIT :limit`, { entity: q.entity, eid: q.entity_id, limit: q.limit });
  res.json({ status: 'success', data: rows.map((r) => ({ ...r, platform: !!r.platform })) });
});

// ===========================================================================
// Subidas (imágenes)
// ===========================================================================
const IMAGE_TYPES = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => cb(IMAGE_TYPES[file.mimetype] ? null : badRequest('Solo se permiten imágenes PNG, JPG o WEBP'), !!IMAGE_TYPES[file.mimetype]),
});

// Verifica la firma real del archivo (no confiar en el mimetype del cliente)
function sniff(buf) {
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (buf.length > 12 && buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return '.webp';
  return null;
}

function saveImage(file, subdir) {
  if (!file) throw badRequest('Falta el archivo (campo "file")');
  const ext = sniff(file.buffer);
  if (!ext) throw badRequest('El archivo no es una imagen válida');
  const dir = path.join(env.UPLOAD_DIR, subdir);
  fs.mkdirSync(dir, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  fs.writeFileSync(path.join(dir, name), file.buffer);
  return `/uploads/${subdir}/${name}`;
}

const uploads = express.Router();
uploads.use(authenticate, requireDojo);

uploads.post('/logo', requireRole('admin'), upload.single('file'), async (req, res) => {
  const url = saveImage(req.file, `dojos/${req.auth.dojoId}`);
  await req.tdb.query('UPDATE dojos SET logo_url = :url WHERE id = :dojoId', { url });
  await auditReq(req, req.tdb.executor, { action: 'upload_logo', entity: 'dojo', entityId: req.auth.dojoId, after: { url } });
  res.status(201).json({ status: 'success', data: { url } });
});

// Foto de perfil: la propia, la de un menor a cargo, o (staff) la de cualquier miembro
uploads.post('/avatar', upload.single('file'), async (req, res) => {
  const uid = await actingUser(req, req.query.user_id, { staffRoles: ['admin', 'staff'] });
  const url = saveImage(req.file, `avatars/${uid}`);
  await pool.query('UPDATE user_profiles SET photo_url = :url WHERE user_id = :uid', { url, uid });
  res.status(201).json({ status: 'success', data: { url } });
});

module.exports = { dojo, uploads, upload, saveImage };
