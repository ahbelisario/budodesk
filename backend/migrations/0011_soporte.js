/**
 * 0011 · Casos de soporte
 *
 * El personal de un dojo (dueño, admin, staff, instructor) abre un caso; BudoDesk (superadmin)
 * lo atiende desde Plataforma → Soporte. Cada caso es una conversación.
 *
 * status: open (nuevo o el dojo respondió) · in_progress (en revisión) ·
 *         waiting (esperando respuesta del dojo) · resolved
 */
exports.up = async (db) => {
  await db.query(`CREATE TABLE IF NOT EXISTS support_tickets (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    dojo_id       INT UNSIGNED NOT NULL,
    user_id       INT UNSIGNED NOT NULL COMMENT 'quien lo abrió',
    category      ENUM('problem','question','idea','billing') NOT NULL DEFAULT 'problem',
    subject       VARCHAR(160) NOT NULL,
    status        ENUM('open','in_progress','waiting','resolved') NOT NULL DEFAULT 'open',
    context       JSON NULL COMMENT 'versión, plataforma, pantalla, navegador',
    last_reply_by ENUM('dojo','support') NOT NULL DEFAULT 'dojo',
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    resolved_at   DATETIME NULL,
    KEY idx_st_dojo (dojo_id, status),
    KEY idx_st_status (status, updated_at),
    CONSTRAINT fk_st_dojo FOREIGN KEY (dojo_id) REFERENCES dojos(id) ON DELETE CASCADE,
    CONSTRAINT fk_st_user FOREIGN KEY (user_id) REFERENCES users(id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  await db.query(`CREATE TABLE IF NOT EXISTS support_messages (
    id             INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    ticket_id      INT UNSIGNED NOT NULL,
    user_id        INT UNSIGNED NOT NULL,
    from_support   TINYINT(1) NOT NULL DEFAULT 0,
    body           TEXT NOT NULL,
    attachment_url VARCHAR(500) NULL,
    created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_sm_ticket (ticket_id, id),
    CONSTRAINT fk_sm_ticket FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE,
    CONSTRAINT fk_sm_user FOREIGN KEY (user_id) REFERENCES users(id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
};
