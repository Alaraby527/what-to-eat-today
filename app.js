import { createStreetMap, loadStreetMap, restaurantLatLng } from './streetmap.js';

const byId = (id) => document.getElementById(id);
const budget = byId('budget');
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
  { id: 'spicy', icon: '🌶️', title: '吃辣专家', count: 5, unit: '家', rule: '至少 5 家已点亮门店评过口味，口味评价全是「辣」' },
  { id: 'mild', icon: '🍵', title: '清淡派', count: 5, unit: '家', rule: '给 5 家已点亮门店标上「清淡」' },
  { id: 'favorites', icon: '💛', title: '回头客清单', count: 5, unit: '家', rule: '给 5 家已点亮门店标上「喜欢」' },
  { id: 'cuisines', icon: '🧭', title: '百味探索家', count: 4, unit: '种', rule: '点亮 4 种不同菜系，按门店资料识别' },
  { id: 'reviews', icon: '📝', title: '美食笔记家', count: 8, unit: '家', rule: '给 8 家已点亮门店同时评口味和喜好' },
];
const cuisinePatterns = [
  /川菜|川味|四川菜|重庆小面/,
  /湘菜|湘味|湖南(?:小饭店|菜|小炒)/,
  /粤菜|粤味|广式|港式|潮汕/,
  /本帮|沪菜|上海菜/,
  /云南(?:菜|米线|小锅|铜锅|生烫)|滇菜/,
  /贵州(?:菜|酸汤)|黔菜/,
  /西北菜|新疆菜|兰州(?:牛肉面|拉面)|陕西(?:菜|手工面)/,
  /日料|日式|日本料理/,
  /韩餐|韩式|韩国料理/,
  /泰餐|泰式|泰国料理/,
  /越南菜|越式|越南(?:河粉|料理)/,
  /意大利菜|意大利料理|意式/,
];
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
    return new Map(Object.entries(JSON.parse(localStorage.getItem(dishStorage)) ?? {})
      .filter(([, value]) => Array.isArray(value) && value.every((name) => typeof name === 'string')));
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
        && (validPrice(saved.price) || (!saved.included && saved.price === null))) {
        pool.set(id, saved);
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
      && typeof entry.name === 'string' && typeof entry.address === 'string' && validPrice(entry.price)) : [];
  } catch {
    return [];
  }
}

function validPrice(price) {
  return Number.isFinite(price) && price > 0 && price <= 50;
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
  pool: loadPool(),
  catalogPage: 0,
  pricingId: null,
  selectedId: null,
  resultType: '',
  subsidyCheckedOn: null,
  subsidyOverrides: loadSubsidies(),
  chosenDishes: loadDishes(),
  visits: loadVisits(),
  reviews: loadReviews(),
  badges: loadBadges(),
  mapSelectedId: null,
  mapGroup: null,
  mapLimit: mapPageSize,
};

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
  const progress = { spicy: 0, mild: 0, favorites: 0, cuisines: 0, reviews: 0 };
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
    const cuisine = cuisinePatterns.findIndex((pattern) => pattern.test(text));
    if (cuisine < 0) continue;
    countedStores.add(id);
    cuisines.add(cuisine);
  }
  progress.cuisines = cuisines.size;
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

function distanceLabel(meters) {
  return meters < 1000 ? meters + ' 米' : Number((meters / 1000).toFixed(2)) + ' 公里';
}

function restaurantPhoto(restaurant, featured = false) {
  if (!restaurant.photo) return '';
  const { url, thumbnail = url, alt } = restaurant.photo;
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
  return `<span class="thumbnail-cover cover-${tone}" aria-hidden="true">
    ${icon('restaurant_menu')}${restaurantPhoto(restaurant)}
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

function poolRestaurants() {
  return state.catalog.flatMap((restaurant) => {
    const included = state.pool.get(restaurant.id)?.included ?? !restaurant.reviewRequired;
    const price = restaurantPrice(restaurant);
    return included && validPrice(price)
      ? [{ ...restaurant, price, manualPrice: restaurant.custom || !validPrice(restaurant.price) }] : [];
  });
}

function activeTastes() {
  return Array.from(cravings.querySelectorAll('input:checked'), (input) => tastePatterns[input.value]).filter(Boolean);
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

function candidates() {
  const patterns = activeTastes();
  return poolRestaurants().filter((restaurant) => restaurant.price <= Number(budget.value)
    && (restaurant.distance == null || restaurant.distance <= state.radius)
    && (!subsidyOnly.checked || hasSubsidy(restaurant))
    && (!unvisitedOnly.checked || !wasVisited(restaurant))
    && (!patterns.length || tasteEvidence(restaurant, patterns).every(Boolean)));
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
  const pricePrefix = restaurant.manualPrice ? '自填人均 ¥' : '人均约 ¥';
  const details = ['<span class="detail price">' + pricePrefix + restaurant.price + '</span>'];
  if (restaurant.distance != null) {
    details.push('<span class="detail">' + icon('distance') + distanceLabel(restaurant.distance) + '</span>');
  }
  if (includeRating && restaurant.rating) {
    details.push('<span class="detail rating">' + icon('star') + Number(restaurant.rating).toFixed(1) + '</span>');
  }
  return '<span class="details">' + details.join('<span class="divider" aria-hidden="true"></span>')
    + subsidyBadge(restaurant) + '</span>';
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

function chosenDishLabel(restaurant) {
  const names = state.chosenDishes.get(restaurant.id);
  return names?.length ? '已选菜品 · ' + names.join('、') : '';
}

function openMenu(event) {
  const button = event.target.closest('[data-menu]');
  if (!button) return;
  const restaurant = state.catalog.find((item) => item.id === button.dataset.menu);
  const menu = restaurant.menu;
  const chosenDishes = state.chosenDishes.get(restaurant.id) ?? [];
  byId('menu-title').textContent = restaurant.name;
  const items = (menu?.items ?? []).map(({ name, price }) => `
    <li><label class="menu-choice">
      <input type="checkbox" name="dish" value="${escapeHtml(name)}" ${chosenDishes.includes(name) ? 'checked' : ''}>
      <span>${escapeHtml(name)}</span>${price != null ? '<strong>¥' + escapeHtml(price) + '</strong>' : ''}
    </label></li>`).join('');
  byId('menu-content').innerHTML = `
    <p class="menu-address">${escapeHtml(restaurant.address)} ${subsidyBadge(restaurant)}</p>
    ${menu ? `<h3>${escapeHtml(menu.label)}</h3>`
      : `<p class="menu-empty">暂未收录这家分店的菜单。${restaurant.dish ? ' 主打 ' + escapeHtml(restaurant.dish) + '。' : ''}</p>`}
    <form id="menu-form" data-restaurant="${escapeHtml(restaurant.id)}">
      ${menu ? '<ul class="menu-items">' + items + '</ul>' : `
        <label class="menu-custom">
          <span>自填菜名</span>
          <input name="dish" type="text" maxlength="60" value="${escapeHtml(chosenDishes[0])}">
        </label>`}
    </form>
    ${menu ? `
      <p class="result-sources"><a href="${escapeHtml(menu.source)}" target="_blank" rel="noopener noreferrer">
        ${escapeHtml(menu.sourceLabel)}</a>${menu.note ? ' · ' + escapeHtml(menu.note) : ''}</p>`
      : sourceLinks(restaurant)}`;
  byId('menu-selection').textContent = chosenDishLabel(restaurant);
  byId('menu-directions').innerHTML = directionsLink(restaurant);
  button.focus({ preventScroll: true });
  menuDialog.showModal();
  byId('menu-content').scrollTop = 0;
}

menuDialog.addEventListener('submit', (event) => {
  const form = event.target;
  if (form.id !== 'menu-form') return;
  event.preventDefault();
  const selected = new FormData(form).getAll('dish').map((name) => name.trim()).filter(Boolean);
  const restaurant = state.catalog.find((item) => item.id === form.dataset.restaurant);
  if (selected.length) state.chosenDishes.set(restaurant.id, selected);
  else state.chosenDishes.delete(restaurant.id);
  const selection = byId('menu-selection');
  selection.textContent = chosenDishLabel(restaurant) || '已清空菜品选择';
  try {
    localStorage.setItem(dishStorage, JSON.stringify(Object.fromEntries(state.chosenDishes)));
  } catch {
    selection.textContent += '（本次页面有效）';
  }
  for (const label of document.querySelectorAll('[data-chosen-dish]')) {
    if (label.dataset.chosenDish === restaurant.id) label.textContent = chosenDishLabel(restaurant);
  }
});

function chosenDishMarkup(restaurant, className) {
  return `<span class="${className} chosen-dish" data-chosen-dish="${escapeHtml(restaurant.id)}">${escapeHtml(chosenDishLabel(restaurant))}</span>`;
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
  if (activeTastes().length || unvisitedOnly.checked) {
    return '没有门店同时符合当前条件，试试调整口味、食材、预算或探索状态。';
  }
  if (!subsidyOnly.checked) return '当前抽签池没有符合预算的餐厅，可以筛选门店或调整预算。';
  const hasSubsidizedRestaurants = poolRestaurants().some(hasSubsidy);
  return hasSubsidizedRestaurants ? '当前预算内没有餐补门店，可以调整预算。'
    : '从筛选门店中选择「有餐补」，找到想加入抽签池的店。';
}

function renderFeatured(matches) {
  const restaurant = matches.find((item) => item.id === state.selectedId);
  const title = restaurant ? escapeHtml(restaurant.name) : '今天吃什么，抽一签';
  let description = restaurant
    ? [...new Set([restaurant.dish, restaurant.category, restaurant.address].filter(Boolean))].join(' · ')
    : '抽一家附近餐厅，决定今天吃什么。';
  if (!matches.length) description = noCandidatesMessage();
  const label = state.resultType === '抽签结果' && restaurant ? '再抽一签' : '抽一签';
  const evidence = restaurant && tasteMatchLabel(restaurant);

  featured.innerHTML = `
    ${dishCover(restaurant)}
    <div class="featured-body">
      ${restaurant ? '<span class="result-label">' + icon('casino') + state.resultType + '</span>' : ''}
      <h2>${title}</h2>
      <p class="featured-address">${escapeHtml(description)}</p>
      ${evidence ? '<p class="taste-match">' + escapeHtml(evidence) + '</p>' : ''}
      ${restaurant ? chosenDishMarkup(restaurant, 'featured-address') : ''}
      ${restaurant ? restaurantDetails(restaurant, true) : ''}
      ${restaurant ? sourceLinks(restaurant) : ''}
      <div class="featured-actions">
        <button class="primary" type="button" id="draw" ${matches.length ? '' : 'disabled'}>${icon('shuffle')}${label}</button>
        ${restaurant ? menuButton(restaurant, 'secondary') : ''}
        ${restaurant && state.origin ? directionsLink(restaurant) : ''}
        ${restaurant ? visitedAction(restaurant) : ''}
        ${restaurant && wasVisited(restaurant) ? repeatVisitButton(restaurant) : ''}
        ${!matches.length && subsidyOnly.checked && poolRestaurants().length
          ? '<button class="secondary" type="button" data-manage-subsidies>管理餐补门店</button>' : ''}
        ${!matches.length ? '<button class="secondary" type="button" data-open-catalog>筛选门店</button>' : ''}
      </div>
      ${restaurant && wasVisited(restaurant) ? `<p class="visit-count featured-visit-count">${visitCountLabel(restaurant)}</p>` : ''}
      ${restaurant ? reviewControls(restaurant) : ''}
    </div>`;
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
  list.innerHTML = visible.map((restaurant) => `
    <article>
      <button class="restaurant-button" type="button" data-id="${escapeHtml(restaurant.id)}"
        aria-pressed="${restaurant.id === state.selectedId}">
        <span class="restaurant-body">
          <span class="restaurant-name">${escapeHtml(restaurant.name)}</span>
          ${restaurant.dish ? '<span class="restaurant-dish">' + escapeHtml(restaurant.dish) + '</span>' : ''}
          ${activeTastes().length ? '<span class="taste-match">' + escapeHtml(tasteMatchLabel(restaurant)) + '</span>' : ''}
          ${chosenDishMarkup(restaurant, 'restaurant-dish')}
          ${restaurantDetails(restaurant, false)}
        </span>
        ${restaurantThumbnail(restaurant)}
      </button>
      ${menuButton(restaurant, 'text-button candidate-menu')}
    </article>`).join('');
}

function render() {
  const matches = candidates();
  manageSubsidies.disabled = state.catalog.length === 0;
  byId('open-catalog').textContent = `筛选 ${state.catalog.length} 家门店`;
  byId('open-catalog').disabled = state.catalog.length === 0;
  restaurantSearch.disabled = state.catalog.length === 0;
  byId('reset-cravings').hidden = activeTastes().length === 0;
  if (!matches.some((restaurant) => restaurant.id === state.selectedId)) state.selectedId = null;
  byId('total').innerHTML = '<strong>' + matches.length + '</strong> 家可抽';
  renderFeatured(matches);
  renderList(matches);
  if (!foodMap.hidden) renderMap();
  if (favoritesDialog?.open) renderFavorites();
}

function draw() {
  const matches = candidates();
  const pool = matches.length > 1 ? matches.filter((restaurant) => restaurant.id !== state.selectedId) : matches;
  const restaurant = pool[Math.floor(Math.random() * pool.length)];
  if (!restaurant) return;
  state.selectedId = restaurant.id;
  state.resultType = '抽签结果';
  byId('visit-feedback').textContent = '';
  render();
  feedback.textContent = (matches.length === 1 ? '仅有一家符合条件。' : '') + '抽到了' + restaurant.name;
  byId('draw').focus({ preventScroll: true });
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
  if (event.target.closest('[data-manage-subsidies]')) openSubsidyDialog();
  if (event.target.closest('[data-open-catalog]')) openCatalog();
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

budget.addEventListener('change', () => {
  if (state.origin) render();
});

cravings.addEventListener('change', () => {
  if (state.origin) render();
});
byId('reset-cravings').addEventListener('click', () => {
  for (const input of cravings.querySelectorAll('input[value=""]')) input.checked = true;
  render();
  cravings.querySelector('input').focus();
});
unvisitedOnly.addEventListener('change', () => {
  if (state.origin) render();
});

restaurantSearch.addEventListener('input', () => renderList(candidates()));

list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-id]');
  if (!button) return;
  state.selectedId = button.dataset.id;
  state.resultType = '已选餐厅';
  byId('visit-feedback').textContent = '';
  render();
  featured.scrollIntoView({ block: 'nearest' });
  byId('draw').focus({ preventScroll: true });
});

function catalogRow(restaurant, included) {
  const id = escapeHtml(restaurant.id);
  const price = restaurantPrice(restaurant);
  const pricePrefix = restaurant.custom || !validPrice(restaurant.price) ? '自填人均 ¥' : '人均约 ¥';
  const priceLabel = validPrice(price) ? pricePrefix + price : '人均待核价';
  const { appleId, mapAddress } = restaurant.destination;
  const map = appleId
    ? 'https://maps.apple.com/place?' + new URLSearchParams({ 'place-id': appleId })
    : 'https://maps.apple.com/search?' + new URLSearchParams({ query: mapAddress });
  const pricing = state.pricingId === restaurant.id;
  return `<article class="catalog-row">
    ${restaurantThumbnail(restaurant)}
    <div class="catalog-row-main">
      <a href="${escapeHtml(map)}" target="_blank" rel="noopener noreferrer">${escapeHtml(restaurant.name)}</a> ${subsidyBadge(restaurant)}
      <p>${escapeHtml(restaurant.address)}${restaurant.distance == null ? '' : ' · ' + distanceLabel(restaurant.distance)}</p>
      ${chosenDishMarkup(restaurant, 'restaurant-dish')}
      <div class="catalog-row-details">
        <p class="${validPrice(price) ? '' : 'catalog-unpriced'}">${priceLabel}</p>
        ${menuButton(restaurant, 'text-button')}
      </div>
    </div>
    ${pricing ? `<form class="catalog-price" data-id="${id}">
      <input name="price" type="number" aria-label="人均价格（元）" min="0.01" max="50" step="0.01" placeholder="人均 ¥" required>
      <button class="primary" type="submit">加入</button>
    </form>` : `<button type="button" class="secondary catalog-pick ${included ? 'catalog-remove' : ''}" data-pick="${id}">
      ${included ? '移出抽签池' : validPrice(price) ? '加入抽签池' : '填价加入'}
    </button>`}
  </article>`;
}

function renderCatalog() {
  const pool = new Set(poolRestaurants().map((restaurant) => restaurant.id));
  const status = catalogStatus.value;
  const matches = matchingRestaurants(state.catalog, catalogSearch.value).filter((restaurant) => {
    if (status === 'included') return pool.has(restaurant.id);
    if (status === 'custom') return restaurant.custom;
    if (status === 'subsidized') return hasSubsidy(restaurant);
    if (status === 'menu') return Boolean(restaurant.menu);
    const price = restaurantPrice(restaurant);
    if (status === 'known') return validPrice(price);
    if (status === 'unknown') return !validPrice(price);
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

byId('add-restaurant').addEventListener('click', () => {
  addForm.reset();
  addForm.elements.name.setCustomValidity('');
  addForm.elements.address.setCustomValidity('');
  addDialog.showModal();
});

for (const field of [addForm.elements.name, addForm.elements.address]) {
  field.addEventListener('input', () => field.setCustomValidity(''));
}

addForm.addEventListener('submit', (event) => {
  if (event.submitter?.formMethod === 'dialog') return;
  event.preventDefault();
  const name = addForm.elements.name.value.trim();
  const address = addForm.elements.address.value.trim();
  const price = addForm.elements.price.valueAsNumber;
  if (!name || !address) {
    const field = !name ? addForm.elements.name : addForm.elements.address;
    field.setCustomValidity(!name ? '请输入门店名称' : '请输入门店地址');
    field.reportValidity();
    return;
  }
  if (!validPrice(price)) return;

  const dish = addForm.elements.dish.value.trim();
  const entry = { id: 'custom-' + crypto.randomUUID(), name, address, dish, price, subsidized: addForm.elements.subsidized.checked };
  state.customRestaurants = [...state.customRestaurants, entry];
  try {
    localStorage.setItem(customStorage, JSON.stringify(state.customRestaurants));
  } catch {
    catalogDialog.querySelector('.catalog-intro').textContent = '当前浏览器无法保存名单，新增门店在此页面打开期间有效。';
  }
  state.catalog.unshift(customRestaurant(entry));
  catalogSearch.value = '';
  catalogStatus.value = 'custom';
  state.catalogPage = 0;
  state.pricingId = null;
  addDialog.close();
  renderCatalog();
  catalogList.scrollTop = 0;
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

byId('open-catalog').addEventListener('click', openCatalog);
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
  const price = restaurantPrice(restaurant);
  if (validPrice(price)) {
    const included = state.pool.get(restaurant.id)?.included ?? !restaurant.reviewRequired;
    state.pool.set(restaurant.id, { price, included: !included });
    savePool();
    const nextButton = Array.from(catalogList.querySelectorAll('[data-pick]'))
      .find((item) => item.dataset.pick === restaurant.id);
    (nextButton ?? catalogStatus).focus({ preventScroll: true });
  } else {
    state.pricingId = restaurant.id;
    renderCatalog();
    catalogList.querySelector('.catalog-price input')?.focus();
  }
});
catalogList.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  const price = form.elements.price.valueAsNumber;
  if (!validPrice(price)) return;
  state.pool.set(form.dataset.id, { price, included: true });
  state.pricingId = null;
  savePool();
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
  const shops = [...favorites.values()].sort((a, b) => state.visits.get(visitId(b)).at(-1) - state.visits.get(visitId(a)).at(-1));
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

function renderMapMarkers(matches) {
  if (!streetMap || foodMap.hidden) return;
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

async function drawMapBase() {
  const error = byId('street-map-error');
  error.hidden = true;
  try {
    await loadStreetMap(streetMap.map);
  } catch {
    error.hidden = false;
  }
}

function openStreetMap() {
  streetMap = createStreetMap(byId('street-map'), state.origin, state.radius);
  const { map, reset } = streetMap;
  const zoomIn = byId('map-zoom-in');
  const zoomOut = byId('map-zoom-out');
  function refreshPins() {
    mapMarkers.hidden = false;
    renderMapMarkers(mapMatches);
    zoomIn.disabled = map.getZoom() >= map.getMaxZoom();
    zoomOut.disabled = map.getZoom() <= map.getMinZoom();
  }
  map.on('movestart', () => { mapMarkers.hidden = true; });
  map.on('moveend', refreshPins);
  zoomIn.addEventListener('click', () => map.zoomIn(1, { animate: false }));
  zoomOut.addEventListener('click', () => map.zoomOut(1, { animate: false }));
  byId('map-reset-view').addEventListener('click', reset);
  byId('street-map-retry').addEventListener('click', drawMapBase);
  refreshPins();
  drawMapBase();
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
      ${visitedAction(restaurant, true)}
      ${time ? repeatVisitButton(restaurant) : ''}
      ${menuButton(restaurant, 'secondary')}
      ${directionsLink(restaurant)}
    </div>
    ${reviewControls(restaurant)}`;
}

function renderAchievements() {
  const panel = byId('map-achievements');
  if (!panel) return;
  const count = state.visits.size;
  const current = achievementMilestones.findLast((milestone) => milestone.count <= count);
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
      <span class="badge-icon" aria-hidden="true">${badge.icon}</span>
      <div><h3>${badge.title}</h3><p>${badge.rule}</p></div>
      <p class="badge-status">${unlocked ? '✓ 已解锁' : status}</p>
    </li>`;
  }).join('');
  panel.hidden = false;
}

function renderMap() {
  if (!streetMap) openStreetMap();
  const scope = mapScope.value === 'pool' ? poolRestaurants() : state.catalog;
  const locations = [...new Map(scope.toReversed().map((restaurant) => [visitId(restaurant), restaurant])).values()].reverse();
  const lit = locations.filter(wasVisited).length;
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
    matches.sort((a, b) => state.visits.get(visitId(b)).at(-1) - state.visits.get(visitId(a)).at(-1));
  }
  const visible = state.mapGroup ? matches.filter((restaurant) => state.mapGroup.has(visitId(restaurant))) : matches;
  const selected = visible.find((restaurant) => visitId(restaurant) === state.mapSelectedId);
  if (!selected) state.mapSelectedId = null;
  mapMatches = matches;
  if (centerMapSelection) {
    centerMapSelection = false;
    const location = selected?.destination.location;
    if (location) {
      const { map } = streetMap;
      map.setView(restaurantLatLng(location), Math.max(16.5, map.getZoom()), { animate: false });
    }
  }
  renderMapMarkers(mapMatches);
  renderMapDetail(selected);
  byId('map-clear-group').hidden = !state.mapGroup;
  byId('map-list-title').textContent = state.mapGroup ? '这组门店' : '附近门店';
  const unplaced = visible.filter((restaurant) => !restaurant.destination.location).length;
  byId('map-result-count').textContent = `${visible.length} 家门店` + (unplaced ? ` · ${unplaced} 家暂无坐标` : '');
  byId('map-more').hidden = visible.length <= state.mapLimit;
  mapList.innerHTML = visible.length ? visible.slice(0, state.mapLimit).map((restaurant) => {
    const id = visitId(restaurant);
    return `<button class="map-row" data-map-restaurant="${escapeHtml(id)}" type="button" aria-pressed="${id === state.mapSelectedId}">
      <span class="map-row-name">${escapeHtml(restaurant.name)}</span>
      ${restaurantVisitLabel(restaurant)}
      <span class="map-row-address">${escapeHtml(restaurant.address)}</span>
    </button>`;
  }).join('') : '<p class="list-message">没有符合当前筛选的门店。</p>';
}

function syncView(focusHeading = false) {
  const showMap = location.hash === '#food-map';
  foodMap.hidden = !showMap;
  byId('draw-view').hidden = showMap;
  byId('draw-nav').setAttribute('aria-current', showMap ? 'false' : 'page');
  byId('map-nav').setAttribute('aria-current', showMap ? 'page' : 'false');
  if (showMap && streetMap) streetMap.map.invalidateSize({ pan: false });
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
  if (!foodMap.hidden && streetMap) streetMap.map.invalidateSize({ pan: false });
}).observe(mapBoard);
window.addEventListener('hashchange', () => syncView(true));
syncView();

async function loadRestaurants() {
  byId('map-retry').hidden = true;
  if (!state.origin) byId('map-unvisited').textContent = '正在加载门店';
  try {
    const response = await fetch(new URL('./nearby.json', import.meta.url));
    if (!response.ok) throw new Error('Restaurant list unavailable');
    const { origin, radius, source, restaurants, catalog, message, subsidyCheckedOn } = await response.json();
    Object.assign(state, { origin, radius, catalog: catalog || restaurants, subsidyCheckedOn });
    if (source === 'amap') {
      const listedNames = new Set(state.catalog.map((restaurant) => restaurant.name.replace(/[（）()]/g, '')));
      state.catalog = [
        ...state.catalog,
        ...restaurants.filter((restaurant) => !listedNames.has(restaurant.name.replace(/[（）()]/g, ''))),
      ].sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    }
    state.catalog = [...state.customRestaurants.toReversed().map(customRestaurant), ...state.catalog];
    awardBadges();
    const note = source === 'amap'
      ? '门店来自 Apple 地图和高德地图 · 距离为直线距离'
      : '门店来自 Apple 地图 · 公开人均参考价来自百度地图 · 距离为直线距离';
    byId('source-note').textContent = [message, note, '晚餐餐补来自 iWork 消费地图', '步行路线由 Apple 地图提供'].filter(Boolean).join(' · ');
    render();
  } catch {
    featured.querySelector('h2').textContent = '候选餐厅加载失败';
    const retry = document.createElement('button');
    retry.className = 'primary retry';
    retry.type = 'button';
    retry.textContent = '重试';
    retry.addEventListener('click', async () => {
      retry.disabled = true;
      await loadRestaurants();
    });
    featured.querySelector('.featured-body').querySelector('.retry')?.remove();
    featured.querySelector('.featured-body').append(retry);
    byId('total').textContent = '加载失败';
    byId('map-unvisited').textContent = '门店加载失败';
    byId('map-retry').hidden = false;
  } finally {
    featured.setAttribute('aria-busy', 'false');
  }
}

byId('map-retry').addEventListener('click', loadRestaurants);
loadRestaurants();
