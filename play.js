// Game rules for draws, daily challenges, streaks, area collection and monthly recaps.
// Everything here is pure or localStorage-backed so app.js only wires it to the UI.

export const maxDraws = 3; // First draw plus two rerolls.
export const maxVetoes = 1;
const dailyStorage = 'food-lottery-daily';
const challengePrefix = 'food-lottery-challenge:';

export function dayKey(time = Date.now()) {
  const date = new Date(time);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0')).join('-');
}

function isWorkday(time) {
  const day = new Date(time).getDay();
  return day !== 0 && day !== 6;
}

function addDays(time, days) {
  const date = new Date(time);
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

const memoryDaily = { value: null };

export function loadDaily() {
  const today = dayKey();
  let saved = memoryDaily.value;
  try {
    saved = JSON.parse(localStorage.getItem(dailyStorage)) ?? saved;
  } catch {
    // Use the in-memory copy when storage is unavailable.
  }
  if (saved?.date !== today) return { date: today, draws: 0, vetoes: [], pick: null };
  return {
    date: today,
    draws: Number.isInteger(saved.draws) ? Math.min(Math.max(saved.draws, 0), maxDraws) : 0,
    vetoes: Array.isArray(saved.vetoes) ? saved.vetoes.filter((id) => typeof id === 'string').slice(0, maxVetoes) : [],
    pick: typeof saved.pick === 'string' ? saved.pick : null,
  };
}

export function saveDaily(daily) {
  memoryDaily.value = daily;
  try {
    localStorage.setItem(dailyStorage, JSON.stringify(daily));
    return true;
  } catch {
    return false;
  }
}

export const challenges = [
  {
    id: 'far-new', title: '远征新店', text: '去一家 500 米以外、从没吃过的店',
    eligible: (r, ctx) => r.distance > 500 && !ctx.visited(r),
    done: (r, visit) => r.distance > 500 && visit.first,
  },
  {
    id: 'new', title: '开新图', text: '点亮一家从没吃过的店',
    eligible: (r, ctx) => !ctx.visited(r),
    done: (r, visit) => visit.first,
  },
  {
    id: 'subsidy', title: '餐补日', text: '去一家有餐补的店',
    eligible: (r, ctx) => ctx.hasSubsidy(r),
    done: (r, visit, ctx) => ctx.hasSubsidy(r),
  },
  {
    id: 'cheap', title: '省钱挑战', text: '人均 ¥25 以内吃一顿',
    eligible: (r) => r.price <= 25,
    done: (r) => r.price <= 25,
  },
  {
    id: 'spicy', title: '无辣不欢', text: '吃一家带辣的店',
    eligible: (r, ctx) => ctx.isSpicy(r),
    done: (r, visit, ctx) => ctx.isSpicy(r),
  },
  {
    id: 'favorite', title: '回头客', text: '回访一家标了「喜欢」的店',
    eligible: (r, ctx) => ctx.visited(r) && ctx.liked(r),
    done: (r, visit, ctx) => !visit.first && ctx.liked(r),
  },
  {
    id: 'near', title: '懒人日', text: '去一家 300 米以内的店',
    eligible: (r) => r.distance != null && r.distance <= 300,
    done: (r) => r.distance != null && r.distance <= 300,
  },
];

export function todaysChallenge(today = dayKey()) {
  let hash = 0;
  for (const character of today) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return challenges[hash % challenges.length];
}

export function loadCompletedChallenges() {
  const completed = new Map();
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(challengePrefix)) continue;
      const id = localStorage.getItem(key);
      if (challenges.some((challenge) => challenge.id === id)) completed.set(key.slice(challengePrefix.length), id);
    }
  } catch {
    // Completed challenges stay in memory for this session.
  }
  return completed;
}

export function saveCompletedChallenge(date, id) {
  try {
    localStorage.setItem(challengePrefix + date, id);
  } catch {
    // Kept in memory by the caller.
  }
}

// Returns the store ids visited on each local date.
function visitsByDay(visits) {
  const days = new Map();
  for (const [id, history] of visits) {
    for (const time of history) {
      const key = dayKey(time);
      const day = days.get(key) ?? new Set();
      day.add(id);
      days.set(key, day);
    }
  }
  return days;
}

// A streak counts consecutive workdays, each with a visit to a store not used earlier in the run.
// Weekends neither count nor break the run. Today only breaks it after it ends.
export function streakStats(visits, now = Date.now()) {
  const days = visitsByDay(visits);
  const firstTime = Math.min(...[...visits.values()].flat());
  if (!Number.isFinite(firstTime)) return { current: 0, best: 0, today: false };
  const today = dayKey(now);
  let run = 0;
  let used = new Set();
  let best = 0;
  for (let time = addDays(firstTime, 0); dayKey(time) <= today; time = addDays(time, 1)) {
    if (!isWorkday(time)) continue;
    const key = dayKey(time);
    const stores = days.get(key);
    const fresh = stores && [...stores].find((id) => !used.has(id));
    if (fresh) {
      run += 1;
      used.add(fresh);
    } else if (key !== today) {
      run = stores ? 1 : 0;
      used = new Set(stores ? [[...stores][0]] : []);
    }
    best = Math.max(best, run);
  }
  return { current: run, best, today: Boolean(days.get(today)) };
}

const malls = [
  ['合生汇', /合生汇/], ['万达广场', /万达/], ['江湾里', /江湾里/], ['国华广场', /国华广场/],
  ['中原城市广场', /中原城市广场/], ['三号湾广场', /三号湾/], ['太平洋森活天地', /森活/],
  ['百联又一城', /又一城/], ['创智天地', /创智天地/], ['创智汇', /创智汇/], ['君庭广场', /君庭/],
  ['大学路', /大学路/],
];
const roads = ['国定东路', '政旦东路', '江湾城路', '淞沪路', '国定路', '民府路', '政民路', '翔殷路', '政通路',
  '国和路', '政立路', '国安路', '政恒路', '闸殷路', '黄兴路', '国霞路', '四平路', '邯郸路', '长海路', '政学路',
  '三门路', '安波路', '武东路', '恒仁路', '国京路', '政府路', '国济路', '国宾路', '国庠路', '民庆路', '政高路',
  '国达路', '殷行路', '国权路', '政修路', '民星路', '国顺路', '包头路', '中原路', '周家嘴路'];

export function areaOf(restaurant) {
  const text = `${restaurant.name} ${restaurant.address}`;
  const mall = malls.find(([, pattern]) => pattern.test(text));
  if (mall) return mall[0];
  return roads.find((road) => restaurant.address?.includes(road)) ?? null;
}

export function areaProgress(locations, visited) {
  const areas = new Map();
  for (const restaurant of locations) {
    const area = areaOf(restaurant);
    if (!area) continue;
    const entry = areas.get(area) ?? { name: area, total: 0, lit: 0 };
    entry.total += 1;
    if (visited(restaurant)) entry.lit += 1;
    areas.set(area, entry);
  }
  return [...areas.values()].filter((area) => area.total >= 3)
    .sort((a, b) => (b.lit === b.total) - (a.lit === a.total) || b.lit / b.total - a.lit / a.total || a.total - b.total);
}

export function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}
