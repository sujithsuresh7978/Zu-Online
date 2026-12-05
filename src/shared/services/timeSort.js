/**
 * Returns minutes since midnight for an "HH:MM" string.
 */
function toMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

/**
 * Checks if the current local time falls within [startTime, endTime].
 */
export function isTimeWindowActive(startTime, endTime, now = new Date()) {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  if (start === null || end === null) return true;

  const current = now.getHours() * 60 + now.getMinutes();
  if (start <= end) {
    return current >= start && current <= end;
  }
  // Overnight window (e.g. 22:00 - 04:00)
  return current >= start || current <= end;
}

/**
 * Sorts food categories so that:
 *  0 -> Time-based categories currently IN their active time window (e.g. Breakfast in morning)
 *  1 -> All-day categories (no time restriction)
 *  2 -> Time-based categories OUTSIDE their time window (moved to the very end!)
 */
export function sortFoodCategoriesByTime(foodCategories, now = new Date()) {
  return [...foodCategories]
    .map((cat) => {
      const hasTime = Boolean(cat.isTimeBased && cat.startTime && cat.endTime);
      const inWindow = hasTime ? isTimeWindowActive(cat.startTime, cat.endTime, now) : true;
      const priority = hasTime ? (inWindow ? 0 : 2) : 1;
      return { ...cat, _priority: priority, _inWindow: inWindow, _hasTime: hasTime };
    })
    .sort((a, b) => a._priority - b._priority);
}
