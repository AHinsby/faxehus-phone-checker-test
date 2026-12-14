const STATUSES = new Set(['unknown', 'yes', 'no', 'excused']);

export function normalizeSlotCode(value) {
  return String(value ?? '').trim().toUpperCase().replace(/\s+/g, '');
}

export function importRoster(rows) {
  const seen = new Set();
  return rows.map((row, index) => {
    const name = String(row.name ?? '').trim();
    const className = String(row.className ?? '').trim();
    const slotCode = normalizeSlotCode(row.slotCode ?? row.phoneNumber);
    const position = Number(row.position);
    if (!name) throw new Error(`Mangler elevnavn på linje ${index + 1}`);
    if (!className) throw new Error(`Mangler klasse på linje ${index + 1}`);
    if (!slotCode) throw new Error(`Mangler telefonplads for ${name}`);
    if (!Number.isInteger(position) || position < 1 || position > 36) {
      throw new Error(`Ugyldigt positionsnummer for ${name}`);
    }
    const id = `${className}:${position}`;
    if (seen.has(id)) throw new Error(`Dublet: ${className}, position ${position}`);
    seen.add(id);
    return { id, className, position, name, slotCode };
  });
}

export function createDailyCheck(date, roster) {
  return { date, statuses: Object.fromEntries(roster.map(student => [student.id, 'unknown'])) };
}

export function markPhone(check, id, status) {
  if (!Object.hasOwn(check.statuses, id)) throw new Error(`Ukendt telefonplads: ${id}`);
  if (!STATUSES.has(status)) throw new Error(`Ugyldig status: ${status}`);
  return { ...check, statuses: { ...check.statuses, [id]: status } };
}

export function missingStudents(check, roster) {
  return roster.filter(student => check.statuses[student.id] === 'no');
}
