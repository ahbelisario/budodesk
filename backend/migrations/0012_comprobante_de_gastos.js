/**
 * 0012 · Comprobante de gastos
 *
 * finance_entries.receipt_url: foto del ticket o factura. Obligatoria cuando el gasto lo
 * registra el staff (recepción); opcional para dueño y administradores.
 */
exports.up = async (db, h) => {
  await h.addColumnIfMissing('finance_entries', 'receipt_url',
    "VARCHAR(500) NULL COMMENT 'foto del comprobante' AFTER `notes`");
};
