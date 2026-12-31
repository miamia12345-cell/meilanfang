(() => {
  'use strict';
  const places = Array.isArray(window.MEI_MAP_PLACES) ? window.MEI_MAP_PLACES : [];
  const categories = {performance: '演出空间', residence: '居住旧址', memory: '纪念传承'};
  const state = {category: 'all', query: '', selected: null, markers: new Map(), links: [], spread: [], map: null, isFallback: false};
  const $ = (selector) => document.querySelector(selector);
  const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const safeExternal = (url) => /^https?:\/\//i.test(url || '') ? url : '#';
  const safeLocal = (path) => /^assets\/[a-z0-9._-]+$/i.test(path || '') ? './' + path : '';
  const sorted = [...places].sort((a, b) => (a.orderYear ?? 9999) - (b.orderYear ?? 9999) || a.name.localeCompare(b.name, 'zh'));
  const immersive = new Set(['guanghelou','qingyun','jixiangyuan','zhenguang','kaiming','zhonghe','memorial','renmin','meitheatre']);
  const byId = new Map(places.map((place) => [place.id, place]));

  function visiblePlaces() {
    return sorted.filter((place) => {
      if (state.category !== 'all' && place.category !== state.category) return false;
      if (!state.query) return true;
      const haystack = [place.name, place.lead, place.address, place.dateLabel, place.spatialRole, ...(place.works || []), ...place.story, ...place.events.map((event) => event.text)].join(' ').toLocaleLowerCase('zh-CN');
      return haystack.includes(state.query);
    });
  }

  function renderList() {
    const visible = visiblePlaces();
    $('#result-count').textContent = `${visible.length} 处`;
    $('#places').innerHTML = visible.length ? visible.map((place) => `<button type="button" class="place-card${state.selected === place.id ? ' active' : ''}" data-place="${escape(place.id)}" aria-pressed="${state.selected === place.id}"><span class="place-meta"><span class="category-tag ${escape(place.category)}">${escape(categories[place.category])}</span><span>· ${escape(place.dateLabel)}</span></span>${immersive.has(place.id)?'<small class="tour-tag">360°</small>':''}<span class="place-name">${escape(place.name)} <span class="arrow" aria-hidden="true">↗</span></span><span class="place-summary">${escape(place.lead)}</span>${place.coordinates ? '' : '<span class="place-unlocated">位置待考 · 仅列表展示</span>'}</button>`).join('') : '<p class="no-results">没有找到符合条件的地点。试试其他关键词或分类。</p>';
    $('#places').querySelectorAll('[data-place]').forEach((button) => button.addEventListener('click', () => selectPlace(button.dataset.place, true)));
    updateMarkers(visible);
  }

  function applyFilters() {
    const visible = visiblePlaces();
    if (visible.length && !visible.some((place) => place.id === state.selected)) {
      selectPlace(visible[0].id);
    } else if (!visible.length) {
      state.selected = null;
      renderList();
      $('#detail').innerHTML = '<div class="detail-empty"><p class="section-kicker">NO MATCHING PLACE</p><h2 id="detail-title">没有找到地点</h2><p>调整分类或搜索词，再浏览北京的空间记忆。</p></div>';
      for (const [markerId, marker] of state.markers) marker.setIcon(makeIcon(byId.get(markerId)));
    } else renderList();
  }

  function renderDetail(place) {
    const image = place.media.find((item) => item.type === 'image');
    const hero = image ? `<figure class="detail-hero"><a href="${safeLocal(image.src)}" target="_blank" rel="noopener" aria-label="查看大图：${escape(image.caption)}"><img src="${safeLocal(image.src)}" alt="${escape(image.caption)}"></a><figcaption>${escape(image.caption)}</figcaption></figure>` : '<figure class="detail-hero no-image" aria-label="纪念馆主题装饰"><span aria-hidden="true">梅</span></figure>';
    const media = place.media.filter((item) => item !== image).map((item) => item.type === 'audio' ? `<figure class="archive-item audio-item"><audio controls preload="none" src="${safeLocal(item.src)}">浏览器不支持音频播放。</audio><figcaption>${escape(item.caption)}</figcaption></figure>` : `<figure class="archive-item"><a href="${safeLocal(item.src)}" target="_blank" rel="noopener"><img loading="lazy" src="${safeLocal(item.src)}" alt="${escape(item.caption)}"></a><figcaption>${escape(item.caption)}</figcaption></figure>`).join('');
    $('#detail').innerHTML = `<div class="detail-content">${hero}<div class="detail-overline"><span class="category-tag ${escape(place.category)}">${escape(categories[place.category])}</span></div><h2 id="detail-title">${escape(place.name)}</h2>${immersive.has(place.id)?'<button class="tour-open" type="button" data-tour="'+place.id+'">进入此处全景　→</button>':''}<div class="detail-date">${escape(place.dateLabel)}</div><p class="detail-lead">${escape(place.lead)}</p><div class="detail-actions"><button type="button" class="small-button" id="copy-place">复制地点链接</button>${place.coordinates ? '<button type="button" class="small-button" id="focus-place">地图定位</button>' : ''}</div><section class="detail-section"><h3>空间档案</h3><dl class="facts"><dt>地址</dt><dd>${escape(place.address)}</dd><dt>现状</dt><dd>${escape(place.status)}</dd><dt>点位精度</dt><dd>${escape(place.coordinateQuality)}</dd></dl></section><section class="detail-section"><h3>一处地点的故事</h3>${place.story.map((paragraph) => `<p>${escape(paragraph)}</p>`).join('')}</section><section class="detail-section"><h3>相关时刻</h3><ol class="event-list">${place.events.map((event) => `<li><strong>${escape(event.date)}</strong>${escape(event.text)}</li>`).join('')}</ol></section>${media ? `<section class="detail-section"><h3>档案影像与声音</h3><div class="archive-grid">${media}</div></section>` : ''}<section class="detail-section"><h3>资料出处</h3><ul class="source-list">${place.sources.map((source) => `<li><a href="${escape(safeExternal(source.url))}" target="_blank" rel="noopener noreferrer">${escape(source.title)}</a></li>`).join('')}</ul></section><div class="detail-note">历史地点的坐标与现存建筑不一定重合；媒体图注标明其年代与来源。建议结合原始资料核查。</div></div>`;
    if (place.locationNote) $('#detail .facts').insertAdjacentHTML('beforeend', `<dt>定位说明</dt><dd>${escape(place.locationNote)}</dd>`);
    if (place.evidence) {
      const item = place.evidence;
      const section = `<section class="detail-section"><h3>关键档案</h3><a class="evidence-card" href="${escape(safeExternal(item.url))}" target="_blank" rel="noopener noreferrer"><span class="evidence-date">${escape(item.date)}</span><strong>${escape(item.title)}</strong><p>${escape(item.detail)}</p><span class="evidence-link">查看原始资料 ↗</span></a></section>`;
      $('#detail .event-list').closest('.detail-section').insertAdjacentHTML('beforebegin', section);
    }
    if (place.featuredVideo && $('#detail .archive-grid')) {
      const video = place.featuredVideo;
      $('#detail .archive-grid').insertAdjacentHTML('beforeend', `<a class="archive-video" href="${escape(safeExternal(video.url))}" target="_blank" rel="noopener noreferrer"><img loading="lazy" src="${safeLocal(video.poster)}" alt="${escape(video.title)}相关剧照"><span class="archive-video-text"><span>在线视频 · ${escape(video.year)}</span><strong>${escape(video.title)} ↗</strong><small>${escape(video.note)}</small></span></a>`);
    }
    $('#copy-place').addEventListener('click', copyLink);
    const focus = $('#focus-place');
    if (focus) focus.addEventListener('click', () => focusPlace(place));
  }

  function selectPlace(id, moveMap = false) {
    const place = byId.get(id);
    if (!place) return;
    const previous = state.selected;
    state.selected = id;
    renderList();
    renderDetail(place);
    if (previous !== id) $('#detail').scrollTop = 0;
    for (const [markerId, marker] of state.markers) {
      marker.setIcon(makeIcon(byId.get(markerId), markerId === id));
      marker.setZIndexOffset(markerId === id ? 1000 : 0);
    }
    if (moveMap && place.coordinates) focusPlace(place);
    if (moveMap && window.innerWidth <= 650) $('#detail').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start'});
    try { const url = new URL(location.href); url.searchParams.set('place', id); history.replaceState(null, '', url); } catch (_) { /* file URL may reject history updates */ }
  }

  function focusPlace(place) {
    if (!state.map || !place.coordinates) return;
    state.map.flyTo(place.coordinates, Math.max(state.map.getZoom(), state.isFallback ? 15 : 16), {duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.65});
  }

  async function copyLink() {
    const button = $('#copy-place');
    const url = new URL(location.href);
    url.searchParams.set('place', state.selected);
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(url.href);
      else { const input = document.createElement('textarea'); input.value = url.href; document.body.appendChild(input); input.select(); if (!document.execCommand('copy')) throw new Error('copy failed'); input.remove(); }
      button.textContent = '已复制链接';
    } catch (_) { button.textContent = '复制失败，请使用浏览器地址栏'; }
    setTimeout(() => { if (button.isConnected) button.textContent = '复制地点链接'; }, 2500);
  }

  function makeIcon(place, selected = false) {
    const approximate = place.coordinateQuality !== '现址定位';
    return L.divIcon({className: '', html: `<span class="memory-marker ${escape(place.category)}${approximate ? ' approximate' : ''}${selected ? ' selected' : ''}" aria-hidden="true">${place.category === 'performance' ? '戏' : place.category === 'residence' ? '居' : '忆'}</span>`, iconSize: [44, 44], iconAnchor: [22, 22]});
  }

  function previewCard(place) {
    const preview = place.preview || {};
    const portrait = /角色照|剧照/.test(preview.label || '');
    return `<div class="place-preview-card"><div class="place-preview-photo"><img class="${portrait ? 'portrait' : ''}" src="${safeLocal(preview.src)}" alt="${escape(preview.label || place.name)}"><span>${escape(preview.label || '')}</span></div><div class="place-preview-body"><span class="place-preview-type">${escape(categories[place.category])}</span><strong>${escape(place.name)}</strong><p>${escape(place.lead)}</p><div class="place-preview-foot"><span>${escape(place.coordinateQuality)}</span><em>点击查看档案 ↗</em></div></div></div>`;
  }

  function updateMarkers(visible) {
    if (!state.map) return;
    const ids = new Set(visible.map((place) => place.id));
    for (const [id, marker] of state.markers) {
      if (ids.has(id)) marker.addTo(state.map); else marker.remove();
    }
    for (const link of state.links) {
      if (link.ids.every((id) => ids.has(id))) link.layer.addTo(state.map);
      else link.layer.remove();
    }
    updateSpreadMarkers();
  }

  function updateSpreadMarkers() {
    if (!state.map || !state.spread.length) return;
    const visible = new Set(visiblePlaces().map((place) => place.id));
    const zoomedOut = state.map.getZoom() < 14.75;
    for (const group of state.spread) {
      const active = zoomedOut && group.every(({id}) => visible.has(id));
      for (const item of group) {
        const original = byId.get(item.id).coordinates;
        if (active) {
          const point = state.map.latLngToLayerPoint(original);
          const shifted = state.map.layerPointToLatLng(point.add([item.dx, item.dy]));
          item.marker.setLatLng(shifted);
          item.tether.setLatLngs([original, shifted]).addTo(state.map);
          item.dot.addTo(state.map);
        } else {
          item.marker.setLatLng(original);
          item.tether.remove();
          item.dot.remove();
        }
      }
    }
  }

  function initMap() {
    if (!window.L) {
      $('#map-status').textContent = '地图脚本未加载。地点列表与档案仍可浏览。';
      return;
    }
    state.map = L.map('map', {zoomControl: false, scrollWheelZoom: false, preferCanvas: true, zoomSnap: 0.25, zoomDelta: 0.75});
    L.control.zoom({position: 'topright', zoomInTitle: '放大地图', zoomOutTitle: '缩小地图'}).addTo(state.map);
    L.control.scale({position: 'topright', imperial: false, maxWidth: 85}).addTo(state.map);
    state.map.createPane('contextPane').style.zIndex = 450;
    const context = Array.isArray(window.MEI_MAP_CONTEXT) ? window.MEI_MAP_CONTEXT : [];
    const contextMarkers = context.map((item) => ({
      item,
      marker: L.marker(item.coordinates, {pane: 'contextPane', interactive: false, keyboard: false, icon: L.divIcon({className: 'context-label', html: `<span>${escape(item.name)}</span>`, iconSize: [110, 22], iconAnchor: [55, 11]})})
    }));
    const overviewLabels = new Set(['前门大街', '王府井大街', '护国寺街', '北海公园', '景山公园', '故宫博物院']);
    const updateContext = () => {
      if (!Number.isFinite(state.map.getZoom())) return;
      for (const {item, marker} of contextMarkers) {
        if (state.isFallback && (state.map.getZoom() >= 14 || overviewLabels.has(item.name))) marker.addTo(state.map);
        else marker.remove();
      }
    };
    state.map.on('zoomend', () => { updateContext(); setTimeout(updateSpreadMarkers, 0); });
    let fallback = null;
    const localAttribution = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap 贡献者</a>';
    const setFallback = (active) => {
      if (state.isFallback !== active) {
        if (active) state.map.attributionControl.addAttribution(localAttribution);
        else state.map.attributionControl.removeAttribution(localAttribution);
      }
      state.isFallback = active;
      state.map.setMaxZoom(active ? 15 : 19);
      if (active && !fallback) fallback = L.imageOverlay('./assets/beijing-local.svg', [[39.865, 116.325], [39.965, 116.445]], {interactive: false, alt: '北京中心城区开放街道数据底图'}).addTo(state.map).bringToBack();
      if (!active && fallback) { fallback.remove(); fallback = null; }
      $('.map-topnote span:last-child').textContent = active ? '北京 · 本地街道地图' : '北京 · 在线街道地图';
      updateContext();
    };
    const status = $('#map-status');
    let tiles = null;
    let tileErrors = 0;
    const loadOnlineMap = () => {
      if (tiles) tiles.remove();
      tileErrors = 0;
      status.textContent = '';
      setFallback(false);
      const config = window.MEI_MAP_CONFIG || {};
      const tileUrl = config.tileUrl || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
      const attribution = config.tileAttribution || '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors';
      tiles = L.tileLayer(tileUrl, {maxZoom: config.tileMaxZoom || 19, attribution});
      tiles.on('tileerror', () => {
        if (++tileErrors < 3 || !tiles) return;
        tiles.remove();
        tiles = null;
        setFallback(true);
        status.textContent = '在线街道地图未能载入，已切换为本地街道地图。';
      });
      tiles.on('tileload', () => { tileErrors = 0; });
      tiles.addTo(state.map);
    };
    if (location.protocol === 'file:') {
      setFallback(true);
      status.textContent = '已显示本地街道地图。';
    } else loadOnlineMap();
    const associationPairs = [
      ['guanghelou', 'zhonghe'],
      ['qingyun', 'jixiangyuan'],
      ['renmin', 'memorial'],
      ['memorial', 'meitheatre']
    ];
    for (const ids of associationPairs) {
      const ends = ids.map((id) => byId.get(id)?.coordinates);
      if (ends.some((point) => !point)) continue;
      const layer = L.polyline(ends, {color: '#806e58', weight: 2, opacity: 0.72, dashArray: '5 6', interactive: false}).addTo(state.map);
      state.links.push({ids, layer});
    }
    for (const place of places) {
      if (!place.coordinates) continue;
      const marker = L.marker(place.coordinates, {icon: makeIcon(place), alt: place.name, keyboard: true, riseOnHover: true});
      const direction = place.id === 'meitheatre' ? 'right' : place.id === 'jixiangyuan' ? 'left' : place.coordinates[0] > 39.926 ? 'bottom' : 'top';
      const offset = direction === 'right' ? [18, 0] : direction === 'left' ? [-18, 0] : direction === 'bottom' ? [0, 18] : [0, -18];
      marker.bindTooltip(previewCard(place), {direction, offset, className: 'place-preview-tooltip', opacity: 1});
      marker.on('click', () => selectPlace(place.id, true));
      marker.on('focus', () => marker.openTooltip());
      marker.on('blur', () => marker.closeTooltip());
      state.markers.set(place.id, marker);
      marker.addTo(state.map);
    }
    for (const pair of [['guanghelou', 'zhonghe'], ['jixiangyuan', 'zhenguang']]) {
      const group = pair.map((id, index) => {
        const original = byId.get(id).coordinates;
        return {
          id, marker: state.markers.get(id), dx: index ? -23 : 23, dy: index ? 5 : -5,
          tether: L.polyline([original, original], {color: '#856c56', weight: 1.5, opacity: 0.9, interactive: false}),
          dot: L.circleMarker(original, {radius: 2.5, color: '#856c56', weight: 1, fillColor: '#fffaf2', fillOpacity: 1, interactive: false})
        };
      });
      state.spread.push(group);
    }
    const coordinates = places.filter((place) => place.coordinates).map((place) => place.coordinates);
    const bounds = L.latLngBounds(coordinates);
    const overview = () => {
      const padding = matchMedia('(max-width: 650px)').matches ? 56 : 40;
      state.map.fitBounds(bounds, {padding: [padding, padding], maxZoom: 14});
      document.querySelectorAll('[data-zone]').forEach((button) => button.classList.remove('active'));
    };
    overview();
    $('#overview').addEventListener('click', overview);
    const zoneIds = {
      qianmen: ['guanghelou', 'kaiming', 'zhonghe', 'qingyun'],
      wangfujing: ['jixiangyuan', 'zhenguang'],
      xicheng: ['renmin', 'memorial', 'meitheatre']
    };
    document.querySelectorAll('[data-zone]').forEach((button) => button.addEventListener('click', () => {
      const points = (zoneIds[button.dataset.zone] || []).map((id) => byId.get(id)?.coordinates).filter(Boolean);
      if (!points.length) return;
      state.map.flyToBounds(L.latLngBounds(points), {padding: [58, 58], maxZoom: state.isFallback ? 15 : 16, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.65});
      document.querySelectorAll('[data-zone]').forEach((item) => item.classList.toggle('active', item === button));
    }));
    setTimeout(() => state.map.invalidateSize(), 100);
  }

  function init() {
    const home = window.MEI_MAP_CONFIG && window.MEI_MAP_CONFIG.homeUrl;
    if (typeof home === 'string' && home.trim()) { $('#home-link').href = home; $('#home-link').hidden = false; }
    $('#search').addEventListener('input', (event) => { state.query = event.target.value.trim().toLocaleLowerCase('zh-CN'); applyFilters(); });
    $('#filters').querySelectorAll('[data-category]').forEach((button) => button.addEventListener('click', () => {
      state.category = button.dataset.category;
      $('#filters').querySelectorAll('[data-category]').forEach((item) => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-pressed', String(active)); });
      applyFilters();
    }));
    initMap();
    const requested = new URLSearchParams(location.search).get('place');
    selectPlace(byId.has(requested) ? requested : sorted[0]?.id);
  }

  window.MeiMemoryMap = {selectPlace: (id) => selectPlace(id, true), getPlaces: () => places.map(({id, name, category, dateLabel}) => ({id, name, category, dateLabel}))};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
