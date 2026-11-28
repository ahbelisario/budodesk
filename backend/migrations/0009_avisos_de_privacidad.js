/**
 * 0009 · Avisos de privacidad
 *
 *  - user_consents.document gana 'dpa' (acuerdo de tratamiento de datos que acepta el dueño de un dojo)
 *    y 'sensitive_data' (autorización expresa para datos de salud: tipo de sangre, notas médicas)
 *  - dojo_signups.legal_version: versión de los documentos de BudoDesk que aceptó al registrarse;
 *    al aprobar la solicitud se copia a user_consents del dueño (con la IP y fecha de la solicitud)
 *  - dojos.privacy_template: plantilla de la que partió su aviso (mx-lfpdppp, eu-gdpr, us…)
 *  - dojos.privacy_updated_at: cuándo se publicó la versión vigente del aviso
 */
exports.up = async (db, h) => {
  const [[col]] = await db.query(
    `SELECT COLUMN_TYPE AS t FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_consents' AND COLUMN_NAME = 'document'`);
  if (!String(col.t).includes("'sensitive_data'")) {
    await db.query(`ALTER TABLE \`user_consents\` MODIFY \`document\`
      ENUM('privacy_notice','terms','minor_consent','image_rights','dpa','sensitive_data') NOT NULL`);
  }
  await h.addColumnIfMissing('dojo_signups', 'legal_version',
    "VARCHAR(10) NULL COMMENT 'versión de aviso/términos/DPA de BudoDesk aceptada' AFTER `message`");
  await h.addColumnIfMissing('dojos', 'privacy_template',
    "VARCHAR(30) NULL COMMENT 'plantilla de la que partió el aviso' AFTER `privacy_version`");
  await h.addColumnIfMissing('dojos', 'privacy_updated_at',
    "DATETIME NULL COMMENT 'publicación de la versión vigente del aviso' AFTER `privacy_template`");
  // Para buscar rápido "¿ya aceptó esta versión?"
  const [idx] = await db.query(
    `SELECT 1 FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_consents' AND INDEX_NAME = 'idx_uc_lookup'`);
  if (!idx.length) {
    await db.query('ALTER TABLE `user_consents` ADD KEY `idx_uc_lookup` (`user_id`,`dojo_id`,`document`,`version`)');
  }
};
