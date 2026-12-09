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

function toMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function isTimeWindowActive(startTime, endTime, now = new Date()) {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  if (start === null || end === null) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  if (start <= end) return current >= start && current <= end;
  return current >= start || current <= end;
}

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
