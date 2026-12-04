/**
 * 0013 · Política de sesiones
 *
 * - platform_settings.session_policy: duración máxima e inactividad por tipo de cuenta
 *   (Plataforma → Seguridad). NULL = valores por omisión.
 * - dojos.session_policy: el dojo puede acortarlas para su gente (Ajustes → Seguridad).
 * - auth_sessions.started_at: cuándo se inició sesión (se hereda en cada renovación) para
 *   la duración máxima; remember: "Mantener la sesión iniciada" en web.
 */
exports.up = async (db, h) => {
  await h.addColumnIfMissing('platform_settings', 'session_policy',
    "JSON NULL COMMENT 'duración e inactividad de sesiones (minutos)'");
  await h.addColumnIfMissing('dojos', 'session_policy',
    "JSON NULL COMMENT 'el dojo puede acortar las sesiones de la plataforma'");
  await h.addColumnIfMissing('auth_sessions', 'started_at',
    "DATETIME NULL COMMENT 'inicio de sesión de la familia (duración máxima)' AFTER `family_id`");
  await h.addColumnIfMissing('auth_sessions', 'remember',
    "TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'mantener la sesión iniciada' AFTER `started_at`");
  // Las sesiones ya abiertas cuentan desde hoy (no se cierran de golpe al desplegar)
  await db.query('UPDATE auth_sessions SET started_at = NOW() WHERE started_at IS NULL');
};
