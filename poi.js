/* 门店搜索：输入店名，自动带出地址、坐标、人均和门店图片。
 * 数据来自高德开放平台「关键字搜索」，结果保存在浏览器本地，
 * 页面加载 nearby.json 时自动把用户添加的门店合并进候选名单。
 */
(() => {
  'use strict';

  const AMAP_KEY = '';                       // 留空则由页面里填一次并记住
  const KEY_STORE = 'food-lottery-amap-key';
  const POI_STORE = 'food-lottery-poi-restaurants';
  const ORIGIN = '121.513074,31.306089';     // 创智天地 10 号楼
  const RADIUS = 3000;

  const dialog = document.getElementById('add-restaurant-dialog');
  const form = document.getElementById('add-restaurant-form');
  if (!dialog || !form) return;

  const field = (name) => form.elements.namedItem(name);
  let picked = null;
  let timer = 0;
  let query = '';

  /* ---------- 本地存取 ---------- */

  function loadPois() {
    try {
      const list = JSON.parse(localStorage.getItem(POI_STORE));
      return Array.isArray(list) ? list.filter((item) => item && item.id && item.name) : [];
    } catch {
      return [];
    }
  }

  function savePois(list) {
    try {
      localStorage.setItem(POI_STORE, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  function normName(value) {
    return String(value || '')
      .replace(/[（(]/g, '（')
      .replace(/[）)]/g, '）')
      .replace(/\s+/g, '')
      .toLowerCase();
  }

  function apiKey() {
    return (localStorage.getItem(KEY_STORE) || AMAP_KEY || '').trim();
  }

  /* ---------- 拦截 nearby.json，把自建门店合并进去 ---------- */

  const nativeFetch = window.fetch.bind(window);
  window.fetch = function patchedFetch(input, init) {
    const url = typeof input === 'string' ? input
      : input instanceof URL ? input.href
      : (input && input.url) || '';
    const request = nativeFetch(input, init);
    if (!/nearby\.json/.test(url)) return request;
    return request.then(async (response) => {
      const custom = loadPois();
      if (!custom.length) return response;
      const data = await response.clone().json();
      const rest = Array.isArray(data.catalog) ? data.catalog : [];
      const seen = new Set(custom.map((item) => item.id));
      const mine = new Set(custom.map((item) => normName(item.name)));
      // 自己加过的店排在前面，同名门店以自己填的价格和图片为准
      const merged = custom.concat(rest.filter((item) => !seen.has(item.id) && !mine.has(normName(item.name))));
      return new Response(JSON.stringify({ ...data, catalog: merged }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }).catch(() => request);
  };

  /* ---------- JSONP 请求 ---------- */

  let seq = 0;
  function jsonp(url) {
    return new Promise((resolve, reject) => {
      const name = `__amap_cb_${Date.now()}_${++seq}`;
      const script = document.createElement('script');
      const timerId = setTimeout(() => finish(new Error('请求超时')), 9000);
      function finish(error, data) {
        clearTimeout(timerId);
        delete window[name];
        script.remove();
        if (error) reject(error); else resolve(data);
      }
      window[name] = (data) => finish(null, data);
      script.onerror = () => finish(new Error('网络不通'));
      script.src = `${url}&callback=${name}`;
      document.head.appendChild(script);
    });
  }

  async function searchPois(keyword) {
    const params = new URLSearchParams({
      key: apiKey(),
      keywords: keyword,
      region: '上海',
      city_limit: 'true',
      location: ORIGIN,
      radius: String(RADIUS),
      sortrule: 'distance',
      page_size: '10',
      page_num: '1',
      show_fields: 'business,photos',
    });
    const data = await jsonp(`https://restapi.amap.com/v5/place/text?${params}`);
    if (String(data.status) !== '1') throw new Error(data.info || '搜索失败');
    return Array.isArray(data.pois) ? data.pois : [];
  }

  /* ---------- 界面 ---------- */

  const style = document.createElement('style');
  style.textContent = `
    #add-restaurant-dialog .poi-picker { display: grid; gap: 8px; padding-bottom: 12px; border-bottom: 1px dashed var(--border); }
    #add-restaurant-dialog .poi-search { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 11px;
      border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface-2); }
    #add-restaurant-dialog .poi-search .icon { color: var(--ink); font-size: 19px; }
    #add-restaurant-dialog .poi-search input { width: 100%; min-width: 0; padding: 8px 0; border: 0; color: inherit;
      background: transparent; font-size: 14px; }
    #add-restaurant-dialog .poi-search input:focus { outline: none; }
    #add-restaurant-dialog .poi-search input::placeholder { color: var(--muted); }
    #add-restaurant-dialog .poi-status { min-height: 0; color: var(--muted); font-size: 12px; line-height: 1.5; }
    #add-restaurant-dialog .poi-status:empty { display: none; }
    #add-restaurant-dialog .poi-results { display: grid; gap: 6px; max-height: min(38vh, 290px); margin: 0; padding: 0;
      list-style: none; overflow-y: auto; }
    #add-restaurant-dialog .poi-results:empty { display: none; }
    #add-restaurant-dialog .poi-item { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 9px;
      border: 1px solid var(--border); border-radius: var(--radius); color: inherit; background: var(--surface-2);
      text-align: left; }
    #add-restaurant-dialog .poi-item:hover, .poi-item[aria-selected="true"] { border-color: var(--border-strong); background: var(--surface); }
    #add-restaurant-dialog .poi-thumb { display: grid; place-items: center; width: 50px; height: 50px; flex: none;
      overflow: hidden; border-radius: var(--radius); color: var(--muted); background: var(--surface-2); font-size: 11px; }
    #add-restaurant-dialog .poi-thumb img { width: 100%; height: 100%; object-fit: cover; }
    #add-restaurant-dialog .poi-info { display: grid; gap: 2px; min-width: 0; }
    #add-restaurant-dialog .poi-name { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
    #add-restaurant-dialog .poi-addr { color: var(--muted); font-size: 12px; line-height: 1.4; overflow-wrap: anywhere; }
    #add-restaurant-dialog .poi-meta { color: var(--green); font-size: 12px; }
    #add-restaurant-dialog .poi-key { display: grid; gap: 7px; padding: 10px; border: 1px dashed var(--border);
      border-radius: var(--radius); background: var(--surface-2); }
    #add-restaurant-dialog .poi-key p, .poi-key li { color: var(--muted); font-size: 12px; line-height: 1.55; }
    #add-restaurant-dialog .poi-key ol { margin: 0; padding-left: 16px; }
    #add-restaurant-dialog .poi-key input { width: 100%; min-height: 38px; padding: 6px 9px; color: inherit;
      border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; }
    #add-restaurant-dialog .poi-key button { justify-self: start; min-height: 36px; font-size: 13px; }
    #add-restaurant-dialog .poi-count { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 12px; }
    #add-restaurant-dialog .poi-count button { border: 0; padding: 2px 0; color: var(--ink); background: transparent; font-size: 12px; }
  `;
  document.head.appendChild(style);

  const picker = document.createElement('div');
  picker.className = 'poi-picker';
  picker.innerHTML = `
    <label class="poi-search">
      <span class="icon" aria-hidden="true">search</span>
      <span class="sr-only">搜索门店</span>
      <input id="poi-query" type="search" placeholder="搜店名，自动带出地址和门店图" maxlength="40"
             autocomplete="off" enterkeyhint="search">
    </label>
    <p id="poi-status" class="poi-status" role="status"></p>
    <ul id="poi-results" class="poi-results" role="listbox" aria-label="搜索结果"></ul>
    <p id="poi-count" class="poi-count" hidden></p>
  `;
  const intro = form.children[1];
  if (intro && intro.nextSibling) form.insertBefore(picker, intro.nextSibling);
  else form.appendChild(picker);

  const input = picker.querySelector('#poi-query');
  const list = picker.querySelector('#poi-results');
  const status = picker.querySelector('#poi-status');
  const counter = picker.querySelector('#poi-count');

  function setStatus(text) { status.textContent = text; }

  function clearList() { list.innerHTML = ''; }

  function refreshCount() {
    const total = loadPois().length;
    if (!total) { counter.hidden = true; return; }
    counter.hidden = false;
    counter.innerHTML = `已添加 ${total} 家 · <button type="button" id="poi-clear">清空</button>`;
  }

  function addressOf(poi) {
    const parts = [poi.pname, poi.cityname, poi.adname].filter((part) => part && typeof part === 'string');
    const detail = typeof poi.address === 'string' ? poi.address : '';
    return detail || parts.join('') || '';
  }

  function dishOf(poi) {
    const type = typeof poi.type === 'string' ? poi.type : '';
    const parts = type.split(';').filter(Boolean);
    return parts.length > 1 ? parts[parts.length - 1] : (parts[0] || '');
  }

  function costOf(poi) {
    const raw = poi.business && poi.business.cost;
    const value = Number(Array.isArray(raw) ? raw[0] : raw);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function photoOf(poi) {
    const photos = Array.isArray(poi.photos) ? poi.photos : [];
    const url = photos.length ? photos[0].url : '';
    return typeof url === 'string' && url ? url : '';
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  function render(pois) {
    if (!pois.length) {
      clearList();
      setStatus('附近没搜到这家，换个关键词，或者直接在下面手填。');
      return;
    }
    list.innerHTML = pois.map((poi, index) => {
      const photo = photoOf(poi);
      const cost = costOf(poi);
      const distance = Number(poi.distance);
      const meta = [
        cost ? `人均 ¥${cost % 1 ? cost.toFixed(1) : cost}` : '人均未知',
        Number.isFinite(distance) && distance > 0 ? `${distance < 1000 ? `${Math.round(distance)} m` : `${(distance / 1000).toFixed(1)} km`}` : '',
        poi.business && poi.business.rating ? `${poi.business.rating} 分` : '',
      ].filter(Boolean).join(' · ');
      return `<li>
        <button type="button" class="poi-item" data-index="${index}" aria-selected="false">
          <span class="poi-thumb">${photo ? `<img src="${photo}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '无图'}</span>
          <span class="poi-info">
            <span class="poi-name">${escapeHtml(poi.name || '未命名门店')}</span>
            <span class="poi-addr">${escapeHtml(addressOf(poi) || '地址待补充')}</span>
            <span class="poi-meta">${escapeHtml(meta)}</span>
          </span>
        </button>
      </li>`;
    }).join('');
    setStatus(`找到 ${pois.length} 家，点一家就自动填好。`);
    list._pois = pois;
  }

  function showKeyPanel() {
    clearList();
    setStatus('');
    list.innerHTML = `<li class="poi-key">
      <p>要先领一个高德 Key，免费，领一次以后都只输店名。</p>
      <ol>
        <li>打开 lbs.amap.com，注册并登录</li>
        <li>控制台 → 应用管理 → 创建应用 → 添加 Key，服务平台选「Web 服务」</li>
        <li>把那一串 Key 粘到下面</li>
      </ol>
      <input id="poi-key-input" type="text" placeholder="粘贴高德 Key" autocomplete="off" spellcheck="false">
      <button type="button" class="secondary" id="poi-key-save">保存 Key</button>
    </li>`;
  }

  function fill(poi) {
    const address = addressOf(poi);
    const cost = costOf(poi);

    field('name').value = poi.name || '';
    field('address').value = address;
    field('dish').value = dishOf(poi);
    if (cost) {
      const capped = Math.min(cost, 50);
      field('price').value = String(Number(capped.toFixed(2)));
      if (cost > 50) setStatus(`高德显示人均 ¥${cost}，已按 ¥50 上限填写，可自行改。`);
      else setStatus(`已填好：${poi.name} · 人均 ¥${cost}`);
    } else {
      field('price').value = '';
      field('price').focus();
      setStatus('已填好店名和地址，人均还没数，补一个就行。');
    }
    picked = poi;
  }

  async function runSearch(keyword) {
    if (!apiKey()) { showKeyPanel(); return; }
    setStatus('搜索中…');
    clearList();
    try {
      const pois = await searchPois(keyword);
      if (input.value.trim() !== keyword) return;
      render(pois);
    } catch (error) {
      clearList();
      setStatus(error && error.message ? `没搜到：${error.message}` : '没搜到，换关键词或手填。');
    }
  }

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const value = input.value.trim();
    query = value;
    if (picked && value !== picked.name) picked = null;
    if (value.length < 2) {
      clearList();
      setStatus('');
      return;
    }
    timer = setTimeout(() => runSearch(value), 420);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      clearTimeout(timer);
      if (query.length >= 2) runSearch(query);
    }
  });

  list.addEventListener('click', (event) => {
    const save = event.target.closest('#poi-key-save');
    if (save) {
      const value = (list.querySelector('#poi-key-input').value || '').trim();
      if (!value) return;
      localStorage.setItem(KEY_STORE, value);
      setStatus('Key 已保存。');
      clearList();
      if (query.length >= 2) runSearch(query);
      return;
    }

    const clear = event.target.closest('#poi-clear');
    if (clear) {
      localStorage.removeItem(POI_STORE);
      picked = null;
      refreshCount();
      setStatus('已清空自己添加的门店，刷新后生效。');
      return;
    }

    const item = event.target.closest('.poi-item');
    if (!item) return;
    const pois = list._pois || [];
    const poi = pois[Number(item.dataset.index)];
    if (!poi) return;
    Array.from(list.querySelectorAll('.poi-item')).forEach((node) => node.setAttribute('aria-selected', String(node === item)));
    fill(poi);
  });

  counter.addEventListener('click', (event) => {
    if (!event.target.closest('#poi-clear')) return;
    localStorage.removeItem(POI_STORE);
    refreshCount();
    setStatus('已清空自己添加的门店，刷新后生效。');
  });

  const addButton = document.getElementById('add-restaurant');
  if (addButton) {
    addButton.addEventListener('click', () => {
      picked = null;
      clearTimeout(timer);
      input.value = '';
      query = '';
      clearList();
      setStatus('');
      refreshCount();
    });
  }

  dialog.addEventListener('close', () => {
    picked = null;
    clearList();
    setStatus('');
  });

  /* ---------- 接管提交：把自己搜到的门店存成完整数据 ---------- */

  function commit() {
    const name = (field('name').value || '').trim();
    const address = (field('address').value || '').trim();
    const price = Number(field('price').value);
    const dish = (field('dish').value || '').trim();
    const subsidized = field('subsidized').checked;

    if (!name || !address) {
      setStatus('店名和地址至少要有，直接搜一下就能自动填。');
      return;
    }

    const location = picked && typeof picked.location === 'string' ? picked.location : '';
    const photo = picked ? photoOf(picked) : '';
    const marker = location
      ? `https://uri.amap.com/marker?position=${location}&name=${encodeURIComponent(name)}`
      : '';

    const entry = {
      id: `poi-${(picked && picked.id) || Date.now()}`,
      name,
      address,
      dish,
      price: Number.isFinite(price) && price > 0 ? Number(price.toFixed(2)) : undefined,
      subsidized: Boolean(subsidized),
      custom: true,
      destination: { location, mapAddress: ['上海市杨浦区', address, name].join(' '), appleId: (picked && picked.id) || '' },
      photo: photo ? { url: photo, thumbnail: photo, source: marker, alt: `${name}的门店图`, kind: '门店图' } : undefined,
      priceSource: marker,
      distance: Number(picked && picked.distance) || undefined,
    };

    const existing = loadPois();
    if (existing.some((item) => item.name === name && item.destination && item.destination.location === location)) {
      setStatus('这家已经在名单里了。');
      return;
    }

    if (!savePois([entry, ...existing])) {
      setStatus('浏览器不让写入，换成正常模式再试。');
      return;
    }

    try {
      const pool = JSON.parse(localStorage.getItem('food-lottery-pool') || '[]');
      if (Array.isArray(pool)) {
        localStorage.setItem('food-lottery-pool', JSON.stringify([...new Set([...pool, entry.id])]));
      }
    } catch {
      /* 抽签池数据损坏时忽略 */
    }

    dialog.close();
    window.location.reload();
  }

  document.addEventListener('submit', (event) => {
    if (event.target !== form || !picked) return;
    event.preventDefault();
    event.stopPropagation();
    commit();
  }, true);

  refreshCount();
})();