/**
 * Días sin clases: feriados, vacaciones o cierres del dojo.
 *
 * Al agregar un día, sus clases quedan canceladas con el nombre como motivo (no se borran):
 * así el alumno ve "Cancelada · Navidad" en el calendario y se avisa a quien había reservado.
 * Al quitarlo, las clases vuelven a quedar activas, salvo las que se cambiaron a mano.
 */
const svc = require('./classes.service');

const coversSession = `s.session_date BETWEEN :from AND :to
  AND (:loc IS NULL OR s.location_id = :loc)`;

/** Cuántas clases y reservas cancelaría un día nuevo (para avisar antes de guardar) */
async function preview(t, { starts_on: from, ends_on: to, location_id: loc = null }) {
  const r = await t.one(
    `SELECT COUNT(*) AS sessions,
            COALESCE(SUM((SELECT COUNT(*) FROM class_bookings b WHERE b.dojo_id = s.dojo_id AND b.session_id = s.id
                           AND b.status IN ('booked','waitlisted'))), 0) AS bookings
       FROM class_sessions s WHERE s.dojo_id = :dojoId AND s.status = 'scheduled' AND ${coversSession}`,
    { from, to, loc });
  return { sessions: Number(r.sessions), bookings: Number(r.bookings) };
}

/**
 * Cancela las clases programadas que cubre el día sin clases.
 * @returns {{ sessions: number, userIdsBySession: Map<number, number[]> }}
 */
async function apply(t, closure) {
  const sessions = await t.query(
    `SELECT s.id FROM class_sessions s WHERE s.dojo_id = :dojoId AND s.status = 'scheduled' AND ${coversSession}`,
    { from: closure.starts_on, to: closure.ends_on, loc: closure.location_id ?? null });
  const affected = new Map();
  for (const { id } of sessions) {
    const booked = await t.query(
      `SELECT user_id, membership_id, status FROM class_bookings
        WHERE dojo_id = :dojoId AND session_id = :id AND status IN ('booked','waitlisted')`, { id });
    for (const b of booked) if (b.status === 'booked' && b.membership_id) await svc.consumeCredit(t, b.membership_id, +1);
    await t.query(`UPDATE class_bookings SET status = 'cancelled', cancelled_at = NOW()
                    WHERE dojo_id = :dojoId AND session_id = :id AND status IN ('booked','waitlisted')`, { id });
    await t.query(`UPDATE class_sessions SET status = 'cancelled', cancel_reason = :name, closure_id = :cid
                    WHERE dojo_id = :dojoId AND id = :id`, { id, name: closure.name, cid: closure.id });
    await svc.recount(t, id);
    if (booked.length) affected.set(id, booked.map((b) => b.user_id));
  }
  return { sessions: sessions.length, affected };
}

/** Aplica todos los días sin clases que tocan un rango (clases recién generadas por una serie) */
async function applyInRange(t, from, to) {
  const list = await t.query(
    'SELECT * FROM dojo_closures WHERE dojo_id = :dojoId AND starts_on <= :to AND ends_on >= :from ORDER BY id', { from, to });
  for (const c of list) await apply(t, c);
}

/**
 * Quita un día sin clases: reactiva las clases que canceló (si nadie las cambió a mano) y vuelve
 * a aplicar los demás días que se traslapen. Las reservas canceladas no se recuperan.
 */
async function remove(t, closure) {
  const r = await t.query(
    `UPDATE class_sessions SET status = 'scheduled', cancel_reason = NULL, closure_id = NULL
      WHERE dojo_id = :dojoId AND closure_id = :cid AND status = 'cancelled' AND is_modified = 0`, { cid: closure.id });
  await t.query('UPDATE class_sessions SET closure_id = NULL WHERE dojo_id = :dojoId AND closure_id = :cid', { cid: closure.id });
  await t.query('DELETE FROM dojo_closures WHERE dojo_id = :dojoId AND id = :cid', { cid: closure.id });
  await applyInRange(t, closure.starts_on, closure.ends_on);
  return { restored: r.affectedRows };
}

// ---------------------------------------------------------------------------
// Festivos sugeridos
// ---------------------------------------------------------------------------
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
/** n-ésimo lunes (1 = primero) del mes */
function nthMonday(y, m, n) {
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // 0 = domingo
  const offset = (8 - first) % 7; // días hasta el primer lunes
  return iso(y, m, 1 + offset + (n - 1) * 7);
}
/** Domingo de Pascua (algoritmo anónimo gregoriano) */
function easter(y) {
  const a = y % 19; const b = Math.floor(y / 100); const c = y % 100;
  const d = Math.floor(b / 4); const e = b % 4; const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3); const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4); const k = c % 4; const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(y, month - 1, day));
}
const shift = (date, days) => { const d = new Date(date); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

/**
 * México: días de descanso obligatorio del art. 74 de la Ley Federal del Trabajo (official)
 * y fechas en que muchos negocios cierran aunque no sean obligatorias (common).
 * No incluye los días de jornada electoral (los fija cada elección).
 */
function suggestionsMX(y) {
  const official = [
    { date: iso(y, 1, 1), name: 'Año Nuevo' },
    { date: nthMonday(y, 2, 1), name: 'Día de la Constitución' },
    { date: nthMonday(y, 3, 3), name: 'Natalicio de Benito Juárez' },
    { date: iso(y, 5, 1), name: 'Día del Trabajo' },
    { date: iso(y, 9, 16), name: 'Día de la Independencia' },
    ...((y - 2024) % 6 === 0 ? [{ date: iso(y, 10, 1), name: 'Transmisión del Poder Ejecutivo Federal' }] : []),
    { date: nthMonday(y, 11, 3), name: 'Día de la Revolución' },
    { date: iso(y, 12, 25), name: 'Navidad' },
  ].map((x) => ({ ...x, kind: 'official' }));
  const e = easter(y);
  const common = [
    { date: shift(e, -3), name: 'Jueves Santo' },
    { date: shift(e, -2), name: 'Viernes Santo' },
    { date: iso(y, 11, 2), name: 'Día de Muertos' },
    { date: iso(y, 12, 12), name: 'Día de la Virgen de Guadalupe' },
    { date: iso(y, 12, 24), name: 'Nochebuena' },
    { date: iso(y, 12, 31), name: 'Fin de año' },
  ].map((x) => ({ ...x, kind: 'common' }));
  return [...official, ...common].sort((a, b) => a.date.localeCompare(b.date));
}

function suggestions(countryCode, year) {
  if (countryCode === 'MX') return suggestionsMX(year);
  return [];
}

module.exports = { preview, apply, applyInRange, remove, suggestions, nthMonday, easter };
