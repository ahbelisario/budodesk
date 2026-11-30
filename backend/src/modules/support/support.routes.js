/**
 * /api/v2/support — casos de soporte desde el dojo (dueño, admin, staff, instructor)
 */
const express = require('express');
const { z } = require('zod');
const { authenticate, requireDojo, requireRole } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const { upload, saveImage } = require('../dojo/dojo.routes');
const svc = require('./support.service');

const support = express.Router();
support.use(authenticate, requireDojo, requireRole('admin', 'staff', 'instructor'));

const id = z.coerce.number().int().positive();
const attachment = z.string().trim().max(500).regex(/^\/uploads\/support\//, 'Adjunto inválido').nullish();
const ok = (res, data, status = 200) => res.status(status).json({ status: 'success', data });

support.get('/tickets', validate({ query: z.object({ status: z.enum(['active', 'all', ...svc.STATUSES]).optional() }) }),
  async (req, res) => ok(res, await svc.listForDojo(req.auth, req.valid.query)));

support.post('/tickets', validate({
  body: z.object({
    category: z.enum(svc.CATEGORIES).default('problem'),
    subject: z.string().trim().min(3, 'Escribe un asunto').max(160),
    body: z.string().trim().min(10, 'Cuéntanos un poco más del problema').max(8000),
    attachment_url: attachment,
    context: z.object({
      app_version: z.string().max(20).optional(), platform: z.string().max(20).optional(),
      path: z.string().max(200).optional(), user_agent: z.string().max(300).optional(),
    }).optional(),
  }),
}), async (req, res) => ok(res, await svc.create(req.auth, req.valid.body), 201));

support.get('/tickets/:id', validate({ params: z.object({ id }) }),
  async (req, res) => ok(res, await svc.detailForDojo(req.auth, req.valid.params.id)));

support.post('/tickets/:id/messages', validate({
  params: z.object({ id }),
  body: z.object({ body: z.string().trim().min(1).max(8000), attachment_url: attachment }),
}), async (req, res) => ok(res, await svc.replyFromDojo(req.auth, req.valid.params.id, req.valid.body), 201));

support.post('/tickets/:id/resolve', validate({ params: z.object({ id }) }),
  async (req, res) => ok(res, await svc.resolveFromDojo(req.auth, req.valid.params.id)));

// Captura de pantalla para adjuntar a un caso
support.post('/attachments', upload.single('file'), async (req, res) => {
  ok(res, { url: saveImage(req.file, `support/${req.auth.dojoId}`) }, 201);
});

module.exports = support;
