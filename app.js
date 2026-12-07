import { createStreetMap, drawStreetMap, clearStreetMap, fetchStreets, restaurantLatLng } from './streetmap.js?v=v27';
import { createVectorMap, vectorMapAvailable } from './vectormap.js?v=v27';
import {
  maxDraws, maxVetoes, dayKey, loadDaily, saveDaily, challenges, todaysChallenge,
  loadCompletedChallenges, saveCompletedChallenge, streakStats, areaProgress, shuffle,
} from './play.js?v=v27';

const byId = (id) => document.getElementById(id);
const featured = byId('featured');
const list = byId('restaurant-list');
const restaurantSearch = byId('restaurant-search');
const feedback = byId('feedback');
const subsidyOnly = byId('subsidy-only');
const subsidyDialog = byId('subsidy-dialog');
const subsidyList = byId('subsidy-list');
const manageSubsidies = byId('manage-subsidies');
const subsidyStorage = 'food-lottery-subsidies';
const poolStorage = 'food-lottery-pool';
const customStorage = 'food-lottery-custom-restaurants';
const hiddenStorage = 'food-lottery-hidden';
const catalogDialog = byId('catalog-dialog');
const catalogList = byId('catalog-list');
const catalogSearch = byId('catalog-search');
const catalogStatus = byId('catalog-status');
const catalogPageSize = 20;
const menuDialog = byId('menu-dialog');
const favoritesDialog = byId('favorites-dialog');
const dishStorage = 'food-lottery-dishes';
const addDialog = byId('add-restaurant-dialog');
const addForm = byId('add-restaurant-form');
const cravings = byId('cravings');
const unvisitedOnly = byId('unvisited-only');
const challengeOnly = byId('challenge-only');
const duelPanel = byId('duel-panel');
const voteDialog = byId('vote-dialog');
const recapDialog = byId('recap-dialog');
const modeSwitch = byId('mode-switch');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stickyResults = new Set(['淘汰赛冠军', '投票结果']);
const voterStorage = 'food-lottery-voter';
const votePrefix = 'food-lottery-vote:';
let duel;
let voteRoom;
let voteTimer;
let recapOffset = 0;
const foodMap = byId('food-map');
const mapBoard = byId('map-board');
const mapMarkers = byId('map-markers');
const mapSearch = byId('map-search');
const mapScope = byId('map-scope');
const mapFilter = byId('map-filter');
const mapDetail = byId('map-detail');
const mapList = byId('map-list');
const reviewDialog = byId('review-dialog');
const reviewOptions = [...reviewDialog.querySelectorAll('[data-review-field]')];
let streetMap;
let mapMatches = [];
let centerMapSelection = false;
let mapLitIds = null;
let reviewRestaurant;
let reviewReturnFocus;
const visitPrefix = 'food-lottery-visit:';
const unsavedVisits = new Set();
const reviewPrefix = 'food-lottery-review:';
const badgePrefix = 'food-lottery-badge:';
const mapPageSize = 6;
const visitDate = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium' });
const achievementMilestones = [
  { count: 1, title: '初来乍到' },
  { count: 5, title: '探店达人' },
  { count: 15, title: '老吃家' },
  { count: 30, title: '老饕' },
];
const achievementBadges = [
  { id: 'spicy', icon: 'spicy', title: '吃辣专家', count: 5, unit: '家', rule: '至少 5 家已点亮门店评过口味，口味评价全是「辣」' },
  { id: 'mild', icon: 'mild', title: '清淡派', count: 5, unit: '家', rule: '给 5 家已点亮门店标上「清淡」' },
  { id: 'favorites', icon: 'heart', title: '回头客清单', count: 5, unit: '家', rule: '给 5 家已点亮门店标上「喜欢」' },
  { id: 'cuisines', icon: 'compass', title: '百味探索家', count: 4, unit: '种', rule: '点亮 4 种不同菜系，按门店资料识别' },
  { id: 'reviews', icon: 'note', title: '美食笔记家', count: 8, unit: '家', rule: '给 8 家已点亮门店同时评口味和喜好' },
  { id: 'streak', icon: 'flame', title: '工作日不重样', count: 5, unit: '天', rule: '连续 5 个工作日，每天点亮一家不同的店，周末不算也不断' },
  { id: 'challenges', icon: 'target', title: '挑战达人', count: 5, unit: '次', rule: '完成 5 次每日挑战' },
  { id: 'area', icon: 'crown', title: '街区制霸', count: 1, unit: '处', rule: '点亮一条街或一个商场里的全部门店（至少 3 家）' },
];
// 菜系 → 口味档案：先按菜系给门店定调，菜品名再来修正。
// flavors 对应「辣一点 / 酸香 / 清淡」三个筛选维度。
const cuisineProfiles = [
  { name: '螺蛳粉', test: /螺蛳粉|柳州|桂林米粉/, tastes: ['咸辣', '酸笋'], flavors: ['spicy', 'sour'] },
  { name: '川渝', test: /川菜|川味|四川|重庆|冒菜|麻辣香锅|麻辣烫|成都|小面|椒麻|钵钵鸡/, tastes: ['辣'], flavors: ['spicy'] },
  { name: '湘菜', test: /湘菜|湘味|湖南/, tastes: ['辣'], flavors: ['spicy'] },
  { name: '贵州', test: /贵州|酸汤|黔菜/, tastes: ['酸辣'], flavors: ['spicy', 'sour'] },
  { name: '云南', test: /云南|滇菜|铜锅|小锅米线|生烫/, tastes: ['咸鲜', '微辣'], flavors: ['spicy'] },
  { name: '韩餐', test: /韩式|韩国|石锅拌饭|拌饭|部队锅|冷面/, tastes: ['甜辣'], flavors: ['spicy'] },
  { name: '泰餐', test: /泰式|泰国|冬阴功/, tastes: ['酸辣'], flavors: ['spicy', 'sour'] },
  { name: '越南菜', test: /越南|越式|河粉/, tastes: ['清淡'], flavors: ['mild', 'sour'] },
  { name: '闽南', test: /闽|福建|厦门|沙茶|福州|莆田/, tastes: ['清淡'], flavors: ['mild'] },
  { name: '粤港', test: /粤菜|粤味|广式|港式|潮汕|烧腊|叉烧|猪脚饭|隆江|煲仔/, tastes: ['咸鲜'], flavors: ['mild'] },
  { name: '本帮江浙', test: /本帮|沪菜|上海菜|苏式|杭帮|小笼|生煎|馄饨|云饺|点心|粥/, tastes: ['清淡'], flavors: ['mild'] },
  { name: '日料', test: /日式|日料|日本料理|味千|牛丼|咖喱|寿司|天妇罗/, tastes: ['咸鲜'], flavors: ['mild'] },
  { name: '西北', test: /西北菜|兰州|陕西|新疆|肉夹馍|手工面|羊肉泡馍|大盘鸡/, tastes: ['咸香'], flavors: [] },
  { name: '意式', test: /意式|意大利|意面|萨莉亚/, tastes: ['咸香'], flavors: [] },
  { name: '轻食', test: /谷物|轻食|沙拉|健康餐|减脂/, tastes: ['清淡'], flavors: ['mild'] },
  { name: '西式快餐', test: /汉堡|炸鸡|三明治|麦当劳|肯德基|汉堡王|SUBWAY|赛百味|塔斯汀|华莱士|Popeyes/, tastes: ['咸香'], flavors: [] },
  { name: '中式简餐', test: /小碗菜|简餐|快餐|套餐|家常|老乡鸡|大米先生|老娘舅|永和|新食代/, tastes: ['咸鲜'], flavors: [] },
  { name: '炒饭', test: /炒饭/, tastes: ['咸香'], flavors: [] },
  { name: '火锅', test: /火锅|呷哺/, tastes: ['咸鲜'], flavors: ['mild'] },
  { name: '粉面', test: /米线|米粉|捞面|面馆|牛肉面|手工粉|云吞|拌面|蒸饺|沙县|饺子|面$|粉$/, tastes: ['咸鲜'], flavors: [] },
];
const cuisineNames = cuisineProfiles.map((profile) => profile.name);
const tastePatterns = {
  spicy: /(?<![不无免])辣|椒麻|花椒|藤椒|泡椒|剁椒|小米椒|冒菜|重庆小面|川菜|川味|湘菜/,
  sour: /酸汤|酸菜|酸辣|醋溜|柠檬|泡椒/,
  mild: /清汤|纯汤|原汤|清蒸|白灼|白切|清炖|清淡|不辣|无辣/,
  beef: /牛(?:肉|腩|排|肋|杂|丼|腱|舌|筋|肚|骨|丸|汤|炒饭)|肥牛|和牛|黄牛|雪花牛/,
  chicken: /鸡(?:肉|腿|翅|胸|排|丁|块|柳|汤|丝)|(?:炸|烤|焖|盐焗|口水|白切|三杯|地锅|手撕|整)鸡/,
  pork: /猪(?:肉|排|蹄|脚|肝|肚|骨)|五花肉|梅花肉|里脊|排骨|红烧肉|小酥肉|叉烧|锅包肉|回锅肉|肉夹馍/,
  seafood: /鱼(?!香)|虾|鲜蟹|大闸蟹|花蛤|蛤蜊|贝柱|扇贝|鱿鱼|章鱼|海鲜/,
};

function parseVisits(saved) {
  try {
    const value = JSON.parse(saved);
    const dates = Array.isArray(value) ? value : [value];
    return dates.filter((time) => Number.isFinite(time) && time > 0 && Number.isFinite(new Date(time).getTime()));
  } catch {
    return [];
  }
}

function loadVisits() {
  const visits = new Map();
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(visitPrefix)) continue;
      const history = parseVisits(localStorage.getItem(key));
      if (history.length) visits.set(key.slice(visitPrefix.length), history);
    }
  } catch {
    // The map remains usable for this session when storage is unavailable.
  }
  return visits;
}

function loadReviews() {
  const reviews = new Map();
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(reviewPrefix)) continue;
      const value = localStorage.getItem(key);
      const option = reviewOptions.find((button) => value === button.dataset.value
        && key.startsWith(`${reviewPrefix}${button.dataset.reviewField}:`));
      if (option) reviews.set(key, value);
    }
  } catch {
    // Reviews can still be recorded for this session.
  }
  return reviews;
}

function loadBadges() {
  try {
    return new Set(achievementBadges.filter(({ id }) => localStorage.getItem(badgePrefix + id) === '1').map(({ id }) => id));
  } catch {
    return new Set();
  }
}

function loadDishes() {
  try {
    const raw = JSON.parse(localStorage.getItem(dishStorage)) ?? {};
    const entries = Object.entries(raw).flatMap(([id, value]) => {
      if (!Array.isArray(value)) return [];
      const list = value.flatMap((item) => {
        if (typeof item === 'string') return [{ name: item, qty: 1 }];
        if (item && typeof item.name === 'string') {
          const qty = Math.max(1, Math.min(9, Number(item.qty) || 1));
          return [{ name: item.name, qty }];
        }
        return [];
      });
      return list.length ? [[id, list]] : [];
    });
    return new Map(entries);
  } catch {
    return new Map();
  }
}

function loadPool() {
  try {
    const entries = JSON.parse(localStorage.getItem(poolStorage));
    if (!Array.isArray(entries)) return new Map();
    const pool = new Map();
    for (const entry of entries) {
      if (!Array.isArray(entry) || typeof entry[0] !== 'string') continue;
      const [id, saved] = entry;
      if (validPrice(saved)) pool.set(id, { price: saved, included: true });
      else if (saved === null) pool.set(id, { price: null, included: false });
      else if (typeof saved?.included === 'boolean'
        && (validPrice(saved.price) || saved.price === null)) {
        pool.set(id, { price: saved.price ?? null, included: saved.included });
      }
    }
    return pool;
  } catch {
    return new Map();
  }
}

function loadCustomRestaurants() {
  try {
    const entries = JSON.parse(localStorage.getItem(customStorage));
    return Array.isArray(entries) ? entries.filter((entry) =>
      typeof entry?.id === 'string' && entry.id.startsWith('custom-')
      && typeof entry.name === 'string' && typeof entry.address === 'string') : [];
  } catch {
    return [];
  }
}

function loadHidden() {
  try {
    const ids = JSON.parse(localStorage.getItem(hiddenStorage));
    return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveHidden() {
  try {
    localStorage.setItem(hiddenStorage, JSON.stringify([...state.hidden]));
  } catch {
    // Falls back to session-only memory when storage is blocked.
  }
}

function validPrice(price) {
  return Number.isFinite(price) && price > 0 && price <= 50;
}

// 只要有价格就能显示；validPrice 额外限制在预算上限内
function hasPrice(price) {
  return Number.isFinite(price) && price > 0;
}

function loadSubsidies() {
  try {
    const saved = JSON.parse(localStorage.getItem(subsidyStorage));
    if (Array.isArray(saved)) {
      return new Map(saved.filter((id) => typeof id === 'string').map((id) => [id, true]));
    }
    return new Map(Object.entries(saved ?? {}).filter(([, value]) => typeof value === 'boolean'));
  } catch {
    return new Map();
  }
}

const state = {
  origin: null,
  radius: 1500,
  catalog: [],
  customRestaurants: loadCustomRestaurants(),
  hidden: loadHidden(),
  pool: loadPool(),
  catalogPage: 0,
  pricingId: null,
  selectedId: null,
  resultType: '',
  mode: 'draw',
  subsidyCheckedOn: null,
  subsidyOverrides: loadSubsidies(),
  chosenDishes: loadDishes(),
  visits: loadVisits(),
  reviews: loadReviews(),
  badges: loadBadges(),
  mapSelectedId: null,
  mapGroup: null,
  mapLimit: mapPageSize,
  daily: loadDaily(),
  challenges: loadCompletedChallenges(),
  revealed: true,
  drawing: false,
  hasServer: false,
};

function uuid() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function lastOf(items) {
  return items[items.length - 1];
}

function visitId(restaurant) {
  return restaurant.destination.appleId || restaurant.id;
}

function wasVisited(restaurant) {
  return state.visits.has(visitId(restaurant));
}

function reviewKey(id, field) {
  return `${reviewPrefix}${field}:${id}`;
}

function isReviewOptionSelected(restaurant, button) {
  return state.reviews.get(reviewKey(visitId(restaurant), button.dataset.reviewField)) === button.dataset.value;
}

function badgeProgress() {
  const progress = { spicy: 0, mild: 0, favorites: 0, cuisines: 0, reviews: 0, streak: 0, challenges: 0, area: 0 };
  for (const id of state.visits.keys()) {
    const taste = state.reviews.get(reviewKey(id, 'taste'));
    const preference = state.reviews.get(reviewKey(id, 'preference'));
    if (taste === 'spicy') progress.spicy += 1;
    if (taste === 'mild') progress.mild += 1;
    if (preference === 'like') progress.favorites += 1;
    if (taste && preference) progress.reviews += 1;
  }
  const cuisines = new Set();
  const countedStores = new Set();
  for (const restaurant of state.catalog) {
    const id = visitId(restaurant);
    if (!state.visits.has(id) || countedStores.has(id)) continue;
    const text = [restaurant.name.split(/[（(]/, 1)[0], restaurant.dish, restaurant.category].filter(Boolean).join(' ');
    const cuisine = cuisineProfiles.findIndex((profile) => profile.test.test(text));
    if (cuisine < 0) continue;
    countedStores.add(id);
    cuisines.add(cuisine);
  }
  progress.cuisines = cuisines.size;
  progress.streak = streakStats(state.visits).best;
  progress.challenges = state.challenges.size;
  progress.area = areaProgress(uniqueLocations(state.catalog), wasVisited).filter((area) => area.lit === area.total).length;
  return progress;
}

function awardBadges() {
  const progress = badgeProgress();
  const earned = [];
  for (const badge of achievementBadges) {
    if (state.badges.has(badge.id) || progress[badge.id] < badge.count) continue;
    if (badge.id === 'spicy' && progress.mild > 0) continue;
    state.badges.add(badge.id);
    earned.push(badge.title);
    try {
      localStorage.setItem(badgePrefix + badge.id, '1');
    } catch {
      // Keep the badge in this session when storage is unavailable.
    }
  }
  return earned;
}

function reviewControls(restaurant) {
  const tags = reviewOptions.filter((button) => isReviewOptionSelected(restaurant, button));
  if (!tags.length && !wasVisited(restaurant)) return '';
  return `<div class="review-tags" role="group" aria-label="我的评价">
    ${tags.map((button) => `<span>${escapeHtml(button.textContent)}</span>`).join('')}
    <button class="text-button" type="button" data-review="${escapeHtml(restaurant.id)}">${tags.length ? '修改评价' : '补个评价'}</button>
  </div>`;
}

function syncReviewOptions() {
  for (const button of reviewOptions) {
    button.setAttribute('aria-pressed', String(isReviewOptionSelected(reviewRestaurant, button)));
  }
}

function openReview(restaurant, getReturnFocus, { optional = false, achievement } = {}) {
  reviewRestaurant = restaurant;
  reviewReturnFocus = getReturnFocus;
  byId('review-restaurant').textContent = restaurant.name;
  const achievementNote = byId('review-achievement');
  if (achievementNote) {
    achievementNote.hidden = !achievement;
    achievementNote.textContent = achievement ?? '';
  }
  byId('review-status').textContent = '';
  byId('review-close').textContent = optional ? '稍后再评' : '完成';
  syncReviewOptions();
  reviewDialog.showModal();
}

reviewDialog.addEventListener('click', (event) => {
  const button = event.target.closest('[data-review-field]');
  if (!button) return;
  const field = button.dataset.reviewField;
  const key = reviewKey(visitId(reviewRestaurant), field);
  const remove = isReviewOptionSelected(reviewRestaurant, button);
  if (remove) state.reviews.delete(key);
  else state.reviews.set(key, button.dataset.value);
  let message = remove ? '已移除标签' : '已保存';
  try {
    if (remove) localStorage.removeItem(key);
    else localStorage.setItem(key, button.dataset.value);
  } catch {
    message = '仅在此次打开期间有效';
  }
  const earned = awardBadges();
  if (earned.length) message += ` · 解锁「${earned.join('」「')}」`;
  syncReviewOptions();
  byId('review-status').textContent = message;
  byId('review-close').textContent = '完成';
});

reviewDialog.addEventListener('close', () => {
  render();
  reviewReturnFocus()?.focus({ preventScroll: true });
  reviewRestaurant = null;
  reviewReturnFocus = null;
});

function hasSubsidy(restaurant) {
  return state.subsidyOverrides.get(restaurant.id) ?? (restaurant.subsidized === true);
}

function subsidyBadge(restaurant) {
  if (!hasSubsidy(restaurant)) return '';
  return `<span class="subsidy-badge">${restaurant.subsidized && !restaurant.custom ? '晚餐餐补' : '有餐补'}</span>`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function icon(name) {
  return '<span class="icon" aria-hidden="true">' + name + '</span>';
}

const SVG_ICONS = {
  target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  trophy: '<path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5A1.5 1.5 0 0 0 3 7.5C3 9.4 4.6 11 7 11M17 6h2.5A1.5 1.5 0 0 1 21 7.5C21 9.4 19.4 11 17 11"/>',
  ballot: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="m9 12.5 2 2 4-4.5"/><path d="M9 7h6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  flame: '<path d="M12 3.5c.8 2.8-2.2 4.3-2.2 6.8a4.2 4.2 0 0 0 8.4.3c0-1.6-.6-2.7-1.2-3.7.2 1.3-.7 2.2-1.8 2.1.1 1.9-1.9 2.4-1.9 4.6a2.3 2.3 0 0 1-4.6 0c0-2.9 2.5-4.4 3.3-10.1Z"/>',
  spicy: '<path d="M7 15.5c-2.2-2.1-2.1-5.3.1-7.2 1.6-1.4 4.2-2 6.2-1.1.4 2.1-.7 4.1-2.2 5.2-1.6 1.3-3 2.2-4.1 3.1Z"/><path d="M13.5 7.2c.9-1 1.9-1.5 2.9-1.6"/>',
  mild: '<path d="M5 9h11v4.5a5 5 0 0 1-10 0V9Z"/><path d="M16 10h1.8a2 2 0 0 1 0 4H16"/><path d="M8 5.2c0 1-.8 1-.8 1.8M12 5.2c0 1-.8 1-.8 1.8"/>',
  heart: '<path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9Z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  note: '<path d="M6 3h9l4 4v14H6V3Z"/><path d="M14 3v5h5M9 12.5h6M9 16.5h6"/>',
  crown: '<path d="m4 16.5 1.2-8.5L10 12l2-5.5L14 12l4.8-4L20 16.5H4Z"/><path d="M5 20.5h14"/>',
  pin: '<path d="M12 21s-7-5.9-7-11a7 7 0 0 1 14 0c0 5.1-7 11-7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<path d="m5 12.5 5 5 9-10"/>',
};

function svgIcon(name, extraClass = '') {
  const path = SVG_ICONS[name];
  if (!path) return '';
  return '<span class="svg-icon' + (extraClass ? ' ' + extraClass : '') + '" aria-hidden="true">'
    + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg></span>';
}

function distanceLabel(meters) {
  return meters < 1000 ? meters + ' 米' : Number((meters / 1000).toFixed(2)) + ' 公里';
}

function secureLink(link) {
  return String(link ?? '').replace(/^http:\/\//, 'https://');
}

function restaurantPhoto(restaurant, featured = false) {
  if (!restaurant.photo) return '';
  const { url: rawUrl, thumbnail: rawThumb = rawUrl, alt } = restaurant.photo;
  const url = secureLink(rawUrl);
  const thumbnail = secureLink(rawThumb);
  return `<img class="restaurant-photo ${featured ? 'featured-photo' : 'restaurant-thumbnail'}"
    ${featured && thumbnail !== url ? 'data-fallback="' + escapeHtml(thumbnail) + '"' : ''}
    src="${escapeHtml(featured ? url : thumbnail)}" alt="${featured ? escapeHtml(alt) : ''}"
    ${featured ? '' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer">`;
}

document.addEventListener('error', (event) => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || !img.classList.contains('restaurant-photo')) return;
  const fallback = img.dataset.fallback;
  if (fallback) {
    delete img.dataset.fallback;
    img.src = fallback;
  } else {
    img.hidden = true;
  }
}, true);

function coverTone(meal) {
  if (/甜|蛋糕|奶茶|咖啡|面包|冰淇淋/.test(meal)) return 'dessert';
  if (/面|米线|米粉|拌粉|土豆粉|螺蛳粉/.test(meal)) return 'noodle';
  if (/汉堡|三明治|炸鸡|披萨/.test(meal)) return 'sandwich';
  if (/饭|粥/.test(meal)) return 'rice';
  return 'house';
}

function restaurantThumbnail(restaurant) {
  const tone = coverTone(restaurant.dish || restaurant.category || restaurant.name);
  const flag = hasSubsidy(restaurant) ? '<span class="thumb-flag">餐补</span>' : '';
  return `<span class="thumbnail-cover cover-${tone}" aria-hidden="true">
    ${icon('restaurant_menu')}${restaurantPhoto(restaurant)}${flag}
  </span>`;
}

function dishCover(restaurant) {
  const meal = restaurant?.dish || restaurant?.category || restaurant?.name;
  if (!meal) {
    return '<div class="featured-cover cover-ready" aria-hidden="true">'
      + icon('casino') + '</div>';
  }
  const tone = coverTone(meal);
  return '<div class="featured-cover cover-' + tone + '">'
    + icon('restaurant_menu') + '<span>' + escapeHtml(meal) + '</span>'
    + restaurantPhoto(restaurant, true)
    + (restaurant.photo ? '<span class="photo-caption">' + escapeHtml(restaurant.photo.kind || '菜品参考图') + '</span>' : '')
    + '</div>';
}

function restaurantPrice(restaurant) {
  return state.pool.get(restaurant.id)?.price ?? restaurant.price;
}

function isInPool(restaurant) {
  return state.pool.get(restaurant.id)?.included ?? !restaurant.reviewRequired;
}

function poolRestaurants() {
  return state.catalog.flatMap((restaurant) => {
    const price = restaurantPrice(restaurant);
    return isInPool(restaurant)
      ? [{ ...restaurant, price: hasPrice(price) ? price : null, manualPrice: restaurant.custom || !hasPrice(restaurant.price) }] : [];
  });
}

// 用户主动移出今天的门店（仍留在名单里，随时可加回）
function outOfPoolRestaurants() {
  return state.catalog.filter((restaurant) => !state.hidden.has(restaurant.id)
    && state.pool.get(restaurant.id)?.included === false);
}

function activeTastes() {
  return Array.from(cravings.querySelectorAll('input:checked'), (input) => tastePatterns[input.value]).filter(Boolean);
}

function activeTasteKeys() {
  return Array.from(cravings.querySelectorAll('input:checked'), (input) => input.value)
    .filter((value) => value && tastePatterns[value]);
}

function tasteEvidence(restaurant, patterns) {
  const dishes = restaurant.menu?.items?.map((item) => item.name) ?? [];
  const texts = [restaurant.dish, ...dishes,
    restaurant.name.replace(/[（(].*?[）)]/g, ''), restaurant.category].filter(Boolean);
  return patterns.map((pattern) => texts.find((text) => pattern.test(text)));
}

function tasteMatchLabel(restaurant) {
  const matches = [...new Set(tasteEvidence(restaurant, activeTastes()).filter(Boolean))];
  return matches.length ? '匹配 · ' + matches.join('、') : '';
}

const challengeContext = {
  visited: (restaurant) => wasVisited(restaurant),
  hasSubsidy: (restaurant) => hasSubsidy(restaurant),
  isSpicy: (restaurant) => Boolean(tasteEvidence(restaurant, [tastePatterns.spicy])[0]),
  liked: (restaurant) => state.reviews.get(reviewKey(visitId(restaurant), 'preference')) === 'like',
};

function currentChallenge() {
  return todaysChallenge(dayKey());
}

function refreshDaily() {
  if (state.daily.date !== dayKey()) state.daily = loadDaily();
}

function uniqueLocations(restaurants) {
  const ordered = [...restaurants].reverse();
  return [...new Map(ordered.map((restaurant) => [visitId(restaurant), restaurant])).values()].reverse();
}

function cuisineProfile(restaurant) {
  const text = [restaurant.name.split(/[（(]/, 1)[0], restaurant.dish, restaurant.category].filter(Boolean).join(' ');
  return cuisineProfiles.find((profile) => profile.test.test(text)) ?? null;
}

function cuisineOf(restaurant) {
  return cuisineProfile(restaurant)?.name ?? null;
}

function tasteTagsOf(restaurant) {
  const profile = cuisineProfile(restaurant);
  if (!profile) return [];
  const tags = [...profile.tastes];
  // 菜系不辣但菜单里有辣菜：补一条「可选辣」，让标签和筛选口径一致。
  if (!tags.some((tag) => tag.includes('辣')) && tasteEvidence(restaurant, [tastePatterns.spicy])[0]) {
    tags.push('可选辣');
  }
  return tags;
}

function tasteHit(restaurant, key) {
  const profile = cuisineProfile(restaurant);
  if (!profile) return Boolean(tasteEvidence(restaurant, [tastePatterns[key]])[0]);
  if (profile.flavors.includes(key)) return true;
  return key === 'spicy' && tasteTagsOf(restaurant).some((tag) => tag.includes('辣'));
}

function selectedRestaurant(matches) {
  const match = matches.find((restaurant) => restaurant.id === state.selectedId);
  if (match || !stickyResults.has(state.resultType)) return match;
  const restaurant = state.catalog.find((item) => item.id === state.selectedId);
  return restaurant && { ...restaurant, price: restaurantPrice(restaurant) };
}

function candidates() {
  const keys = activeTasteKeys();
  return poolRestaurants().filter((restaurant) => !state.hidden.has(restaurant.id)
    && (restaurant.distance == null || restaurant.distance <= state.radius)
    && (!subsidyOnly.checked || hasSubsidy(restaurant))
    && (!unvisitedOnly.checked || !wasVisited(restaurant))
    && !state.daily.vetoes.includes(restaurant.id)
    && (!challengeOnly.checked || currentChallenge().eligible(restaurant, challengeContext))
    && (!keys.length || keys.every((key) => tasteHit(restaurant, key))));
}

function matchingRestaurants(restaurants, query) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return restaurants.filter((restaurant) => {
    const dishes = restaurant.menu?.items?.map((item) => item.name) ?? [];
    const searchable = [restaurant.name, restaurant.dish, restaurant.address, restaurant.category, ...dishes]
      .join(' ').toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
}

function restaurantDetails(restaurant, includeRating) {
  const details = [];
  if (restaurant.distance != null) {
    details.push('<span class="detail">' + icon('distance') + distanceLabel(restaurant.distance) + '</span>');
  }
  if (includeRating && restaurant.rating) {
    details.push('<span class="detail rating">' + icon('star') + Number(restaurant.rating).toFixed(1) + '</span>');
  }
  const badge = subsidyBadge(restaurant);
  if (!details.length) return badge;
  return '<span class="details">' + details.join('<span class="divider" aria-hidden="true"></span>')
    + badge + '</span>';
}

function directionsLink(restaurant, { label = '用 Apple 地图步行', className = 'secondary' } = {}) {
  const { appleId, location, mapAddress } = restaurant.destination;
  const query = new URLSearchParams({ mode: 'walking' });
  if (appleId && location) {
    query.set('source', state.origin.location.split(',').reverse().join(','));
    query.set('destination', location.split(',').reverse().join(','));
    query.set('destination-place-id', appleId);
  } else {
    query.set('source', state.origin.mapAddress);
    query.set('destination', mapAddress);
  }
  return `<a class="${className}" target="_blank" rel="noopener noreferrer" href="https://maps.apple.com/directions?`
    + escapeHtml(query.toString()) + '">' + icon('near_me') + label + '</a>';
}

function menuButton(restaurant, className) {
  return '<button class="' + className + '" type="button" data-menu="' + escapeHtml(restaurant.id)
    + '" aria-label="' + escapeHtml('查看' + restaurant.name + '的菜单') + '">'
    + icon('restaurant_menu') + '看菜单</button>';
}

function menuRow({ name, price }) {
  return `<li><div class="menu-choice">
      <span class="menu-dish-fig cover-${coverTone(name)}" aria-hidden="true">${escapeHtml([...name][0] ?? '')}</span>
      <span class="menu-dish-text">
        <span class="menu-dish-name">${escapeHtml(name)}</span>
        ${price != null ? '<span class="menu-dish-unit">参考价 ¥' + escapeHtml(price) + '</span>' : ''}
      </span>
    </div></li>`;
}

function openMenu(event) {
  const button = event.target.closest('[data-menu]');
  if (!button) return;
  const restaurant = state.catalog.find((item) => item.id === button.dataset.menu);
  const menu = restaurant.menu;
  byId('menu-title').textContent = restaurant.name;
  const items = (menu?.items ?? []).map((item) => menuRow(item)).join('');
  byId('menu-content').innerHTML = `
    <p class="menu-address">${escapeHtml(restaurant.address)} ${subsidyBadge(restaurant)}</p>
    ${menu ? `<h3 class="menu-group">${escapeHtml(menu.label)}</h3>` : ''}
    ${menu ? `<ul class="menu-items">${items}</ul>`
      : `<p class="menu-empty">暂未收录这家分店的菜单。${restaurant.dish ? ' 主打 ' + escapeHtml(restaurant.dish) + '。' : ''}</p>`}
    ${menu ? `
      <p class="result-sources"><a href="${escapeHtml(menu.source)}" target="_blank" rel="noopener noreferrer">
        ${escapeHtml(menu.sourceLabel)}</a>${menu.note ? ' · ' + escapeHtml(menu.note) : ''}</p>`
      : sourceLinks(restaurant)}`;
  byId('menu-directions').innerHTML = directionsLink(restaurant);
  button.focus({ preventScroll: true });
  menuDialog.showModal();
  menuDialog.focus({ preventScroll: true });
  byId('menu-content').scrollTop = 0;
}

function sourceLinks(restaurant) {
  const links = [];
  if (restaurant.destination.appleId) {
    const query = new URLSearchParams({ 'place-id': restaurant.destination.appleId });
    links.push('<a href="https://maps.apple.com/place?' + escapeHtml(query.toString())
      + '" target="_blank" rel="noopener noreferrer">Apple 地图门店</a>');
  }
  if (restaurant.photo) {
    links.push('<a href="' + escapeHtml(restaurant.photo.source)
      + '" target="_blank" rel="noopener noreferrer">门店相册</a>');
  }
  if (restaurant.dianpingUrl && restaurant.dianpingUrl !== restaurant.photo?.source) {
    links.push('<a href="' + escapeHtml(restaurant.dianpingUrl)
      + '" target="_blank" rel="noopener noreferrer">大众点评菜品图</a>');
  }
  if (restaurant.priceSource) {
    links.push('<a href="' + escapeHtml(restaurant.priceSource)
      + '" target="_blank" rel="noopener noreferrer">参考价格来源</a>');
  }
  return links.length ? '<p class="result-sources">' + links.join(' · ') + '</p>' : '';
}

function noCandidatesMessage() {
  if (state.daily.vetoes.length && poolRestaurants().length === 1) return '唯一的候选今天被否决了，明天再来，或去筛选门店加几家。';
  if (activeTastes().length || unvisitedOnly.checked || challengeOnly.checked) {
    return '没有门店同时符合当前条件，试试调整口味、食材、预算、探索状态或挑战开关。';
  }
  if (!subsidyOnly.checked) return '当前抽签池没有符合预算的餐厅，可以筛选门店或调整预算。';
  const hasSubsidizedRestaurants = poolRestaurants().some(hasSubsidy);
  return hasSubsidizedRestaurants ? '当前预算内没有餐补门店，可以调整预算。'
    : '从筛选门店中选择「有餐补」，找到想加入抽签池的店。';
}

function renderFeatured(matches) {
  const restaurant = selectedRestaurant(matches);
  const blind = Boolean(restaurant) && !state.revealed;
  const blindMode = state.mode === 'blind';
  const remaining = maxDraws - state.daily.draws;
  const cuisine = restaurant && cuisineOf(restaurant);
  const cuisineTags = restaurant ? tasteTagsOf(restaurant) : [];
  let title = restaurant ? escapeHtml(restaurant.name) : (blindMode ? '抽一个盲盒' : '今天吃什么，抽一签');
  let description = restaurant
    ? [...new Set([restaurant.dish, restaurant.category, restaurant.address].filter(Boolean))].join(' · ')
    : (blindMode ? '不放店名，抽中先看线索，猜够了再揭晓。' : '抽一家附近餐厅，决定今天吃什么。');
  if (blind) {
    title = '盲盒已抽出';
    description = cuisine ? `线索：${cuisine}，看看价格和距离再揭晓。` : '线索只有价格和距离，猜猜是哪家。';
  }
  if (!matches.length && !restaurant) description = noCandidatesMessage();
  const fromDraw = restaurant && state.resultType === '抽签结果';
  let label = fromDraw ? (blindMode ? '再抽一个' : '再抽一签') : (blindMode ? '抽个盲盒' : '抽一签');
  if (remaining <= 0) label = blindMode ? '今天的盲盒抽完了' : '今天的签抽完了';
  const evidence = restaurant && !blind && tasteMatchLabel(restaurant);
  const canVeto = fromDraw && state.daily.vetoes.length < maxVetoes && matches.length > 1;
  const cover = blind
    ? '<div class="featured-cover cover-blind" aria-hidden="true"><span class="blind-mark">?</span><span>盲盒</span></div>'
    : dishCover(restaurant);
  const quota = remaining > 0
    ? `今天还能抽 ${remaining} 次${state.daily.vetoes.length < maxVetoes ? ' · 有 1 张否决券' : ''}`
    : '今天的抽签次数用完了。可以在候选里直接选，或玩淘汰赛。';

  featured.innerHTML = `
    ${cover}
    <div class="featured-body">
      ${restaurant ? '<span class="result-label">' + icon('casino') + escapeHtml(blind ? '盲盒' : state.resultType) + '</span>' : ''}
      <h2>${title}</h2>
      <p class="featured-address">${escapeHtml(description)}</p>
      ${restaurant && !blind && cuisine ? '<p class="cuisine-chip featured-cuisine">' + escapeHtml(cuisine) + ' · ' + escapeHtml(cuisineTags.join(' / ')) + '</p>' : ''}
      ${evidence ? '<p class="taste-match">' + escapeHtml(evidence) + '</p>' : ''}
      ${restaurant ? restaurantDetails(restaurant, !blind) : ''}
      ${restaurant && !blind ? sourceLinks(restaurant) : ''}
      <div class="featured-actions">
        ${blind ? '<button class="primary" type="button" data-reveal>揭晓店名</button>' : ''}
        <button class="${blind ? 'secondary' : 'primary'}" type="button" id="draw" ${matches.length && remaining > 0 ? '' : 'disabled'}>${icon('shuffle')}${label}</button>
        ${canVeto ? '<button class="secondary veto-action" type="button" data-veto>否决，免费换一家</button>' : ''}
        ${restaurant && !blind ? menuButton(restaurant, 'secondary') : ''}
        ${restaurant && !blind && state.origin ? directionsLink(restaurant) : ''}
        ${restaurant && !blind ? visitedAction(restaurant) : ''}
        ${restaurant && !blind && wasVisited(restaurant) ? repeatVisitButton(restaurant) : ''}
        ${!matches.length && subsidyOnly.checked && poolRestaurants().length
          ? '<button class="secondary" type="button" data-manage-subsidies>管理餐补门店</button>' : ''}
        ${restaurant && !blind ? '<button class="text-button result-remove" type="button" data-remove-result>移除这家店</button>' : ''}
        ${!matches.length ? '<button class="secondary" type="button" data-open-catalog>筛选门店</button>' : ''}
      </div>
      ${state.origin ? `<p class="draw-quota">${quota}</p>` : ''}
      ${restaurant && !blind && wasVisited(restaurant) ? `<p class="visit-count featured-visit-count">${visitCountLabel(restaurant)}</p>` : ''}
      ${restaurant && !blind ? reviewControls(restaurant) : ''}
    </div>`;
}

function renderPlay(matches) {
  const challenge = currentChallenge();
  const done = state.challenges.has(dayKey());
  const eligible = poolRestaurants().filter((restaurant) => challenge.eligible(restaurant, challengeContext)).length;
  byId('challenge-title').textContent = `今日挑战 · ${challenge.title}`;
  byId('challenge-text').textContent = challenge.text;
  byId('challenge-status').textContent = done ? '✓ 已完成' : `抽签池里有 ${eligible} 家符合`;
  byId('challenge-banner').classList.toggle('is-done', done);
  const streak = streakStats(state.visits);
  byId('play-streak').innerHTML = streak.current
    ? svgIcon('flame', 'streak-icon') + `连续 ${streak.current} 个工作日不重样${streak.today ? '' : ' · 今天点亮一家新店续上'}`
    : svgIcon('flame', 'streak-icon') + '点亮一家店，开始连续打卡';
  byId('mode-duel').disabled = matches.length < 2;
  byId('open-vote').hidden = !state.hasServer;
  byId('open-vote').disabled = matches.filter((restaurant) => !restaurant.custom).length < 2 && !voteRoom;
}

function renderList(matches) {
  if (!matches.length) {
    list.innerHTML = '<p class="list-message">暂无符合当前条件的门店。</p>';
    return;
  }

  const visible = matchingRestaurants(matches, restaurantSearch.value);
  if (!visible.length) {
    list.innerHTML = '<p class="list-message">没有找到匹配的店名或菜品。</p>';
    return;
  }
  const hiddenCount = state.catalog.filter((restaurant) => state.hidden.has(restaurant.id)).length;
  const outCount = outOfPoolRestaurants().length;
  list.innerHTML = visible.map((restaurant) => {
    const cuisine = cuisineOf(restaurant);
    const tags = tasteTagsOf(restaurant);
    return `
    <article>
      <button class="remove-restaurant" type="button" data-remove="${escapeHtml(restaurant.id)}"
        aria-label="移除 ${escapeHtml(restaurant.name)}" title="从名单移除这家店">✕</button>
      <button class="restaurant-button" type="button" data-id="${escapeHtml(restaurant.id)}"
        aria-pressed="${restaurant.id === state.selectedId && state.revealed}">
        <span class="restaurant-body">
          <span class="restaurant-name">${escapeHtml(restaurant.name)}</span>
          ${restaurant.dish ? '<span class="restaurant-dish">' + escapeHtml(restaurant.dish) + '</span>' : ''}
          ${cuisine ? '<span class="cuisine-chip">' + escapeHtml(cuisine) + ' · ' + escapeHtml(tags.join(' / ')) + '</span>' : ''}
          ${restaurantDetails(restaurant, false)}
        </span>
        ${restaurantThumbnail(restaurant)}
      </button>
      <div class="candidate-actions">
        ${menuButton(restaurant, 'text-button candidate-menu')}
        <button class="text-button candidate-pool" type="button" data-out-pool="${escapeHtml(restaurant.id)}">今天不抽它</button>
      </div>
    </article>`;
  }).join('')
    + (outCount && !restaurantSearch.value.trim()
      ? `<p class="restore-hidden">今天不抽的 ${outCount} 家还在名单里 · <button type="button" id="restore-pool">全部加回</button></p>`
      : '')
    + (hiddenCount && !restaurantSearch.value.trim()
      ? `<p class="restore-hidden">已移除 ${hiddenCount} 家门店 · <button type="button" id="restore-hidden">全部恢复</button></p>`
      : '');
}

function renderMode() {
  const mode = state.mode;
  modeSwitch.querySelectorAll('[data-mode]').forEach((button) => {
    button.setAttribute('aria-selected', String(button.dataset.mode === mode));
    button.tabIndex = button.dataset.mode === mode ? 0 : -1;
  });
  featured.hidden = mode === 'duel';
  duelPanel.hidden = mode !== 'duel';
}

function filterSummary() {
  const picked = (name) => {
    const checked = cravings.querySelector(`input[name="${name}"]:checked`);
    return checked?.closest('label')?.textContent.trim() ?? '';
  };
  const tastes = [picked('flavor'), picked('ingredient')].filter((text) => text && text !== '不限');
  const flags = [
    subsidyOnly.checked ? '有餐补' : '',
    unvisitedOnly.checked ? '没吃过' : '',
    challengeOnly.checked ? '挑战店' : '',
  ].filter(Boolean);
  const items = [...tastes, ...flags];
  return { text: items.length ? items.join(' · ') : '不限', count: items.length };
}

function render() {
  const matches = candidates();
  manageSubsidies.disabled = state.catalog.length === 0;
  byId('open-catalog').textContent = `选今天抽哪些`;
  byId('pool-status').innerHTML = `今天抽 <strong>${matches.length}</strong> 家`;
  const summary = filterSummary();
  byId('filter-summary').textContent = summary.text;
  const badge = byId('filter-badge');
  badge.hidden = summary.count === 0;
  badge.textContent = summary.count;
  byId('open-catalog').disabled = state.catalog.length === 0;
  restaurantSearch.disabled = state.catalog.length === 0;
  byId('reset-cravings').hidden = activeTastes().length === 0;
  refreshDaily();
  if (!selectedRestaurant(matches)) state.selectedId = null;
  renderMode();
  renderFeatured(matches);
  renderPlay(matches);
  renderList(matches);
  if (!foodMap.hidden) renderMap();
  if (favoritesDialog?.open) renderFavorites();
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function spin(matches, blind) {
  if (reducedMotion.matches || matches.length < 2) return;
  const heading = featured.querySelector('h2');
  featured.classList.add('is-spinning');
  featured.querySelector('#draw')?.setAttribute('disabled', '');
  for (let step = 0; step < 16; step++) {
    const pick = matches[Math.floor(Math.random() * matches.length)];
    if (heading) heading.textContent = blind ? '？'.repeat(2 + (step % 4)) : pick.name;
    await wait(45 + step * step * 1.1);
  }
  featured.classList.remove('is-spinning');
}

async function draw({ free = false } = {}) {
  if (state.drawing) return;
  refreshDaily();
  if (!free && state.daily.draws >= maxDraws) return;
  const matches = candidates();
  const pool = matches.length > 1 ? matches.filter((restaurant) => restaurant.id !== state.selectedId) : matches;
  const restaurant = pool[Math.floor(Math.random() * pool.length)];
  if (!restaurant) return;
  state.drawing = true;
  if (!free) state.daily.draws += 1;
  state.daily.pick = restaurant.id;
  saveDaily(state.daily);
  const blind = state.mode === 'blind';
  try {
    await spin(matches, blind);
  } finally {
    state.drawing = false;
  }
  state.selectedId = restaurant.id;
  state.resultType = '抽签结果';
  state.revealed = !blind;
  byId('visit-feedback').textContent = '';
  render();
  feedback.textContent = (matches.length === 1 ? '仅有一家符合条件。' : '') + (blind ? '抽到一个盲盒' : '抽到了' + restaurant.name);
  (featured.querySelector('[data-reveal]') ?? byId('draw')).focus({ preventScroll: true });
}

function veto() {
  refreshDaily();
  if (!state.selectedId || state.daily.vetoes.length >= maxVetoes) return;
  const name = state.catalog.find((item) => item.id === state.selectedId)?.name;
  state.daily.vetoes.push(state.selectedId);
  saveDaily(state.daily);
  draw({ free: true }).then(() => {
    if (name) byId('visit-feedback').textContent = `已否决 ${name}，今天不会再抽到它`;
  });
}

function openSubsidyDialog() {
  const pool = new Set(poolRestaurants().map((restaurant) => restaurant.id));
  const restaurants = state.catalog.filter((restaurant) => restaurant.subsidized || hasSubsidy(restaurant) || pool.has(restaurant.id));
  restaurants.sort((a, b) => Number(Boolean(b.subsidized)) - Number(Boolean(a.subsidized)));
  if (state.subsidyCheckedOn) {
    byId('subsidy-date').textContent = '名单核对于 ' + state.subsidyCheckedOn + '。';
  }
  subsidyList.innerHTML = restaurants.map((restaurant) => `
    <label class="subsidy-choice">
      <input type="checkbox" value="${escapeHtml(restaurant.id)}" ${hasSubsidy(restaurant) ? 'checked' : ''}>
      <span>
        <strong>${escapeHtml(restaurant.name)}</strong>
        <span>${escapeHtml(restaurant.address)}${restaurant.subsidized && !restaurant.custom ? ' · iWork 消费地图' : ''}${pool.has(restaurant.id) ? '' : ' · 未入池'}</span>
      </span>
    </label>`).join('');
  subsidyDialog.showModal();
}

document.addEventListener('click', openMenu);

featured.addEventListener('click', (event) => {
  if (event.target.closest('#draw')) draw();
  if (event.target.closest('[data-veto]')) veto();
  if (event.target.closest('[data-reveal]')) {
    state.revealed = true;
    render();
    const restaurant = state.catalog.find((item) => item.id === state.selectedId);
    feedback.textContent = '揭晓：' + (restaurant?.name ?? '');
    byId('draw').focus({ preventScroll: true });
  }
  if (event.target.closest('[data-manage-subsidies]')) openSubsidyDialog();
  if (event.target.closest('[data-open-catalog]')) openCatalog();
  if (event.target.closest('[data-remove-result]')) askRemove(selectedRestaurant(candidates()));
});

manageSubsidies.addEventListener('click', openSubsidyDialog);
subsidyList.addEventListener('change', (event) => {
  const checkbox = event.target;
  const restaurant = state.catalog.find((item) => item.id === checkbox.value);
  if (checkbox.checked === Boolean(restaurant.subsidized)) state.subsidyOverrides.delete(checkbox.value);
  else state.subsidyOverrides.set(checkbox.value, checkbox.checked);

  try {
    localStorage.setItem(subsidyStorage, JSON.stringify(Object.fromEntries(state.subsidyOverrides)));
  } catch {
    subsidyDialog.querySelector('p').textContent = '当前浏览器无法保存名单，勾选在此页面打开期间有效。';
  }
  render();
});

subsidyOnly.addEventListener('change', () => {
  if (state.origin) render();
});

cravings.addEventListener('change', (event) => {
  if (!event.target.matches('input[type="radio"]')) return;
  if (state.origin) render();
});
byId('reset-cravings').addEventListener('click', () => {
  for (const input of cravings.querySelectorAll('input[value=""]')) input.checked = true;
  render();
  cravings.querySelector('input').focus();
});
for (const control of [unvisitedOnly, challengeOnly]) {
  control.addEventListener('change', () => {
    if (state.origin) render();
  });
}


/* ---------- 步骤页：口味与忌口 ---------- */
const tasteDialog = byId('taste-dialog');

const tasteIcons = {
  any: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="m9 12 2 2 4-4"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c3 3.5 5 5.6 5 8.5A5 5 0 0 1 7 11.5C7 9 8.6 7.2 10 5.5c.4 1.6 1.2 2.4 2 3 .1-2 .1-3.6 0-5.5Z"/></svg>',
  lemon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="12" rx="7.5" ry="6" transform="rotate(-20 12 12)"/><path d="M8.4 14.4c2-2.6 5-4.4 7.6-5.2M12 12l-1.6-2.8M12 12l2.8-1.2"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 4C11 4 5 8 5 15a5 5 0 0 0 5 5c7 0 10-6 10-16Z"/><path d="M5.5 19.5C9 15 13 11.6 17 9.5"/></svg>',
  beef: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9c0-2.2 2.7-4 6-4s6 1.8 6 4v6.5c0 1.4-2.7 2.5-6 2.5s-6-1.1-6-2.5V9Z"/><path d="M6 9c1.6-1.4 3.6-2 6-2M4.5 6.5c.6-.5 1.2-.6 2-.4M19.5 6.5c-.6-.5-1.2-.6-2-.4"/><circle cx="9.5" cy="11" r=".9"/><circle cx="14.5" cy="11" r=".9"/></svg>',
  chicken: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4.5a4.5 4.5 0 0 1 0 6.4l-4.6 4.6a4.5 4.5 0 0 1-6.4-6.4l4.6-4.6a4.5 4.5 0 0 1 6.4 0Z"/><path d="m13 13 5.5 5.5M16 16.5l1.8-1.8M18 18.5l1.8-1.8"/></svg>',
  pork: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11a7 7 0 0 1 14 0v3a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-3Z"/><path d="M5 11 3.4 8.6M19 11l1.6-2.4"/><circle cx="9.5" cy="12" r=".9"/><circle cx="14.5" cy="12" r=".9"/><path d="M10.5 15.5h3"/></svg>',
  fish: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12c3-4 6.5-6 10-6 3.2 0 5.6 1.6 7 4-1.4 2.4-3.8 4-7 4-3.5 0-7-2-10-2Z"/><path d="M3 12c1.6 1.6 3.4 2 5 1.4M17.5 10.6 20 13l-2.5 2.4"/><circle cx="8" cy="10.8" r=".8"/></svg>',
};

const tasteCatalog = {
  flavor: [
    { value: '', label: '不限', icon: 'any' },
    { value: 'spicy', label: '辣一点', icon: 'flame' },
    { value: 'sour', label: '酸香', icon: 'lemon' },
    { value: 'mild', label: '清淡', icon: 'leaf' },
  ],
  ingredient: [
    { value: '', label: '不限', icon: 'any' },
    { value: 'beef', label: '牛肉', icon: 'beef' },
    { value: 'chicken', label: '鸡肉', icon: 'chicken' },
    { value: 'pork', label: '猪肉', icon: 'pork' },
    { value: 'seafood', label: '鱼虾', icon: 'fish' },
  ],
};
let tasteTab = 'flavor';

function renderTasteGrid() {
  const query = byId('taste-search').value.trim();
  const current = cravings.querySelector(`input[name="${tasteTab}"]:checked`)?.value ?? '';
  byId('taste-grid').innerHTML = tasteCatalog[tasteTab]
    .filter((item) => !query || item.label.includes(query))
    .map((item) => `<button type="button" class="taste-tile" data-taste="${item.value}"
      aria-pressed="${item.value === current}">${tasteIcons[item.icon]}<span>${item.label}</span></button>`)
    .join('');
}

for (const tab of document.querySelectorAll('[data-taste-tab]')) {
  tab.addEventListener('click', () => {
    tasteTab = tab.dataset.tasteTab;
    for (const other of document.querySelectorAll('[data-taste-tab]')) {
      other.setAttribute('aria-selected', String(other === tab));
    }
    renderTasteGrid();
  });
}

byId('taste-grid').addEventListener('click', (event) => {
  const tile = event.target.closest('[data-taste]');
  if (!tile) return;
  const input = cravings.querySelector(`input[name="${tasteTab}"][value="${tile.dataset.taste}"]`);
  if (!input) return;
  input.checked = true;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  renderTasteGrid();
});

byId('taste-search').addEventListener('input', renderTasteGrid);

byId('taste-unvisited').addEventListener('change', (event) => {
  unvisitedOnly.checked = event.target.checked;
  unvisitedOnly.dispatchEvent(new Event('change', { bubbles: true }));
});

byId('open-taste').addEventListener('click', () => {
  byId('taste-unvisited').checked = unvisitedOnly.checked;
  renderTasteGrid();
  tasteDialog.showModal();
  tasteDialog.focus({ preventScroll: true });
});
byId('taste-done').addEventListener('click', () => tasteDialog.close());

for (const button of document.querySelectorAll('[data-step-close]')) {
  button.addEventListener('click', () => button.closest('dialog')?.close());
}


restaurantSearch.addEventListener('input', () => renderList(candidates()));

list.addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove]');
  if (removeButton) {
    event.stopPropagation();
    askRemove(state.catalog.find((item) => item.id === removeButton.dataset.remove));
    return;
  }
  const outButton = event.target.closest('[data-out-pool]');
  if (outButton) {
    event.stopPropagation();
    const restaurant = state.catalog.find((item) => item.id === outButton.dataset.outPool);
    if (!restaurant) return;
    state.pool.set(restaurant.id, { price: null, included: false });
    savePool();
    if (state.selectedId === restaurant.id) {
      state.selectedId = null;
      state.resultType = '';
      state.revealed = true;
    }
    render();
    byId('visit-feedback').textContent = `今天先不抽「${restaurant.name}」，门店还在名单里，随时能加回。`;
    return;
  }
  if (event.target.closest('#restore-pool')) {
    for (const restaurant of outOfPoolRestaurants()) {
      state.pool.set(restaurant.id, { price: null, included: true });
    }
    savePool();
    render();
    byId('visit-feedback').textContent = '已把今天不抽的门店全部加回。';
    return;
  }
  if (event.target.closest('#restore-hidden')) {
    state.hidden.clear();
    saveHidden();
    render();
    byId('visit-feedback').textContent = '已恢复全部移除的门店。';
    return;
  }
  const button = event.target.closest('button[data-id]');
  if (!button) return;
  state.selectedId = button.dataset.id;
  state.resultType = '已选餐厅';
  state.revealed = true;
  byId('visit-feedback').textContent = '';
  render();
  featured.scrollIntoView({ block: 'nearest' });
  byId('draw').focus({ preventScroll: true });
});

const removeDialog = byId('remove-dialog');
let removeTarget = null;

function isOwnRestaurant(restaurant) {
  if (String(restaurant.id).startsWith('custom-')) return true;
  try {
    const pois = JSON.parse(localStorage.getItem('food-lottery-poi-restaurants') || '[]');
    return Array.isArray(pois) && pois.some((poi) => poi.id === restaurant.id || poi.name === restaurant.name);
  } catch {
    return false;
  }
}

function askRemove(restaurant) {
  if (!restaurant) return;
  removeTarget = restaurant;
  const own = isOwnRestaurant(restaurant);
  byId('remove-name').textContent = restaurant.name;
  byId('remove-note').textContent = own
    ? '这是你自己添加的门店，删除后会从名单里彻底消失，需要重新添加。只想今天不抽它的话，用卡片上的「今天不抽它」。'
    : '会从名单里移走，之后可以在候选列表底部点「全部恢复」找回来。只想今天不抽它的话，用卡片上的「今天不抽它」，门店不会消失。';
  byId('remove-confirm').textContent = own ? '删除' : '从名单移除';
  removeDialog.showModal();
  removeDialog.focus();
}

function dropRestaurant(restaurant) {
  const own = isOwnRestaurant(restaurant);
  state.pool.delete(restaurant.id);
  savePool();
  if (own) {
    // 自己加的门店：从名单和本地存储里彻底删掉。
    if (String(restaurant.id).startsWith('custom-')) {
      state.customRestaurants = state.customRestaurants
        .filter((entry) => entry.id !== restaurant.id && entry.name !== restaurant.name);
      try {
        localStorage.setItem(customStorage, JSON.stringify(state.customRestaurants));
      } catch {
        // Keeps the in-memory list when storage is blocked.
      }
    }
    try {
      const pois = JSON.parse(localStorage.getItem('food-lottery-poi-restaurants') || '[]');
      if (Array.isArray(pois)) {
        const next = pois.filter((poi) => poi.id !== restaurant.id && poi.name !== restaurant.name);
        if (next.length !== pois.length) localStorage.setItem('food-lottery-poi-restaurants', JSON.stringify(next));
      }
    } catch {
      // Ignore unreadable search cache.
    }
    state.catalog = state.catalog.filter((item) => item.id !== restaurant.id);
    state.hidden.delete(restaurant.id);
  } else {
    // 内置门店：只藏起来，随时能恢复。
    state.hidden.add(restaurant.id);
  }
  if (state.selectedId === restaurant.id) {
    state.selectedId = null;
    state.resultType = '';
    state.revealed = true;
  }
  saveHidden();
  render();
  byId('visit-feedback').textContent = own
    ? `${restaurant.name} 已删除。`
    : `${restaurant.name} 已从候选移除，可在列表底部恢复。`;
}

byId('remove-cancel').addEventListener('click', () => removeDialog.close());
byId('remove-confirm').addEventListener('click', () => {
  const target = removeTarget;
  removeDialog.close();
  if (target) dropRestaurant(target);
});
removeDialog.addEventListener('close', () => { removeTarget = null; });

function catalogRow(restaurant, included) {
  const id = escapeHtml(restaurant.id);
  const { appleId, mapAddress } = restaurant.destination;
  const map = appleId
    ? 'https://maps.apple.com/place?' + new URLSearchParams({ 'place-id': appleId })
    : 'https://maps.apple.com/search?' + new URLSearchParams({ query: mapAddress });
  return `<article class="catalog-row">
    ${restaurantThumbnail(restaurant)}
    <div class="catalog-row-main">
      <a href="${escapeHtml(map)}" target="_blank" rel="noopener noreferrer">${escapeHtml(restaurant.name)}</a> ${subsidyBadge(restaurant)}
      <p>${escapeHtml(restaurant.address)}${restaurant.distance == null ? '' : ' · ' + distanceLabel(restaurant.distance)}</p>
      <div class="catalog-row-details">
        ${menuButton(restaurant, 'text-button')}
      </div>
    </div>
    <button type="button" class="secondary catalog-pick ${included ? 'is-included' : ''}" data-pick="${id}">
      ${included ? '已选 ✓' : '选它'}
    </button>
  </article>`;
}

function renderCatalog() {
  const quickAll = byId('quick-all');
  if (quickAll) quickAll.textContent = allVisibleIncluded() ? '取消全选' : '全选';
  const pool = new Set(poolRestaurants().map((restaurant) => restaurant.id));
  const status = catalogStatus.value;
  const matches = matchingRestaurants(state.catalog, catalogSearch.value).filter((restaurant) => {
    if (status === 'included') return pool.has(restaurant.id);
    if (status === 'custom') return restaurant.custom;
    if (status === 'subsidized') return hasSubsidy(restaurant);
    if (status === 'menu') return Boolean(restaurant.menu);
    return true;
  });
  const pages = Math.max(1, Math.ceil(matches.length / catalogPageSize));
  state.catalogPage = Math.min(state.catalogPage, pages - 1);
  const start = state.catalogPage * catalogPageSize;
  catalogList.innerHTML = matches.length
    ? matches.slice(start, start + catalogPageSize).map((restaurant) => catalogRow(restaurant, pool.has(restaurant.id))).join('')
    : '<p class="list-message">没有符合条件的门店。</p>';
  byId('catalog-total').textContent = `显示 ${matches.length} 家 · 已入池 ${pool.size} 家`;
  byId('catalog-page').textContent = `${state.catalogPage + 1} / ${pages}`;
  byId('catalog-prev').disabled = state.catalogPage === 0;
  byId('catalog-next').disabled = state.catalogPage >= pages - 1;
}

function openCatalog() {
  renderCatalog();
  catalogDialog.showModal();
}

function customRestaurant({ id, name, address, dish, price, subsidized }) {
  return {
    id, name, address, dish, price, subsidized, custom: true,
    destination: { mapAddress: ['上海市杨浦区', address, name].join(' ') },
  };
}

function openAddRestaurant() {
  addForm.reset();
  addForm.elements.name.setCustomValidity('');
  addForm.elements.address.setCustomValidity('');
  addDialog.showModal();
}

byId('add-restaurant').addEventListener('click', openAddRestaurant);
byId('quick-add').addEventListener('click', openAddRestaurant);

for (const field of [addForm.elements.name, addForm.elements.address]) {
  field.addEventListener('input', () => field.setCustomValidity(''));
}

addForm.addEventListener('submit', (event) => {
  if (event.submitter?.formMethod === 'dialog') return;
  event.preventDefault();
  const name = addForm.elements.name.value.trim();
  const address = addForm.elements.address.value.trim();
  if (!name || !address) {
    const field = !name ? addForm.elements.name : addForm.elements.address;
    field.setCustomValidity(!name ? '请输入门店名称' : '请输入门店地址');
    field.reportValidity();
    return;
  }
  const dish = addForm.elements.dish.value.trim();
  const entry = { id: 'custom-' + uuid(), name, address, dish, subsidized: addForm.elements.subsidized.checked };
  state.customRestaurants = [...state.customRestaurants, entry];
  try {
    localStorage.setItem(customStorage, JSON.stringify(state.customRestaurants));
  } catch {
    catalogDialog.querySelector('.catalog-intro').textContent = '当前浏览器无法保存名单，新增门店在此页面打开期间有效。';
  }
  state.catalog.unshift(customRestaurant(entry));
  state.pricingId = null;
  addDialog.close();
  if (catalogDialog.open) {
    catalogSearch.value = '';
    catalogStatus.value = 'custom';
    state.catalogPage = 0;
    renderCatalog();
    catalogList.scrollTop = 0;
  } else {
    const feedback = byId('visit-feedback');
    if (feedback) feedback.textContent = `${name} 已加入抽签池，就在候选最上面。`;
  }
  render();
});

function savePool() {
  try {
    localStorage.setItem(poolStorage, JSON.stringify([...state.pool]));
  } catch {
    catalogDialog.querySelector('.catalog-intro').textContent = '当前浏览器无法保存名单，筛选在此页面打开期间有效。';
  }
  renderCatalog();
  render();
}

const filterDialog = byId('filter-dialog');
byId('open-filter').addEventListener('click', () => {
  filterDialog.showModal();
  filterDialog.focus({ preventScroll: true });
});
byId('filter-done').addEventListener('click', () => filterDialog.close());

function likedRestaurants() {
  const liked = new Set();
  for (const restaurant of state.catalog) {
    const id = visitId(restaurant);
    if (state.visits.has(id) && state.reviews.get(reviewKey(id, 'preference')) === 'like') liked.add(restaurant.id);
  }
  return liked;
}

function quickPickTargets(kind) {
  const visible = state.catalog.filter((restaurant) => !state.hidden.has(restaurant.id));
  if (kind === 'all') return visible;
  if (kind === 'none') return [];
  if (kind === 'favorites') {
    const liked = likedRestaurants();
    return visible.filter((restaurant) => liked.has(restaurant.id));
  }
  const count = (restaurant) => state.visits.get(visitId(restaurant))?.length ?? 0;
  if (kind === 'unvisited') return visible.filter((restaurant) => count(restaurant) === 0);
  if (kind === 'visited1') return visible.filter((restaurant) => count(restaurant) === 1);
  if (kind === 'visited2') return visible.filter((restaurant) => count(restaurant) >= 2);
  return [];
}

const quickLabels = {
  all: '全部门店',
  none: '全不选',
  favorites: '已收藏',
  unvisited: '没吃过',
  visited1: '吃过 1 次',
  visited2: '吃过 2 次以上',
};

function allVisibleIncluded() {
  const visible = state.catalog.filter((restaurant) => !state.hidden.has(restaurant.id));
  return visible.length > 0 && visible.every((restaurant) => state.pool.get(restaurant.id)?.included);
}

function applyQuickPick(kind) {
  if (kind === 'all' && allVisibleIncluded()) kind = 'none';
  const picked = quickPickTargets(kind);
  if (!picked.length && kind !== 'none') {
    byId('catalog-feedback').textContent = `名单里没有「${quickLabels[kind]}」的门店，今天的池没动。`;
    return;
  }
  const targets = new Set(picked.map((restaurant) => restaurant.id));
  for (const restaurant of state.catalog) {
    const current = state.pool.get(restaurant.id);
    const included = targets.has(restaurant.id);
    if ((current?.included ?? false) === included) continue;
    state.pool.set(restaurant.id, { price: current?.price ?? null, included });
  }
  savePool();
  state.catalogPage = 0;
  renderCatalog();
  render();
  const count = targets.size;
  byId('catalog-feedback').textContent = kind === 'none'
    ? '已取消全选，今天不抽任何门店。'
    : `已把「${quickLabels[kind]}」的 ${count} 家设为今天抽。`;
}

for (const button of document.querySelectorAll('[data-quick]')) {
  button.addEventListener('click', () => applyQuickPick(button.dataset.quick));
}

byId('open-catalog').addEventListener('click', openCatalog);
byId('pick-pool').addEventListener('click', openCatalog);
for (const control of [catalogSearch, catalogStatus]) {
  control.addEventListener(control === catalogSearch ? 'input' : 'change', () => {
    state.catalogPage = 0;
    state.pricingId = null;
    renderCatalog();
  });
}
for (const [button, direction] of [['catalog-prev', -1], ['catalog-next', 1]]) {
  byId(button).addEventListener('click', () => {
    state.catalogPage += direction;
    state.pricingId = null;
    renderCatalog();
    catalogList.scrollTop = 0;
  });
}
catalogList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-pick]');
  if (!button) return;
  const restaurant = state.catalog.find((item) => item.id === button.dataset.pick);
  const included = state.pool.get(restaurant.id)?.included ?? !restaurant.reviewRequired;
  state.pool.set(restaurant.id, { price: null, included: !included });
  savePool();
  const nextButton = Array.from(catalogList.querySelectorAll('[data-pick]'))
    .find((item) => item.dataset.pick === restaurant.id);
  (nextButton ?? catalogStatus).focus({ preventScroll: true });
});
catalogList.addEventListener('submit', (event) => {
  event.preventDefault();
  state.pricingId = null;
  renderCatalog();
});

function visitedAction(restaurant, inMap = false) {
  const id = escapeHtml(restaurant.id);
  const visited = wasVisited(restaurant);
  if (visited && !inMap) {
    return `<a href="#food-map" class="secondary visit-lit" data-map-show="${id}">✓ 已点亮 · 查看地图</a>`;
  }
  const undoLabel = state.visits.get(visitId(restaurant))?.length > 1 ? '撤销上次' : '撤销点亮';
  return `<button class="${visited ? 'text-button' : 'secondary visit-action'}" type="button" data-visit="${id}"
    data-visit-action="${visited ? 'undo' : 'first'}">${visited ? undoLabel : '☆ 吃过了，点亮'}</button>`;
}

function repeatVisitButton(restaurant) {
  return `<button class="secondary visit-action" type="button" data-repeat-visit="${escapeHtml(restaurant.id)}" data-visit-action="repeat">又吃了一次</button>`;
}

function visitCountLabel(restaurant) {
  return `吃过 ${state.visits.get(visitId(restaurant))?.length ?? 0} 次`;
}

function renderFavorites() {
  const favorites = new Map();
  for (const restaurant of state.catalog) {
    const id = visitId(restaurant);
    if (!wasVisited(restaurant) || state.reviews.get(reviewKey(id, 'preference')) !== 'like') continue;
    const saved = favorites.get(id);
    if (!saved || (!saved.menu && restaurant.menu)) favorites.set(id, restaurant);
  }
  const shops = [...favorites.values()].sort((a, b) => lastOf(state.visits.get(visitId(b))) - lastOf(state.visits.get(visitId(a))));
  byId('favorites-count').textContent = `${shops.length} 家喜欢的店`;
  byId('favorites-empty').hidden = shops.length > 0;
  byId('favorites-list').innerHTML = shops.map((restaurant) => `
    <li class="favorite-shop">
      <div class="favorite-main">
        <h3>${escapeHtml(restaurant.name)}</h3>
        <span class="visit-count">${visitCountLabel(restaurant)}</span>
      </div>
      <p class="favorite-address">${escapeHtml(restaurant.address)}</p>
      <div class="favorite-actions">
        ${directionsLink(restaurant, { label: '立即出发', className: 'primary' })}
        ${menuButton(restaurant, 'secondary')}
        ${repeatVisitButton(restaurant)}
        ${state.visits.get(visitId(restaurant)).length > 1
          ? `<button class="text-button" type="button" data-undo-visit="${escapeHtml(restaurant.id)}" data-visit-action="undo">撤销上次</button>` : ''}
      </div>
    </li>`).join('');
}

byId('open-favorites')?.addEventListener('click', () => {
  byId('favorites-feedback').textContent = '';
  renderFavorites();
  favoritesDialog.showModal();
});

function mapPoint(restaurant) {
  const location = restaurant.destination.location;
  if (!location) return null;
  const point = streetMap.map.latLngToContainerPoint(restaurantLatLng(location));
  if (point.x < 15 || point.y < 15 || point.x > mapBoard.clientWidth - 15 || point.y > mapBoard.clientHeight - 15) return null;
  return point;
}

const vectorIcon = { dessert: 'cafe', sandwich: 'fast_food' };

function renderVectorShops(matches) {
  streetMap.setShops(matches.filter((restaurant) => restaurant.destination.location).map((restaurant) => {
    const [lat, lng] = restaurantLatLng(restaurant.destination.location);
    const id = visitId(restaurant);
    return { type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: {
      id, name: restaurant.name.split(/[（(]/, 1)[0], lit: wasVisited(restaurant), selected: id === state.mapSelectedId,
      icon: vectorIcon[coverTone(restaurant.dish || restaurant.category || restaurant.name)] ?? 'restaurant',
    } };
  }));
}

function renderMapMarkers(matches) {
  if (!streetMap || foodMap.hidden) return;
  if (streetMap.vector) {
    renderVectorShops(matches);
    return;
  }
  const grid = new Map();
  let selectedPoint;
  for (const restaurant of matches) {
    const point = mapPoint(restaurant);
    if (!point) continue;
    if (visitId(restaurant) === state.mapSelectedId) {
      selectedPoint = { restaurant, ...point };
      continue;
    }
    const key = [Math.floor(point.x / 43), Math.floor(point.y / 43)].join(',');
    const group = grid.get(key) ?? [];
    group.push({ restaurant, ...point });
    grid.set(key, group);
  }
  const groups = [...grid.values()].map((points) => ({
    points,
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  }));
  // Adjacent cells can still produce overlapping markers near their shared edge.
  for (let index = 0; index < groups.length; index++) {
    const group = groups[index];
    const radius = group.points.length > 1 ? 16 : 12;
    const overlappingIndex = groups.findIndex((other, otherIndex) => {
      if (otherIndex === index) return false;
      const otherRadius = other.points.length > 1 ? 16 : 12;
      return Math.hypot(group.x - other.x, group.y - other.y) < radius + otherRadius + 2;
    });
    if (overlappingIndex < 0) continue;
    const [other] = groups.splice(overlappingIndex, 1);
    const weight = other.points.length / (group.points.length + other.points.length);
    group.x += (other.x - group.x) * weight;
    group.y += (other.y - group.y) * weight;
    group.points.push(...other.points);
    index = -1;
  }
  if (selectedPoint) groups.push({ points: [selectedPoint], x: selectedPoint.x, y: selectedPoint.y });
  mapMarkers.innerHTML = groups.map(({ points, x, y }) => {
    const { restaurant } = points[0];
    const clustered = points.length > 1;
    const lit = points.filter((point) => wasVisited(point.restaurant)).length;
    const ids = points.map((point) => visitId(point.restaurant));
    const selected = ids.includes(state.mapSelectedId)
      || ids.some((id) => state.mapGroup?.has(id));
    const label = clustered ? `${points.length} 家门店，${lit} 家已点亮`
      : restaurant.name + (lit ? '，已点亮' : '，待探索');
    return `<button class="map-pin${lit ? ' is-lit' : ''}${clustered ? ' map-cluster' : ''}" type="button"
      style="--pin-x:${x.toFixed(1)}px;--pin-y:${y.toFixed(1)}px"
      data-map-ids="${escapeHtml(JSON.stringify(ids))}" aria-label="${escapeHtml(label)}"
      aria-pressed="${selected}" title="${escapeHtml(label)}">${clustered ? points.length : lit ? '✓' : '•'}</button>`;
  }).join('');
}

const streetsCacheStorage = 'food-lottery-streets-cache';

function readStreetsCache() {
  try {
    const streets = JSON.parse(localStorage.getItem(streetsCacheStorage));
    return streets?.layers ? streets : null;
  } catch {
    return null;
  }
}

function writeStreetsCache(streets) {
  try {
    localStorage.setItem(streetsCacheStorage, JSON.stringify(streets));
  } catch {
    // 底图存不下就每次重新拉。
  }
}

// 有本地底图先画出来，再悄悄换成最新版本；没有就带着重试去拉。
async function drawMapBase() {
  const error = byId('street-map-error');
  const status = byId('street-map-status');
  error.hidden = true;
  const cached = readStreetsCache();
  if (cached) {
    drawStreetMap(streetMap.map, cached);
    status.hidden = true;
  } else {
    status.textContent = '街区底图加载中…';
    status.hidden = false;
  }
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const streets = await fetchStreets();
      drawStreetMap(streetMap.map, streets);
      writeStreetsCache(streets);
      status.hidden = true;
      return;
    } catch {
      if (attempt < 2) await wait(500);
    }
  }
  status.hidden = true;
  if (!cached) error.hidden = false;
}

const zoomInButton = byId('map-zoom-in');
const zoomOutButton = byId('map-zoom-out');

function openVectorMap() {
  const element = byId('vector-map');
  element.hidden = false;
  mapBoard.classList.add('is-vector');
  mapBoard.setAttribute('aria-label', '五角场附近门店地图，可拖动、缩放和旋转');
  streetMap = createVectorMap(element, state.origin, state.radius, {
    onSelect(id) {
      state.mapGroup = null;
      state.mapLimit = mapPageSize;
      selectMapRestaurant(id);
    },
    onGroup(ids) {
      state.mapSelectedId = null;
      state.mapGroup = new Set(ids);
      state.mapLimit = mapPageSize;
      renderMap();
    },
    onZoom(atMin, atMax) {
      zoomOutButton.disabled = atMin;
      zoomInButton.disabled = atMax;
    },
    onFail() {
      // 在线瓦片或 WebGL 不可用时，换回项目自带的街区快照。
      element.hidden = true;
      mapBoard.classList.remove('is-vector');
      mapBoard.setAttribute('aria-label', '五角场附近门店地图，北向上');
      openLeafletMap();
      renderMap();
    },
  });
}

function openStreetMap() {
  if (vectorMapAvailable()) {
    try {
      openVectorMap();
      return;
    } catch (error) {
      console.warn('vector map', error);
      byId('vector-map').hidden = true;
      mapBoard.classList.remove('is-vector');
    }
  }
  openLeafletMap();
}

function openLeafletMap() {
  streetMap = createStreetMap(byId('street-map'), state.origin, state.radius);
  const { map } = streetMap;
  function refreshPins() {
    mapMarkers.hidden = false;
    renderMapMarkers(mapMatches);
    zoomInButton.disabled = map.getZoom() >= map.getMaxZoom();
    zoomOutButton.disabled = map.getZoom() <= map.getMinZoom();
  }
  let pinsTimer = 0;
  map.on('movestart', () => {
    mapMarkers.hidden = true;
    clearTimeout(pinsTimer);
    // 手指滑动被打断时 moveend 可能不触发，兜底把标记放回来
    pinsTimer = setTimeout(refreshPins, 1500);
  });
  map.on('moveend zoomend', () => {
    clearTimeout(pinsTimer);
    refreshPins();
  });
  refreshPins();
  drawMapBase();
}

zoomInButton.addEventListener('click', () => {
  if (streetMap?.vector) streetMap.zoomIn();
  else streetMap?.map.zoomIn(1, { animate: false });
});
zoomOutButton.addEventListener('click', () => {
  if (streetMap?.vector) streetMap.zoomOut();
  else streetMap?.map.zoomOut(1, { animate: false });
});
byId('map-reset-view').addEventListener('click', () => streetMap?.reset());
byId('street-map-retry').addEventListener('click', () => {
  if (streetMap?.vector) return;
  clearStreetMap(streetMap.map);
  drawMapBase();
});

// 待探索的店给「去探索」，已点亮的店给「宠幸旧爱」，都直接打开步行导航。
function goAction(restaurant, className = 'primary') {
  const visited = wasVisited(restaurant);
  return directionsLink(restaurant, {
    label: visited ? '宠幸旧爱' : '去探索',
    className: className + (visited ? ' go-revisit' : ' go-explore'),
  });
}

function mapPopup(restaurant) {
  const visited = wasVisited(restaurant);
  const facts = [restaurant.dish, restaurant.price != null ? '人均 ¥' + restaurant.price : '',
    restaurant.distance != null ? distanceLabel(restaurant.distance) : ''].filter(Boolean).join(' · ');
  return `<div class="shop-pop">
    <span class="visit-label${visited ? ' is-lit' : ''}">${visited ? '已点亮 · ' + visitCountLabel(restaurant) : '待探索'}</span>
    <h3>${escapeHtml(restaurant.name)}</h3>
    ${facts ? `<p>${escapeHtml(facts)}</p>` : ''}
    <div class="shop-pop-actions">${goAction(restaurant)}${menuButton(restaurant, 'secondary')}</div>
  </div>`;
}

function restaurantVisitLabel(restaurant) {
  const visited = wasVisited(restaurant);
  return `<span class="visit-label${visited ? ' is-lit' : ''}">${visited ? '已点亮' : '待探索'}</span>`;
}

function renderMapDetail(restaurant) {
  mapDetail.hidden = !restaurant;
  if (!restaurant) {
    mapDetail.replaceChildren();
    return;
  }
  const time = state.visits.get(visitId(restaurant))?.[0];
  mapDetail.innerHTML = `
    <div class="map-detail-main">
      ${restaurantThumbnail(restaurant)}
      <div>
        ${restaurantVisitLabel(restaurant)}
        <h3 id="map-detail-name" tabindex="-1">${escapeHtml(restaurant.name)}</h3>
        <p>${escapeHtml(restaurant.address)}</p>
      </div>
    </div>
    <p>${[
      time ? visitCountLabel(restaurant) : '',
      time ? '点亮于 ' + visitDate.format(time) : '',
      restaurant.distance != null ? distanceLabel(restaurant.distance) : '',
      restaurant.destination.location ? '' : '暂无地图坐标',
    ].filter(Boolean).join(' · ')}</p>
    <div class="map-detail-actions">
      ${goAction(restaurant)}
      ${menuButton(restaurant, 'secondary')}
      ${visitedAction(restaurant, true)}
      ${time ? repeatVisitButton(restaurant) : ''}
    </div>
    ${reviewControls(restaurant)}`;
}

function renderAchievements() {
  const panel = byId('map-achievements');
  if (!panel) return;
  const count = state.visits.size;
  let current = null;
  for (const milestone of achievementMilestones) {
    if (milestone.count <= count) current = milestone;
  }
  const next = achievementMilestones.find((milestone) => milestone.count > count);
  byId('achievement-title').textContent = current ? `称号 · ${current.title}` : '点亮成就';
  byId('achievement-next').textContent = next
    ? `再点亮 ${next.count - count} 家，解锁「${next.title}」`
    : `已点亮 ${count} 家，称号全部解锁`;
  byId('achievement-milestones').innerHTML = achievementMilestones.map((milestone) => {
    const unlocked = milestone.count <= count;
    return `<li class="${unlocked ? 'is-unlocked' : ''}" ${milestone === current ? 'aria-current="step"' : ''}>
      <span class="achievement-marker" aria-hidden="true">${unlocked ? '✓' : '◇'}</span>
      <span class="achievement-name">${milestone.title}</span>
      <span class="achievement-count"><span class="sr-only">${unlocked ? '已解锁，点亮' : '待解锁，需点亮'}</span>${milestone.count} 家</span>
    </li>`;
  }).join('');
  const progress = badgeProgress();
  byId('achievement-badge-count').textContent = `${state.badges.size} / ${achievementBadges.length} 已解锁`;
  byId('achievement-badge-list').innerHTML = achievementBadges.map((badge) => {
    const unlocked = state.badges.has(badge.id);
    let status = `${progress[badge.id]} / ${badge.count} ${badge.unit}`;
    if (badge.id === 'spicy' && progress.mild) status = `${progress.spicy} 家辣 · ${progress.mild} 家清淡`;
    return `<li class="${unlocked ? 'is-unlocked' : ''}">
      <span class="badge-icon" aria-hidden="true">${svgIcon(badge.icon)}</span>
      <div><h3>${badge.title}</h3><p>${badge.rule}</p></div>
      <p class="badge-status">${unlocked ? '✓ 已解锁' : status}</p>
    </li>`;
  }).join('');
  const areas = areaProgress(uniqueLocations(state.catalog), wasVisited);
  const conquered = areas.filter((area) => area.lit === area.total).length;
  byId('area-count').textContent = `${conquered} / ${areas.length} 已制霸`;
  byId('area-list').innerHTML = areas.map((area) => {
    const complete = area.lit === area.total;
    return `<li class="${complete ? 'is-unlocked' : ''}">
      <span class="badge-icon" aria-hidden="true">${svgIcon(complete ? 'crown' : 'pin')}</span>
      <div><h3>${escapeHtml(area.name)}${complete ? '制霸' : ''}</h3>
        <progress value="${area.lit}" max="${area.total}" aria-label="${escapeHtml(area.name)}点亮进度"></progress></div>
      <p class="badge-status">${complete ? '✓ 全部点亮' : `${area.lit} / ${area.total} 家`}</p>
    </li>`;
  }).join('');
  panel.hidden = false;
}

function renderMap() {
  if (!streetMap) openStreetMap();
  const scope = mapScope.value === 'pool' ? poolRestaurants() : state.catalog;
  const orderedScope = [...scope].reverse();
  const locations = [...new Map(orderedScope.map((restaurant) => [visitId(restaurant), restaurant])).values()].reverse();
  const lit = locations.filter(wasVisited).length;
  if (streetMap.vector) {
    const litShops = uniqueLocations(state.catalog).filter((restaurant) => wasVisited(restaurant) && restaurant.destination.location);
    const litIds = new Set(litShops.map(visitId));
    if (mapLitIds && !reducedMotion.matches) {
      streetMap.pulse(litShops.filter((restaurant) => !mapLitIds.has(visitId(restaurant)))
        .map((restaurant) => restaurantLatLng(restaurant.destination.location)));
    }
    mapLitIds = litIds;
    streetMap.setFog(litShops.map((restaurant) => restaurantLatLng(restaurant.destination.location)));
  }
  const progress = byId('map-progress');
  progress.max = Math.max(1, locations.length);
  progress.value = lit;
  byId('map-progress-count').textContent = lit + ' / ' + locations.length;
  byId('map-unvisited').textContent = `${locations.length - lit} 家待探索`;
  const openFavorites = byId('open-favorites');
  if (openFavorites) openFavorites.disabled = !state.origin;
  renderAchievements();
  const status = mapFilter.value;
  const matches = matchingRestaurants(locations, mapSearch.value)
    .filter((restaurant) => status === 'all' || wasVisited(restaurant) === (status === 'visited'));
  if (status === 'visited') {
    matches.sort((a, b) => lastOf(state.visits.get(visitId(b))) - lastOf(state.visits.get(visitId(a))));
  }
  const visible = state.mapGroup ? matches.filter((restaurant) => state.mapGroup.has(visitId(restaurant))) : matches;
  const selected = visible.find((restaurant) => visitId(restaurant) === state.mapSelectedId);
  if (!selected) state.mapSelectedId = null;
  mapMatches = matches;
  if (centerMapSelection) {
    centerMapSelection = false;
    const location = selected?.destination.location;
    if (location && streetMap.vector) {
      streetMap.focus(restaurantLatLng(location));
      streetMap.popup(restaurantLatLng(location), mapPopup(selected), visitId(selected));
    } else if (location) {
      const { map } = streetMap;
      map.setView(restaurantLatLng(location), Math.max(16.5, map.getZoom()), { animate: false });
    }
  }
  renderMapMarkers(mapMatches);
  if (selected && streetMap.vector) streetMap.refreshPopup(visitId(selected), mapPopup(selected));
  renderMapDetail(selected);
  byId('map-clear-group').hidden = !state.mapGroup;
  byId('map-list-title').textContent = state.mapGroup ? '这组门店' : '附近门店';
  const unplaced = visible.filter((restaurant) => !restaurant.destination.location).length;
  byId('map-result-count').textContent = `${visible.length} 家门店` + (unplaced ? ` · ${unplaced} 家暂无坐标` : '');
  byId('map-more').hidden = true;
  mapList.innerHTML = visible.length ? visible.map((restaurant) => {
    const id = visitId(restaurant);
    return `<button class="map-row" data-map-restaurant="${escapeHtml(id)}" type="button" aria-pressed="${id === state.mapSelectedId}">
      ${restaurantThumbnail(restaurant)}
      <span class="map-row-text">
        <span class="map-row-name">${escapeHtml(restaurant.name)}</span>
        <span class="map-row-address">${escapeHtml(restaurant.address)}</span>
      </span>
      ${restaurantVisitLabel(restaurant)}
    </button>`;
  }).join('') : '<p class="list-message">没有符合当前筛选的门店。</p>';
}

function resizeStreetMap() {
  if (streetMap.vector) streetMap.resize();
  else streetMap.map.invalidateSize({ pan: false });
}

function syncView(focusHeading = false) {
  const showMap = location.hash === '#food-map';
  foodMap.hidden = !showMap;
  byId('draw-view').hidden = showMap;
  byId('draw-nav').setAttribute('aria-current', showMap ? 'false' : 'page');
  byId('map-nav').setAttribute('aria-current', showMap ? 'page' : 'false');
  if (showMap && streetMap) resizeStreetMap();
  if (state.origin) render();
  if (focusHeading) {
    window.scrollTo(0, 0);
    byId(showMap ? 'map-title' : 'draw-title').focus({ preventScroll: true });
  }
}

function selectMapRestaurant(id) {
  state.mapSelectedId = id;
  centerMapSelection = true;
  renderMap();
  byId('map-detail-name')?.focus();
}

featured.addEventListener('click', (event) => {
  const link = event.target.closest('[data-map-show]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const restaurant = state.catalog.find((item) => item.id === link.dataset.mapShow);
  state.mapSelectedId = visitId(restaurant);
  centerMapSelection = true;
  state.mapGroup = null;
  mapSearch.value = '';
  mapScope.value = 'all';
  mapFilter.value = 'all';
});

function changeVisitHistory(id, action) {
  const key = visitPrefix + id;
  const update = () => {
    let history = state.visits.get(id) ?? [];
    try {
      if (!unsavedVisits.has(id)) history = parseVisits(localStorage.getItem(key));
    } catch {
      // Fall back to the in-memory history.
    }
    const previousCount = history.length;
    const changed = action === 'first' ? !previousCount : previousCount > 0;
    if (changed) history = action === 'undo' ? history.slice(0, -1) : [...history, Date.now()];
    if (history.length) state.visits.set(id, history);
    else state.visits.delete(id);
    if (changed) {
      try {
        if (history.length) localStorage.setItem(key, JSON.stringify(history));
        else localStorage.removeItem(key);
        unsavedVisits.delete(id);
      } catch {
        unsavedVisits.add(id);
      }
    }
    return { changed, previousCount, count: history.length, saved: !unsavedVisits.has(id) };
  };
  return navigator.locks ? navigator.locks.request(key, update).catch(update) : update();
}

document.addEventListener('click', async (event) => {
  const reviewButton = event.target.closest('[data-review]');
  if (reviewButton) {
    const restaurant = state.catalog.find((item) => item.id === reviewButton.dataset.review);
    const container = foodMap.hidden ? featured : mapDetail;
    const selector = `[data-review="${CSS.escape(restaurant.id)}"]`;
    openReview(restaurant, () => container.querySelector(selector)
      ?? (foodMap.hidden ? unvisitedOnly : byId('map-list-title')));
    return;
  }
  const button = event.target.closest('[data-visit-action]');
  if (!button || button.disabled) return;
  const { visit, repeatVisit, undoVisit, visitAction } = button.dataset;
  const restaurant = state.catalog.find((item) => item.id === (visit ?? repeatVisit ?? undoVisit));
  if (!restaurant) return;
  const inFavorites = Boolean(button.closest('#favorites-dialog'));
  button.disabled = true;
  let result;
  try {
    result = await changeVisitHistory(visitId(restaurant), visitAction);
  } finally {
    button.disabled = false;
  }
  const { changed, previousCount, count, saved } = result;
  const firstVisit = changed && previousCount === 0;
  let message = `${restaurant.name} · ${visitCountLabel(restaurant)}`;
  if (firstVisit) message = `点亮了 ${restaurant.name}`;
  if (changed && visitAction === 'undo') {
    message = count ? `已撤销上次 · ${message}` : `已撤销 ${restaurant.name} 的点亮记录`;
  }
  if (!saved) message += '（当前浏览器无法保存，此次打开期间有效）';
  const milestone = firstVisit && achievementMilestones.find(({ count }) => count === state.visits.size);
  const today = dayKey();
  const challenge = currentChallenge();
  if (changed && visitAction !== 'undo' && !state.challenges.has(today)
    && challenge.done(restaurant, { first: firstVisit }, challengeContext)) {
    state.challenges.set(today, challenge.id);
    saveCompletedChallenge(today, challenge.id);
    message += ` · 完成今日挑战「${challenge.title}」`;
  }
  const unlocked = awardBadges();
  if (milestone) unlocked.unshift(milestone.title);
  const achievement = unlocked.length ? `解锁「${unlocked.join('」「')}」` : '';
  if (achievement) message += ` · ${achievement}`;
  byId(inFavorites ? 'favorites-feedback' : foodMap.hidden ? 'visit-feedback' : 'map-feedback').textContent = message;
  render();
  const escapedId = CSS.escape(restaurant.id);
  const repeatSelector = `[data-repeat-visit="${escapedId}"]`;
  const nextFocus = () => {
    if (inFavorites && favoritesDialog.open) {
      const row = byId('favorites-list');
      return (undoVisit && row.querySelector(`[data-undo-visit="${escapedId}"]`))
        || row.querySelector(repeatSelector) || byId('favorites-title');
    }
    const container = foodMap.hidden ? featured : mapDetail;
    const repeatButton = repeatVisit && container.querySelector(repeatSelector);
    if (repeatButton) return repeatButton;
    return foodMap.hidden
      ? featured.querySelector('[data-map-show], [data-visit]') ?? unvisitedOnly
      : mapDetail.querySelector('[data-visit]') ?? byId('map-list-title');
  };
  if (firstVisit && !reviewOptions.some((option) => isReviewOptionSelected(restaurant, option))) {
    openReview(restaurant, nextFocus, { optional: true, achievement });
  } else {
    nextFocus().focus({ preventScroll: true });
  }
});

window.addEventListener('storage', (event) => {
  if (event.storageArea !== localStorage) return;
  const visitsChanged = !event.key || event.key.startsWith(visitPrefix);
  const reviewsChanged = !event.key || event.key.startsWith(reviewPrefix);
  const badgesChanged = !event.key || event.key.startsWith(badgePrefix);
  if (visitsChanged) {
    const saved = loadVisits();
    for (const id of unsavedVisits) {
      if (state.visits.has(id)) saved.set(id, state.visits.get(id));
      else saved.delete(id);
    }
    state.visits = saved;
  }
  if (reviewsChanged) {
    state.reviews = loadReviews();
    if (reviewDialog.open) syncReviewOptions();
  }
  if (badgesChanged) state.badges = loadBadges();
  if (state.origin && (visitsChanged || reviewsChanged || badgesChanged)) {
    if (visitsChanged || reviewsChanged) awardBadges();
    render();
  }
});

mapMarkers.addEventListener('click', (event) => {
  const pin = event.target.closest('[data-map-ids]');
  if (!pin) return;
  const ids = JSON.parse(pin.dataset.mapIds);
  state.mapLimit = mapPageSize;
  if (ids.length === 1) {
    state.mapGroup = null;
    selectMapRestaurant(ids[0]);
    return;
  }
  state.mapSelectedId = null;
  state.mapGroup = new Set(ids);
  const { map } = streetMap;
  const center = map.containerPointToLatLng([parseFloat(pin.style.getPropertyValue('--pin-x')), parseFloat(pin.style.getPropertyValue('--pin-y'))]);
  map.setView(center, map.getZoom() + 1, { animate: false });
  renderMap();
  byId('map-list-title').focus();
});

mapList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-map-restaurant]');
  if (button) selectMapRestaurant(button.dataset.mapRestaurant);
});

byId('map-clear-group').addEventListener('click', () => {
  state.mapGroup = null;
  state.mapLimit = mapPageSize;
  streetMap.reset();
  renderMap();
  byId('map-list-title').focus({ preventScroll: true });
});

byId('map-more').addEventListener('click', () => {
  const firstNew = state.mapLimit;
  state.mapLimit += mapPageSize;
  renderMap();
  mapList.children[firstNew]?.focus({ preventScroll: true });
});

for (const control of [mapSearch, mapScope, mapFilter]) {
  control.addEventListener(control === mapSearch ? 'input' : 'change', () => {
    if (!state.origin) return;
    state.mapGroup = null;
    state.mapLimit = mapPageSize;
    renderMap();
  });
}

new ResizeObserver(() => {
  if (!foodMap.hidden && streetMap) resizeStreetMap();
}).observe(mapBoard);
window.addEventListener('hashchange', () => syncView(true));
syncView();

const nearbyCacheStorage = 'food-lottery-nearby-cache-v2';
const mediaCacheStorage = 'food-lottery-nearby-media-v1';

function readJsonCache(key, valid) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && valid(value) ? value : null;
  } catch {
    return null;
  }
}

function writeJsonCache(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 存不下就算了，下次照常走网络。
  }
}

function readNearbyCache() {
  return readJsonCache(nearbyCacheStorage, (payload) => Array.isArray(payload?.catalog) && payload.catalog.length > 0);
}

function writeNearbyCache(payload) {
  writeJsonCache(nearbyCacheStorage, { ...payload, cachedAt: Date.now() });
}

async function requestJson(url, validate, timeout = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const payload = await response.json();
    if (!validate(payload)) throw new Error('Empty payload');
    return payload;
  } finally {
    clearTimeout(timer);
  }
}

async function requestNearby(url, timeout = 9000) {
  return requestJson(url, (payload) => Array.isArray(payload?.catalog) && payload.catalog.length > 0, timeout);
}

// 图片、菜单、外链单独放一个文件，首屏只拉名单，先把 505 家渲染出来。
function applyMedia(media) {
  let merged = 0;
  for (const restaurant of state.catalog) {
    const bag = media[restaurant.id];
    if (!bag) continue;
    if (bag.photo) restaurant.photo = bag.photo;
    if (bag.priceSource) restaurant.priceSource = bag.priceSource;
    if (bag.menu) restaurant.menu = bag.menu;
    merged += 1;
  }
  if (!merged) return false;
  if (!state.drawing) render();
  if (favoritesDialog?.open) renderFavorites();
  return true;
}

async function loadMedia() {
  const cached = readJsonCache(mediaCacheStorage, (media) => media && typeof media === 'object' && Object.keys(media).length > 0);
  if (cached && applyMedia(cached)) return;
  try {
    const media = await requestJson(new URL('./nearby.media.json', import.meta.url).href, (value) => value && typeof value === 'object');
    writeJsonCache(mediaCacheStorage, media);
    applyMedia(media);
  } catch {
    // 图片加载失败不影响抽签和地图。
  }
}

// The Node server provides /api/nearby; the static GitHub Pages build ships nearby.json instead.
// 每份源拉两次，第二次带时间戳绕开缓存里的坏响应。
async function loadNearbyPayload() {
  const sources = [];
  if (!location.hostname.endsWith('github.io')) sources.push(new URL('./api/nearby', location.href).href);
  const staticUrl = new URL('./nearby.json', import.meta.url).href;
  sources.push(staticUrl, `${staticUrl}?retry=${Date.now()}`);
  for (const url of sources) {
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const payload = await requestNearby(url);
        return { payload, fromServer: url.includes('/api/nearby') };
      } catch {
        if (attempt < 2) await wait(600);
      }
    }
  }
  return null;
}

function showLoadFailure() {
  const body = featured.querySelector('.featured-body');
  if (!body) return;
  body.innerHTML = '<h2>门店没加载出来</h2><p class="featured-address">网络不太稳，点重试再拉一次。</p>';
  const actions = document.createElement('div');
  actions.className = 'featured-actions';
  const retry = document.createElement('button');
  retry.className = 'primary retry';
  retry.type = 'button';
  retry.textContent = '重试';
  retry.addEventListener('click', async () => {
    retry.disabled = true;
    retry.textContent = '正在重试';
    await loadRestaurants();
  });
  actions.append(retry);
  body.append(actions);
  byId('map-unvisited').textContent = '门店加载失败';
  byId('map-retry').hidden = false;
}

async function loadRestaurants() {
  byId('map-retry').hidden = true;
  if (!state.origin) byId('map-unvisited').textContent = '正在加载门店';
  const heading = featured.querySelector('h2');
  if (heading && state.catalog.length === 0) heading.textContent = '正在加载附近门店';
  featured.setAttribute('aria-busy', 'true');
  try {
    const loaded = await loadNearbyPayload();
    state.hasServer = Boolean(loaded?.fromServer);
    const payload = loaded?.payload ?? readNearbyCache();
    if (!payload) throw new Error('Restaurant list unavailable');
    const { origin, radius, source, restaurants = [], catalog, message, subsidyCheckedOn } = payload;
    Object.assign(state, { origin, radius, catalog: catalog || restaurants, subsidyCheckedOn });
    if (source === 'amap') {
      const listedNames = new Set(state.catalog.map((restaurant) => restaurant.name.replace(/[（）()]/g, '')));
      state.catalog = [
        ...state.catalog,
        ...restaurants.filter((restaurant) => !listedNames.has(restaurant.name.replace(/[（）()]/g, ''))),
      ].sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    }
    state.catalog = [...[...state.customRestaurants].reverse().map(customRestaurant), ...state.catalog];
    writeNearbyCache({ origin, radius, source, restaurants, catalog: payload.catalog, message, subsidyCheckedOn });
    // 下面两步出问题不该把整页拖垮：存不进就只在本页生效，徽章算错就不显示。
    try {
      if (state.pool.size === 0) {
        for (const restaurant of state.catalog) {
          state.pool.set(restaurant.id, { price: null, included: true });
        }
        savePool();
      }
    } catch {
      // 池子写不进去也继续渲染。
    }
    try {
      awardBadges();
    } catch {
      // 徽章是附属品。
    }
    const note = source === 'amap'
      ? '门店来自 Apple 地图和高德地图 · 距离为直线距离'
      : '门店来自 Apple 地图 · 距离为直线距离';
    byId('source-note').textContent = [message, note, '晚餐餐补来自 iWork 消费地图', '步行路线由 Apple 地图提供'].filter(Boolean).join(' · ');
    render();
    openVoteFromHash();
    loadMedia();
  } catch {
    if (state.catalog.length) feedback.textContent = '页面渲染出错了，刷新一下试试。';
    else showLoadFailure();
  } finally {
    featured.setAttribute('aria-busy', 'false');
  }
}

byId('map-retry').addEventListener('click', loadRestaurants);
loadRestaurants();

// Knockout: pick winners pair by pair until one restaurant remains.
function startDuel() {
  const matches = candidates();
  if (matches.length < 2) return false;
  const size = Math.min(8, 2 ** Math.floor(Math.log2(matches.length)));
  duel = { round: shuffle(matches).slice(0, size), winners: [], index: 0 };
  renderDuel();
  return true;
}

function setMode(mode) {
  if (mode === state.mode) return;
  if (mode === 'duel' && !startDuel()) {
    feedback.textContent = '至少要有两家门店才能开淘汰赛。';
    return;
  }
  state.mode = mode;
  if (mode !== 'duel') duel = null;
  if (mode !== 'blind' && state.selectedId) state.revealed = true;
  render();
}

function roundName(size) {
  return { 2: '决赛', 4: '半决赛', 8: '八强赛' }[size] ?? `${size} 强`;
}

function duelCard(restaurant, side) {
  return `<button class="duel-card" type="button" data-duel-pick="${side}">
    ${restaurantThumbnail(restaurant)}
    <span class="duel-name">${escapeHtml(restaurant.name)}</span>
    <span class="duel-meta">${escapeHtml([restaurant.dish,
      restaurant.distance != null ? distanceLabel(restaurant.distance) : ''].filter(Boolean).join(' · '))}</span>
    ${wasVisited(restaurant) ? '<span class="visit-label is-lit">已点亮</span>' : ''}
  </button>`;
}

function renderDuel() {
  const { round, index } = duel;
  const matchCount = round.length / 2;
  byId('duel-round').textContent = `${roundName(round.length)} · 第 ${index / 2 + 1} / ${matchCount} 场`;
  byId('duel-cards').innerHTML = duelCard(round[index], 0) + '<span class="duel-vs" aria-hidden="true">VS</span>' + duelCard(round[index + 1], 1);
  byId('duel-cards').querySelector('button').focus();
}

byId('duel-cards').addEventListener('click', (event) => {
  const button = event.target.closest('[data-duel-pick]');
  if (!button || !duel) return;
  duel.winners.push(duel.round[duel.index + Number(button.dataset.duelPick)]);
  duel.index += 2;
  if (duel.index < duel.round.length) return renderDuel();
  if (duel.winners.length > 1) {
    duel = { round: duel.winners, winners: [], index: 0 };
    return renderDuel();
  }
  const [champion] = duel.winners;
  duel = null;
  state.mode = 'draw';
  state.selectedId = champion.id;
  state.resultType = '淘汰赛冠军';
  state.revealed = true;
  byId('visit-feedback').textContent = '';
  render();
  feedback.textContent = '淘汰赛冠军是' + champion.name;
  featured.scrollIntoView({ block: 'nearest' });
  byId('draw').focus({ preventScroll: true });
});
modeSwitch.addEventListener('click', (event) => {
  const button = event.target.closest('[data-mode]');
  if (!button) return;
  setMode(button.dataset.mode);
});
byId('duel-restart').addEventListener('click', () => {
  startDuel();
});

// Group vote rooms live on the local server, so they work for anyone who can reach it.
function voterId() {
  try {
    let id = localStorage.getItem(voterStorage);
    if (!id) localStorage.setItem(voterStorage, id = uuid());
    return id;
  } catch {
    return (voterId.memory ??= uuid());
  }
}

function myVotes(roomId) {
  try {
    return JSON.parse(localStorage.getItem(votePrefix + roomId)) ?? [];
  } catch {
    return [];
  }
}

async function roomRequest(path, body) {
  const response = await fetch(new URL('.' + path, location.href), body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  } : undefined);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || '投票服务暂时不可用。');
  return data;
}

function voteLink(id) {
  return `${location.origin}${location.pathname}#vote=${id}`;
}

function renderVote(message = '') {
  const room = voteRoom;
  const status = byId('vote-status');
  status.textContent = message;
  if (!room) {
    byId('vote-share').hidden = true;
    byId('vote-list').innerHTML = '';
    byId('vote-finish').hidden = true;
    return;
  }
  const picks = new Set(myVotes(room.id));
  const top = Math.max(0, ...room.candidates.map((candidate) => room.votes[candidate.id] ?? 0));
  byId('vote-share').hidden = false;
  byId('vote-link').value = voteLink(room.id);
  byId('vote-summary').textContent = `${room.voters} 人已投 · 每人最多选 3 家 · 房间 12 小时后失效`;
  byId('vote-list').innerHTML = room.candidates.map((candidate) => {
    const votes = room.votes[candidate.id] ?? 0;
    return `<li><label class="vote-choice${votes && votes === top ? ' is-leading' : ''}">
      <input type="checkbox" value="${escapeHtml(candidate.id)}" ${picks.has(candidate.id) ? 'checked' : ''}>
      <span class="vote-name">${escapeHtml(candidate.name)}</span>
      <span class="vote-meta">${escapeHtml([candidate.dish].filter(Boolean).join(' · '))}</span>
      <strong class="vote-count">${votes} 票</strong>
      <span class="vote-bar" style="--share:${room.voters ? votes / room.voters : 0}" aria-hidden="true"></span>
    </label></li>`;
  }).join('');
  byId('vote-finish').hidden = top === 0;
}

async function refreshVote() {
  if (!voteRoom || !voteDialog.open) return;
  try {
    voteRoom = await roomRequest(`/api/rooms/${encodeURIComponent(voteRoom.id)}`);
    if (!voteDialog.contains(document.activeElement) || !document.activeElement.matches('#vote-list input')) renderVote();
  } catch (error) {
    byId('vote-status').textContent = error.message;
  }
}

async function openVote(roomId) {
  voteRoom = null;
  renderVote(roomId ? '正在进入投票房间…' : '正在创建投票房间…');
  if (!voteDialog.open) voteDialog.showModal();
  try {
    if (roomId) {
      voteRoom = await roomRequest(`/api/rooms/${encodeURIComponent(roomId)}`);
    } else {
      const ids = shuffle(candidates().filter((restaurant) => !restaurant.custom)).slice(0, 6).map((restaurant) => restaurant.id);
      voteRoom = await roomRequest('/api/rooms', { ids });
      history.replaceState(null, '', '#vote=' + voteRoom.id);
    }
    renderVote(roomId ? '勾选想吃的店，选完自动保存。' : '把链接发给同事，大家同时勾选。');
  } catch (error) {
    renderVote(error.message + (location.protocol === 'file:' ? '' : ' 投票需要用 node server.mjs 启动的服务。'));
  }
  clearInterval(voteTimer);
  voteTimer = setInterval(refreshVote, 4000);
}

byId('open-vote').addEventListener('click', () => openVote());
byId('vote-list').addEventListener('change', async (event) => {
  const input = event.target;
  const picks = [...byId('vote-list').querySelectorAll('input:checked')].map((box) => box.value);
  if (picks.length > 3) {
    input.checked = false;
    byId('vote-status').textContent = '最多选 3 家。';
    return;
  }
  try {
    voteRoom = await roomRequest(`/api/rooms/${encodeURIComponent(voteRoom.id)}/vote`, { voter: voterId(), picks });
    try {
      localStorage.setItem(votePrefix + voteRoom.id, JSON.stringify(picks));
    } catch {
      // The server still keeps the vote.
    }
    renderVote(picks.length ? `已投 ${picks.length} 家` : '已撤回投票');
    byId('vote-list').querySelector(`input[value="${CSS.escape(input.value)}"]`)?.focus();
  } catch (error) {
    input.checked = !input.checked;
    byId('vote-status').textContent = error.message;
  }
});
byId('vote-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(byId('vote-link').value);
    byId('vote-status').textContent = '链接已复制';
  } catch {
    byId('vote-link').select();
    byId('vote-status').textContent = '请手动复制链接';
  }
});
byId('vote-finish').addEventListener('click', () => {
  const top = Math.max(...voteRoom.candidates.map((candidate) => voteRoom.votes[candidate.id] ?? 0));
  const leaders = voteRoom.candidates.filter((candidate) => (voteRoom.votes[candidate.id] ?? 0) === top);
  const winner = leaders[Math.floor(Math.random() * leaders.length)];
  voteDialog.close();
  state.selectedId = winner.id;
  state.resultType = '投票结果';
  state.revealed = true;
  render();
  feedback.textContent = `票数最高的是${winner.name}` + (leaders.length > 1 ? '（平票随机）' : '');
  byId('visit-feedback').textContent = leaders.length > 1 ? `${leaders.length} 家平票，随机选了 ${winner.name}` : '';
});
voteDialog.addEventListener('close', () => {
  clearInterval(voteTimer);
  if (location.hash.startsWith('#vote=')) history.replaceState(null, '', location.pathname);
});

// Monthly recap built from local visit history.
function recapData(offset) {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  start.setMonth(start.getMonth() + offset);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 1);
  const stores = new Map(uniqueLocations(state.catalog).map((restaurant) => [visitId(restaurant), restaurant]));
  const visits = [];
  for (const [id, history] of state.visits) {
    history.forEach((time, index) => {
      if (time >= start && time < end) visits.push({ id, time, first: index === 0, restaurant: stores.get(id) });
    });
  }
  const counts = new Map();
  const cuisines = new Map();
  for (const visit of visits) {
    counts.set(visit.id, (counts.get(visit.id) ?? 0) + 1);
    const cuisine = visit.restaurant && cuisineOf(visit.restaurant);
    if (cuisine) cuisines.set(cuisine, (cuisines.get(cuisine) ?? 0) + 1);
  }
  const known = visits.filter((visit) => visit.restaurant);
  const top = [...counts].sort((a, b) => b[1] - a[1])[0];
  const farthest = known.filter((visit) => visit.restaurant.distance != null)
    .sort((a, b) => b.restaurant.distance - a.restaurant.distance)[0]?.restaurant;
  const challengeCount = [...state.challenges.keys()].filter((date) => {
    const time = new Date(date + 'T12:00').getTime();
    return time >= start && time < end;
  }).length;
  return {
    label: `${start.getFullYear()} 年 ${start.getMonth() + 1} 月`,
    meals: visits.length,
    stores: counts.size,
    newStores: visits.filter((visit) => visit.first).length,
    cuisine: [...cuisines].sort((a, b) => b[1] - a[1])[0]?.[0],
    top: top && top[1] > 1 ? { name: stores.get(top[0])?.name ?? '一家店', count: top[1] } : null,
    farthest,
    subsidy: known.filter((visit) => hasSubsidy(visit.restaurant)).length,
    challenges: challengeCount,
    isCurrent: offset === 0,
  };
}

function recapLines(data) {
  return [
    ['吃了', `${data.meals} 顿`],
    ['去过', `${data.stores} 家店`],
    ['新点亮', `${data.newStores} 家`],
    ['最常吃', data.cuisine ?? '—'],
    ['回头最多', data.top ? `${data.top.name} · ${data.top.count} 次` : '—'],
    ['最远去了', data.farthest ? `${data.farthest.name} · ${distanceLabel(data.farthest.distance)}` : '—'],
    ['用餐补', `${data.subsidy} 次`],
    ['完成挑战', `${data.challenges} 次`],
  ];
}

function renderRecap() {
  const data = recapData(recapOffset);
  byId('recap-month').textContent = data.label;
  byId('recap-next').disabled = recapOffset >= 0;
  byId('recap-card').innerHTML = data.meals ? `
    <p class="recap-headline">${data.isCurrent ? '这个月到目前为止' : '这个月'}，你在五角场吃了 <strong>${data.meals}</strong> 顿</p>
    <dl class="recap-stats">${recapLines(data).slice(1).map(([term, value]) =>
      `<div><dt>${term}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`
    : '<p class="list-message">这个月还没有点亮记录。吃过后点「吃过了，点亮」，这里会自动统计。</p>';
  byId('recap-copy').disabled = !data.meals;
  byId('recap-status').textContent = '';
}

byId('open-recap').addEventListener('click', () => {
  recapOffset = 0;
  renderRecap();
  recapDialog.showModal();
});
for (const [id, step] of [['recap-prev', -1], ['recap-next', 1]]) {
  byId(id).addEventListener('click', () => {
    recapOffset = Math.min(0, recapOffset + step);
    renderRecap();
  });
}
byId('recap-copy').addEventListener('click', async () => {
  const data = recapData(recapOffset);
  const text = [`今天吃什么 · ${data.label}回顾`, ...recapLines(data).map(([term, value]) => `${term}：${value}`)].join('\n');
  try {
    await navigator.clipboard.writeText(text);
    byId('recap-status').textContent = '已复制，可以直接发给同事';
  } catch {
    byId('recap-status').textContent = '浏览器不允许复制';
  }
});

function openVoteFromHash() {
  if (!state.hasServer) return;
  const match = location.hash.match(/^#vote=([a-z0-9]{6,12})$/);
  if (match && voteRoom?.id !== match[1]) openVote(match[1]);
}
window.addEventListener('hashchange', openVoteFromHash);
