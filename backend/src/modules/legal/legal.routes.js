/**
 * /api/v2/legal — documentos legales públicos de BudoDesk (página /privacidad)
 */
const express = require('express');
const { z } = require('zod');
const { validate } = require('../../middleware/validate');
const { platformDocs } = require('./platform');

const legal = express.Router();

legal.get('/platform', validate({ query: z.object({ lang: z.enum(['es', 'en']).optional() }) }), (req, res) => {
  res.json({ status: 'success', data: platformDocs(req.valid.query.lang ?? 'es') });
});

module.exports = legal;
