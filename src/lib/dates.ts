export function todayKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export function isSameDay(iso: string, day = todayKey()) {
  return iso.slice(0, 10) === day;
}
