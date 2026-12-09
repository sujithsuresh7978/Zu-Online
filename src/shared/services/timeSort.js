export const WEEK_DAYS = [
  { key: 'mon', label: 'Monday' },
  { key: 'tue', label: 'Tuesday' },
  { key: 'wed', label: 'Wednesday' },
  { key: 'thu', label: 'Thursday' },
  { key: 'fri', label: 'Friday' },
  { key: 'sat', label: 'Saturday' },
  { key: 'sun', label: 'Sunday' },
];

const JS_DAY_TO_KEY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function createDefaultWeeklySchedule(openTime = '09:00', closeTime = '23:00') {
  const base = {};
  WEEK_DAYS.forEach((d) => {
    base[d.key] = {
      enabled: true,
      slot1Start: openTime,
      slot1End: closeTime,
      slot2Start: '',
      slot2End: '',
    };
  });
  return base;
}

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
  if (start === null || end === null) return false;

  const current = now.getHours() * 60 + now.getMinutes();
  if (start <= end) {
    return current >= start && current <= end;
  }
  // Overnight window (e.g. 22:00 - 04:00)
  return current >= start || current <= end;
}

/**
 * Computes whether a shop is currently OPEN.
 * Supports:
 *  - Manual override (`scheduleMode === 'manual'`)
 *  - Automatic Monday–Sunday schedule with up to 2 distinct time slots per day (`scheduleMode === 'auto'`)
 *    If a day (e.g. Sunday) is disabled or has no valid time slot, the shop automatically shows CLOSED.
 */
export function isShopCurrentlyOpen(shop, now = new Date()) {
  if (!shop || shop.tempClosed) return false;
  if (shop.scheduleMode === 'auto' && shop.weeklySchedule) {
    const dayKey = JS_DAY_TO_KEY[now.getDay()];
    const dayCfg = shop.weeklySchedule[dayKey];
    if (!dayCfg || !dayCfg.enabled) return false;

    const slot1Valid = Boolean(dayCfg.slot1Start && dayCfg.slot1End);
    const slot2Valid = Boolean(dayCfg.slot2Start && dayCfg.slot2End);
    if (!slot1Valid && !slot2Valid) return false;

    const inSlot1 = slot1Valid && isTimeWindowActive(dayCfg.slot1Start, dayCfg.slot1End, now);
    const inSlot2 = slot2Valid && isTimeWindowActive(dayCfg.slot2Start, dayCfg.slot2End, now);
    return inSlot1 || inSlot2;
  }
  return Boolean(shop.isOpen);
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
