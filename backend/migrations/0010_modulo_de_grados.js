/**
 * 0010 · Módulo de grados y exámenes opcional
 *
 * dojos.feature_ranks: 1 = el dojo usa grados y exámenes (por omisión); 0 = se ocultan
 * (gimnasios, yoga…). Apagarlo no borra nada: al volver a encenderlo todo sigue ahí.
 */
exports.up = async (db, h) => {
  await h.addColumnIfMissing('dojos', 'feature_ranks',
    "TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'usa grados y exámenes' AFTER `require_membership_to_book`");
};
