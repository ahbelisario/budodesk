/**
 * /api/v2/platform — panel de la plataforma (solo superadmin)
 *
 *   GET    /dojos                 lista con métricas
 *   POST   /dojos                 alta de dojo (+ dueño, + copiar configuración)
 *   PATCH  /dojos/:id             nombre, plan, estado, fin de prueba
 *   DELETE /dojos/:id             elimina el dojo y sus datos (solo cancelados; body { confirm_slug })
 *   GET    /plans                 planes de BudoDesk (Básico, Pro) con sus límites
 *   PUT    /plans/:code           nombre y límites de un plan
 *   GET    /rank-templates        plantillas de grados (todas, también las desactivadas)
 *   POST   /rank-templates        nueva plantilla
 *   PUT    /rank-templates/:key   editar (datos, programas y grados, activa)
 *   DELETE /rank-templates/:key   borrar (solo las creadas aquí; las precargadas se desactivan)
 *   POST   /rank-templates/:key/restore  volver una precargada a su versión original
 *   GET    /security/password-policy  reglas de contraseña de toda la plataforma
 *   PUT    /security/password-policy
 *   GET    /security/session-policy   duración e inactividad de sesiones
 *   PUT    /security/session-policy
 *   POST   /security/revoke-sessions  cierra todas las sesiones (menos la tuya)
 *   GET    /monitoring            ajustes, estado y alertas (?status=open|resolved|all)
 *   PUT    /monitoring/settings   correos de alerta, push, latido, umbral de disco
 *   POST   /monitoring/test       manda una alerta de prueba
 *   POST   /monitoring/alerts/:id/resolve
 *   GET    /signups               solicitudes de registro (?status=pending|approved|rejected|all) + ajustes
 *   PUT    /signups/settings      aceptar registros, días de prueba
 *   POST   /signups/:id/approve   crea el dojo en prueba y avisa al dueño
 *   POST   /signups/:id/reject    rechaza (aviso opcional)
 *   GET    /backups               ajustes + listado
 *   PUT    /backups/settings      ajustes de respaldos y S3
 *   POST   /backups/run           respaldar ahora
 *   POST   /backups/s3/test       probar conexión S3 (con lo que está en el formulario)
 *   POST   /backups/:id/link      enlace de descarga (5 min)
 *   GET    /backups/download      descarga con el enlace (sin sesión: el token autoriza)
 */
const express = require('express');
const { z } = require('zod');
const { authenticate } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { forbidden } = require('../../utils/errors');
const { audit } = require('../../utils/audit');
const dojos = require('./dojos.service');
const backups = require('./backups.service');
const signups = require('../signup/signup.service');
const monitor = require('./monitor.service');
const rankTemplates = require('../ranks/templates.service');

const router = express.Router();
const id = z.coerce.number().int().positive();
const optStr = (n) => z.string().trim().max(n).nullish();
const PLANS = ['trial', 'basic', 'pro'];
const STATUSES = ['trial', 'active', 'expired', 'suspended', 'cancelled'];

// --- Descarga (antes de exigir sesión: el navegador abre el enlace directo) ---
router.get('/backups/download', async (req, res) => {
  const claims = backups.verifyLink(String(req.query.token || ''));
  const file = await backups.openDownload(claims);
  await audit(require('../../db/pool').pool, {
    userId: null, action: 'download', entity: 'backup', entityId: claims.id, ip: req.ip, after: { source: claims.src },
  });
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
  if (file.size) res.setHeader('Content-Length', String(file.size));
  res.setHeader('Cache-Control', 'no-store');
  file.stream.on('error', () => res.destroy());
  file.stream.pipe(res);
});

router.use(authenticate, (req, _res, next) => (req.auth.isSuperadmin ? next() : next(forbidden('Solo para el administrador de la plataforma'))));

// ===========================================================================
// Dojos
// ===========================================================================
router.get('/dojos', async (req, res) => {
  res.json({ status: 'success', data: await dojos.listDojos(req.auth.userId) });
});

const createSchema = z.object({
  name: z.string().trim().min(2).max(255),
  short_name: optStr(50),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/,
    'Subdominio: 3 a 40 letras minúsculas, números o guiones (sin guion al inicio o al final)'),
  timezone: z.string().trim().min(3).max(50).default('America/Mexico_City'),
  currency: z.string().trim().toUpperCase().length(3).default('MXN'),
  language: z.enum(['es', 'en']).default('es'),
  country_code: z.string().trim().toUpperCase().length(2).default('MX'),
  plan: z.enum(PLANS).default('trial'),
  status: z.enum(['trial', 'active']).default('trial'),
  trial_ends_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  owner_email: z.string().trim().toLowerCase().email('Correo del dueño no válido'),
  owner_first_name: z.string().trim().min(1).max(100),
  owner_last_name: optStr(100),
  copy_from_dojo_id: id.nullish(),
  send_owner_email: z.boolean().default(true),
}).refine((b) => { try { new Intl.DateTimeFormat('en', { timeZone: b.timezone }); return true; } catch { return false; } },
  { message: 'Zona horaria no válida', path: ['timezone'] });

router.post('/dojos', validate({ body: createSchema }), async (req, res) => {
  const b = { ...req.valid.body };
  if (b.status === 'trial' && !b.trial_ends_at) {
    b.trial_ends_at = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  }
  res.status(201).json({ status: 'success', data: await dojos.createDojo(b, req.auth.userId, req.ip) });
});

const updateSchema = z.object({
  name: z.string().trim().min(2).max(255).optional(),
  short_name: optStr(50),
  plan: z.enum(PLANS).optional(),
  status: z.enum(STATUSES).optional(),
  trial_ends_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
  // Excepciones del dojo: null = lo del plan; 0 = sin límite
  limit_students: z.number().int().min(0).max(100000).nullable().optional(),
  limit_locations: z.number().int().min(0).max(1000).nullable().optional(),
  limit_finance: z.boolean().nullable().optional(),
});

router.patch('/dojos/:id', validate({ params: z.object({ id }), body: updateSchema }), async (req, res) => {
  res.json({ status: 'success', data: await dojos.updateDojo(req.valid.params.id, req.valid.body, req.auth.userId, req.ip) });
});

router.delete('/dojos/:id', validate({ params: z.object({ id }), body: z.object({ confirm_slug: z.string().trim().max(60) }) }),
  async (req, res) => {
    res.json({ status: 'success', data: await dojos.deleteDojo(req.valid.params.id, req.valid.body, req.auth, req.ip) });
  });

// ===========================================================================
// Planes de BudoDesk
// ===========================================================================
const subscription = require('../../services/subscription');
router.get('/plans', async (_req, res) => {
  res.json({ status: 'success', data: await subscription.listPlans() });
});

router.put('/plans/:code', validate({
  params: z.object({ code: z.enum(subscription.PLAN_CODES) }),
  body: z.object({
    name: z.string().trim().min(1).max(60).optional(),
    max_students: z.number().int().min(1).max(100000).nullable().optional(), // null = sin límite
    max_locations: z.number().int().min(1).max(1000).nullable().optional(),
    finance: z.boolean().optional(),
  }),
}), async (req, res) => {
  const plan = await subscription.updatePlan(req.valid.params.code, req.valid.body, req.auth.userId);
  await audit(require('../../db/pool').pool, {
    userId: req.auth.userId, action: 'update', entity: 'saas_plan', entityId: req.valid.params.code, ip: req.ip, after: req.valid.body });
  res.json({ status: 'success', data: plan });
});

// ===========================================================================
// Seguridad: política de contraseñas
// ===========================================================================
const pwPolicy = require('../../services/passwordPolicy');
router.get('/security/password-policy', async (_req, res) => {
  res.json({ status: 'success', data: await pwPolicy.getPolicy() });
});
router.put('/security/password-policy', validate({
  body: z.object({
    min_length: z.coerce.number().int().min(8).max(64),
    require_upper: z.boolean(), require_lower: z.boolean(), require_number: z.boolean(), require_symbol: z.boolean(),
  }),
}), async (req, res) => {
  const before = await pwPolicy.getPolicy();
  const p = await pwPolicy.setPolicy(req.valid.body, req.auth.userId);
  await audit(require('../../db/pool').pool, { userId: req.auth.userId, action: 'update', entity: 'password_policy', ip: req.ip, before, after: p });
  res.json({ status: 'success', data: p });
});

// ===========================================================================
// Seguridad: sesiones (duración máxima e inactividad por tipo de cuenta)
// ===========================================================================
const sessionPolicy = require('../../services/sessionPolicy');
const mins = z.coerce.number().int().positive().max(366 * 24 * 60);
const pair = z.object({ max_min: mins, idle_min: mins });
router.get('/security/session-policy', async (_req, res) => {
  const [[act]] = await require('../../db/pool').pool.query(
    'SELECT COUNT(*) AS n FROM auth_sessions WHERE revoked_at IS NULL AND expires_at > NOW()');
  res.json({ status: 'success', data: { policy: await sessionPolicy.getPlatform(), bounds: sessionPolicy.BOUNDS, defaults: sessionPolicy.DEFAULT, active_sessions: Number(act.n) } });
});
router.put('/security/session-policy', validate({
  body: z.object({ student: pair, staff: pair, superadmin: pair, web_min: mins }),
}), async (req, res) => {
  const before = await sessionPolicy.getPlatform();
  const p = await sessionPolicy.setPlatform(req.valid.body, req.auth.userId);
  await audit(require('../../db/pool').pool, { userId: req.auth.userId, action: 'update', entity: 'session_policy', ip: req.ip, before, after: p });
  res.json({ status: 'success', data: p });
});
// Emergencia: cierra todas las sesiones de la plataforma menos la tuya
router.post('/security/revoke-sessions', async (req, res) => {
  const [r] = await require('../../db/pool').pool.query(
    'UPDATE auth_sessions SET revoked_at = NOW() WHERE revoked_at IS NULL AND id <> :sid', { sid: req.auth.sessionId });
  await audit(require('../../db/pool').pool, { userId: req.auth.userId, action: 'revoke_all', entity: 'auth_sessions', ip: req.ip, after: { closed: r.affectedRows } });
  res.json({ status: 'success', data: { closed: r.affectedRows } });
});

// ===========================================================================
// Plantillas de grados
// ===========================================================================
const tplKey = z.object({ key: z.string().trim().min(1).max(60) });
const auditTpl = (req, action, key, after) => audit(require('../../db/pool').pool, {
  userId: req.auth.userId, action, entity: 'rank_template', entityId: key, ip: req.ip, after });

router.get('/rank-templates', async (_req, res) => {
  res.json({ status: 'success', data: await rankTemplates.list() });
});
router.post('/rank-templates', async (req, res) => {
  const tpl = await rankTemplates.create(req.body, req.auth.userId);
  await auditTpl(req, 'create', tpl.key, { name: tpl.name });
  res.status(201).json({ status: 'success', data: tpl });
});
router.put('/rank-templates/:key', validate({ params: tplKey }), async (req, res) => {
  const tpl = await rankTemplates.update(req.valid.params.key, req.body, req.auth.userId);
  await auditTpl(req, 'update', tpl.key, { name: tpl.name, active: tpl.active });
  res.json({ status: 'success', data: tpl });
});
router.delete('/rank-templates/:key', validate({ params: tplKey }), async (req, res) => {
  await rankTemplates.remove(req.valid.params.key);
  await auditTpl(req, 'delete', req.valid.params.key);
  res.json({ status: 'success', data: { deleted: true } });
});
router.post('/rank-templates/:key/restore', validate({ params: tplKey }), async (req, res) => {
  const tpl = await rankTemplates.restore(req.valid.params.key, req.auth.userId);
  await auditTpl(req, 'restore', tpl.key);
  res.json({ status: 'success', data: tpl });
});

// ===========================================================================
// Monitoreo
// ===========================================================================
router.get('/monitoring', validate({ query: z.object({ status: z.enum(['open', 'resolved', 'all']).default('all') }) }), async (req, res) => {
  const [settings, status, alerts] = await Promise.all([
    monitor.getSettings(), monitor.status(), monitor.listAlerts({ status: req.valid.query.status })]);
  res.json({ status: 'success', data: { settings, status, alerts } });
});

router.put('/monitoring/settings', validate({
  body: z.object({
    alerts_emails: z.string().max(1000).optional(),
    alerts_push: z.boolean().optional(),
    heartbeat_url: z.string().trim().max(500).nullable().optional(),
    disk_alert_pct: z.coerce.number().int().min(1).max(50).optional(),
  }),
}), async (req, res) => {
  res.json({ status: 'success', data: await monitor.updateSettings(req.valid.body, req.auth.userId) });
});

router.post('/monitoring/test', async (req, res) => {
  res.json({ status: 'success', data: await monitor.sendTest(req.auth.userId) });
});

router.post('/monitoring/alerts/:id/resolve', validate({ params: z.object({ id }) }), async (req, res) => {
  await monitor.resolveById(req.valid.params.id, req.auth.userId);
  res.json({ status: 'success', data: { id: req.valid.params.id } });
});

// ===========================================================================
// Solicitudes de registro
// ===========================================================================
router.get('/signups', validate({ query: z.object({ status: z.enum(['pending', 'approved', 'rejected', 'all']).default('pending') }) }),
  async (req, res) => {
    const [settings, list] = await Promise.all([signups.platformSettings(), signups.listSignups(req.valid.query)]);
    const [[{ pending }]] = await require('../../db/pool').pool.query(
      "SELECT COUNT(*) AS pending FROM dojo_signups WHERE status = 'pending'");
    res.json({ status: 'success', data: { settings, pending, signups: list } });
  });

router.put('/signups/settings', validate({
  body: z.object({ signup_enabled: z.boolean().optional(), trial_days: z.coerce.number().int().min(1).max(365).optional() }),
}), async (req, res) => {
  res.json({ status: 'success', data: await signups.updateSettings(req.valid.body, req.auth.userId, req.ip) });
});

router.post('/signups/:id/approve', validate({
  params: z.object({ id }),
  body: z.object({
    name: z.string().trim().min(2).max(255).optional(),
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/,
      'Subdominio: 3 a 40 letras minúsculas, números o guiones (sin guion al inicio o al final)').optional(),
    trial_days: z.coerce.number().int().min(1).max(365).optional(),
    copy_from_dojo_id: id.nullish(),
    note: optStr(500),
  }),
}), async (req, res) => {
  res.status(201).json({ status: 'success', data: await signups.approve(req.valid.params.id, req.valid.body, req.auth.userId, req.ip) });
});

router.post('/signups/:id/reject', validate({
  params: z.object({ id }),
  body: z.object({ reason: optStr(500), notify: z.boolean().default(true) }),
}), async (req, res) => {
  res.json({ status: 'success', data: await signups.reject(req.valid.params.id, req.valid.body, req.auth.userId, req.ip) });
});

// ===========================================================================
// Respaldos
// ===========================================================================
router.get('/backups', async (_req, res) => {
  const s = await backups.getSettings();
  await backups.purgeGone(); // limpia los registros de respaldos que ya no existen en ningún lado
  const list = await backups.listBackups();
  res.json({
    status: 'success',
    data: { settings: backups.publicSettings(s), backups: list, summary: backups.summarize(list), running: backups.isRunning() },
  });
});

const settingsSchema = z.object({
  timezone: z.string().trim().min(3).max(50).optional(),
  backup_enabled: z.boolean().optional(),
  backup_frequency: z.enum(['daily', 'weekly']).optional(),
  backup_hour: z.coerce.number().int().min(0).max(23).optional(),
  backup_weekday: z.coerce.number().int().min(0).max(6).optional(),
  backup_keep: z.coerce.number().int().min(1, 'Mínimo 1').max(10, 'Máximo 10').optional(),
  s3_enabled: z.boolean().optional(),
  s3_endpoint: z.union([z.literal(''), z.string().trim().url('URL no válida (https://…)')]).nullish(),
  s3_region: optStr(50),
  s3_bucket: optStr(255),
  s3_prefix: optStr(255),
  s3_access_key: optStr(255),
  s3_secret: z.string().max(500).nullish(),
  s3_force_path_style: z.boolean().optional(),
  s3_keep: z.coerce.number().int().min(1, 'Mínimo 1').max(100, 'Máximo 100').optional(),
});

router.put('/backups/settings', validate({ body: settingsSchema }), async (req, res) => {
  const { s3_secret: secret, ...rest } = req.valid.body;
  const patch = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined));
  if (secret) patch.s3_secret = secret;
  const s = await backups.updateSettings(patch, req.auth.userId);
  await audit(require('../../db/pool').pool, {
    userId: req.auth.userId, action: 'update', entity: 'backup_settings', entityId: 1, ip: req.ip,
    after: { ...patch, s3_secret: secret ? '(cambiada)' : undefined },
  });
  res.json({ status: 'success', data: backups.publicSettings(s) });
});

router.post('/backups/run', async (req, res) => {
  const { backup, done } = await backups.startBackup({ trigger: 'manual', userId: req.auth.userId });
  done.catch(() => {});
  res.status(202).json({ status: 'success', data: backup });
});

router.post('/backups/s3/test', validate({ body: settingsSchema }), async (req, res) => {
  res.json({ status: 'success', data: await backups.testS3(req.valid.body) });
});

router.post('/backups/:id/link', validate({ params: z.object({ id }), body: z.object({ source: z.enum(['local', 's3']).default('local') }) }),
  async (req, res) => {
    const link = await backups.issueLink(req.valid.params.id, req.valid.body.source);
    await audit(require('../../db/pool').pool, {
      userId: req.auth.userId, action: 'download_link', entity: 'backup', entityId: req.valid.params.id, ip: req.ip,
      after: { source: req.valid.body.source },
    });
    res.json({ status: 'success', data: link });
  });

// --- Soporte: casos que abren los dojos ---
const support = require('../support/support.service');
router.get('/support/tickets', validate({
  query: z.object({ status: z.enum(['active', 'all', ...support.STATUSES]).optional(), dojo_id: id.optional(), q: z.string().trim().max(100).optional() }),
}), async (req, res) => res.json({ status: 'success', data: await support.listAll(req.valid.query) }));

router.get('/support/tickets/:id', validate({ params: z.object({ id }) }),
  async (req, res) => res.json({ status: 'success', data: await support.detailAll(req.valid.params.id) }));

router.post('/support/tickets/:id/messages', validate({
  params: z.object({ id }),
  body: z.object({ body: z.string().trim().min(1).max(8000), status: z.enum(support.STATUSES).optional() }),
}), async (req, res) => res.status(201).json({ status: 'success', data: await support.replyFromSupport(req.auth.userId, req.valid.params.id, req.valid.body) }));

router.patch('/support/tickets/:id', validate({ params: z.object({ id }), body: z.object({ status: z.enum(support.STATUSES) }) }),
  async (req, res) => res.json({ status: 'success', data: await support.setStatus(req.valid.params.id, req.valid.body.status) }));

module.exports = router;
