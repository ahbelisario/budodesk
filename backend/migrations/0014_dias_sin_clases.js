/**
 * 0014 · Días sin clases (feriados, vacaciones, cierres)
 *
 * El dojo registra días o rangos sin clases (Ajustes → Clases). Las clases de esos días
 * quedan canceladas con el nombre como motivo; class_sessions.closure_id recuerda cuál
 * día las canceló para poder reactivarlas si se quita.
 */
exports.up = async (db, h) => {
  await db.query(`CREATE TABLE IF NOT EXISTS dojo_closures (
    id           INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    dojo_id      INT UNSIGNED NOT NULL,
    name         VARCHAR(120) NOT NULL,
    starts_on    DATE NOT NULL,
    ends_on      DATE NOT NULL,
    location_id  INT UNSIGNED NULL COMMENT 'NULL = todas las sedes',
    created_by   INT UNSIGNED NULL,
    created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_cl_dojo (dojo_id, starts_on, ends_on),
    CONSTRAINT fk_cl_dojo FOREIGN KEY (dojo_id) REFERENCES dojos(id) ON DELETE CASCADE,
    CONSTRAINT fk_cl_loc FOREIGN KEY (dojo_id, location_id) REFERENCES dojo_locations(dojo_id, id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  await h.addColumnIfMissing('class_sessions', 'closure_id',
    "INT UNSIGNED NULL COMMENT 'día sin clases que la canceló' AFTER `cancel_reason`");
};
