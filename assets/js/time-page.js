(() => {
  'use strict';

  const data = window.MEI_TIME_DATA;
  if (!data) return;

  const { STAGES, EVENTS, CODA_EVENTS, TIMELINE_EVENTS, TRACKS } = data;
  const timeView = document.getElementById('time');
  const tl = document.getElementById('tl');
  const tlTrack = document.getElementById('tlTrack');
  const tlName = document.getElementById('tlName');
  const tlYears = document.getElementById('tlYears');
  const progFill = document.getElementById('progFill');
  const toastEl = document.getElementById('timeToast');
  const audio = document.getElementById('plAudio');

  const MAP_ID_BY_PLACE = {
    guanghelou: 'guanghelou',
    jixiang: 'jixiangyuan',
    kaiming: 'kaiming',
    zhenguang: 'zhenguang',
    zhonghe: 'zhonghe',
    renmin: 'renmin',
    qingyun: 'qingyun',
    qingyun23: 'qingyun',
    huguosi: 'memorial',
    dajuyuan: 'meitheatre'
  };

  const IMPORTANT_KEYWORDS = [
    '首次登台', '嫦娥奔月', '天女散花', '霸王别姬', '泰戈尔', '四大名旦',
    '凤还巢', '迁居上海', '蓄须', '文代会', '人民剧场', '穆桂英挂帅',
    '最后一次登台', '在北京逝世'
  ];

  const validPlaceIds = new Set();
  let eventNodes = [];
  let activeYear = null;
  let activeStage = -1;
  let lockUntil = 0;
  let ticking = false;
  let toastTimer = null;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function eventIndex(event) {
    return EVENTS.indexOf(event);
  }

  function yearOf(event) {
    return Math.floor(event.y);
  }

  function isImportant(event) {
    return IMPORTANT_KEYWORDS.some(keyword => event.t.includes(keyword)) || event.c === '重大事件';
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  async function loadPlaceIds() {
    try {
      // File URLs cannot fetch JSON in browsers. Use the map's bundled data offline.
      if(location.protocol==='file:'){
        await new Promise((resolve,reject)=>{
          const script=document.createElement('script');
          script.src='./map/data/places.js';
          script.onload=resolve;script.onerror=reject;document.head.append(script);
        });
        window.MEI_MAP_PLACES.forEach(place=>validPlaceIds.add(place.id));
        return;
      }
      const response = await fetch('./map/data/places.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('places.json unavailable');
      const places = await response.json();
      places.forEach(place => {
        if (place && place.id) validPlaceIds.add(place.id);
      });
    } catch (error) {
      validPlaceIds.clear();
    }
  }

  function mapLink(event) {
    const candidate = MAP_ID_BY_PLACE[event.p];
    if (!candidate || !validPlaceIds.has(candidate)) return '';
    return `<a class="map-link" href="./map/index.html?place=${candidate}">查看相关地点</a>`;
  }

  function nodeHTML(event) {
    const index = eventIndex(event);
    const important = isImportant(event);
    const note = event.n && event.n !== '—' ? `<small>${event.n}</small>` : '';
    const off = '';
    return `
      <li id="ev-${index}" class="${important ? 'major' : 'minor'}" data-year="${yearOf(event)}">
        <time>${event.d}</time>
        <div class="node-body">
          <b>${event.t}</b>
          ${event.x ? `<p>${event.x}</p>` : ''}
          ${note}${off}
          ${mapLink(event)}
        </div>
      </li>`;
  }

  function foldList(ol) {
    const items = [...ol.querySelectorAll('li')];
    const limit = 10;
    if (items.length <= limit) return;
    items.slice(limit).forEach(item => item.classList.add('hide'));
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'more';
    button.textContent = `展开其余 ${items.length - limit} 条 ↓`;
    button.addEventListener('click', () => {
      items.slice(limit).forEach(item => item.classList.remove('hide'));
      button.remove();
      buildEventCache();
    });
    ol.parentElement.insertBefore(button, ol.nextSibling);
  }

  function renderNodes() {
    document.querySelectorAll('#time .nodes').forEach(ol => {
      const isCoda = ol.hasAttribute('data-coda');
      const stage = Number(ol.dataset.stage);
      const items = isCoda
        ? CODA_EVENTS
        : EVENTS.filter(event => event.s === stage && event.s <= 3);
      ol.innerHTML = items.map(nodeHTML).join('');
      foldList(ol);
    });
    buildEventCache();
    updateTimeline();
  }

  function renderTimeline() {
    if (!tlTrack) return;
    let html = '<div class="tl-base"></div>';
    STAGES.forEach((stage, index) => {
      const years = [...new Set(
        TIMELINE_EVENTS.filter(event => event.s === index).map(yearOf)
      )].sort((a, b) => a - b);
      html += `<div class="year-group" data-stage="${index}">
        <span class="year-group-label">${stage.no} · ${stage.years}</span>
        ${years.map(year => `<button type="button" class="year-node" data-year="${year}" aria-label="跳转到 ${year} 年">${year}</button>`).join('')}
      </div>`;
    });
    tlTrack.innerHTML = html;

    tlTrack.querySelectorAll('.year-node').forEach(button => {
      button.addEventListener('click', () => {
        const year = Number(button.dataset.year);
        const event = TIMELINE_EVENTS.find(item => yearOf(item) === year);
        if (!event) return;
        const target = document.getElementById(`ev-${eventIndex(event)}`);
        if (!target) return;
        target.classList.remove('hide');
        lockUntil = Date.now() + 900;
        activeYear = year;
        updateTimelineButtons();
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      });
    });
  }

  function buildEventCache() {
    eventNodes = [...document.querySelectorAll('#time .nodes:not([data-coda]) li:not(.hide)')]
      .map(li => ({
        li,
        year: Number(li.dataset.year),
        top: li.getBoundingClientRect().top + window.scrollY
      }))
      .sort((a, b) => a.top - b.top);
  }

  function updateTimelineButtons() {
    if (!tlTrack) return;
    tlTrack.querySelectorAll('.year-node').forEach(button => {
      button.classList.toggle('on', Number(button.dataset.year) === activeYear);
    });
  }

  function updateTimeline() {
    if (!timeView || timeView.hidden || Date.now() < lockUntil) return;

    const line = window.scrollY + window.innerHeight * 0.42;
    let current = null;
    for (const node of eventNodes) {
      if (node.top <= line) current = node;
      else break;
    }
    const nextYear = current ? current.year : null;

    let stage = -1;
    document.querySelectorAll('#time .ch[data-st]').forEach(section => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.42 && rect.bottom > window.innerHeight * 0.42) {
        stage = Number(section.dataset.st);
      }
    });

    if (nextYear !== activeYear || stage !== activeStage) {
      activeYear = nextYear;
      activeStage = stage;
      updateTimelineButtons();
      if (tlName) tlName.textContent = stage >= 0 ? STAGES[stage].name : '时间·人生';
      if (tlYears) tlYears.textContent = stage >= 0 ? STAGES[stage].years : '1894 — 1961';
    }

    const activeButton = tlTrack && activeYear
      ? tlTrack.querySelector(`.year-node[data-year="${activeYear}"]`)
      : null;
    if (activeButton && tlTrack) {
      const left = activeButton.offsetLeft - tlTrack.clientWidth / 2 + activeButton.offsetWidth / 2;
      tlTrack.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    if (progFill) {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      progFill.style.height = height > 0 ? `${Math.min(100, Math.max(0, window.scrollY / height * 100))}%` : '0%';
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateTimeline();
      ticking = false;
    });
  }

  function initLazyImages() {
    document.querySelectorAll('#time img[data-src]').forEach(img => {
      const src = img.dataset.src;
      if (!src) {
        const fig = img.closest('.fig');
        if (fig) fig.classList.add('noimg');
        else img.style.display = 'none';
        return;
      }
      img.decoding = 'async';
      img.loading = 'lazy';
      img.src = src;
      img.addEventListener('error', () => {
        const fig = img.closest('.fig');
        if (fig) fig.classList.add('noimg');
        else img.style.display = 'none';
      });
    });
  }

  function initAudio() {
    if (!audio) return;
    let current = -1;

    function open(index) {
      const track = TRACKS[index];
      if (!track) return;
      current = index;
      const player = document.getElementById('player');
      if (player) player.classList.add('on');
      const title = document.getElementById('plTitle');
      const sub = document.getElementById('plSub');
      if (title) title.textContent = track.t;
      if (sub) sub.textContent = track.s;
      document.querySelectorAll('#time .aud').forEach(card => {
        card.classList.toggle('on', Number(card.dataset.track) === index);
      });
      if (track.src) audio.src = track.src;
      audio.play().catch(() => showToast('音频加载失败，请检查文件与浏览器兼容性'));
    }

    document.querySelectorAll('#time .aud').forEach(card => {
      card.addEventListener('click', () => open(Number(card.dataset.track)));
    });

    const playButton = document.getElementById('plBtn');
    if (playButton) {
      playButton.addEventListener('click', () => {
        if (current < 0) return showToast('请先选择唱段');
        if (audio.paused) audio.play().catch(() => {});
        else audio.pause();
      });
    }

    const closeButton = document.getElementById('plClose');
    if (closeButton) {
      closeButton.addEventListener('click', () => {
        audio.pause();
        const player = document.getElementById('player');
        if (player) player.classList.remove('on');
        current = -1;
      });
    }

    audio.addEventListener('timeupdate', () => {
      const fill = document.getElementById('plFill');
      if (fill && audio.duration) fill.style.width = `${audio.currentTime / audio.duration * 100}%`;
    });
  }

  function initVideo() {
    document.querySelectorAll('#time .vid').forEach(card => {
      card.addEventListener('click', () => {
        const src = card.dataset.src;
        if (!src) return showToast('影像加载失败');
        const video = document.createElement('video');
        video.poster = card.dataset.poster || '';
        video.preload = 'metadata';
        video.src = src;
        video.controls = true;
        video.autoplay = true;
        video.style.cssText = 'width:100%;aspect-ratio:16/9;background:#000';
        video.addEventListener('error', () => {
          showToast('影像加载失败，请检查文件路径');
        });
        card.innerHTML = '';
        card.appendChild(video);
      });
    });
  }

  function initLightbox() {
    const lightbox = document.getElementById('lightbox');
    const lbImg = document.getElementById('lbImg');
    const lbCap = document.getElementById('lbCap');
    document.querySelectorAll('#time .fig').forEach(fig => {
      fig.addEventListener('click', () => {
        const img = fig.querySelector('img');
        if (!img || !img.src) return;
        if (lbImg) lbImg.src = img.src;
        const caption = fig.querySelector('figcaption');
        if (lbCap) lbCap.textContent = caption ? caption.textContent : '';
        if (lightbox) lightbox.classList.add('on');
      });
    });
    if (lightbox) lightbox.addEventListener('click', () => lightbox.classList.remove('on'));
  }

  document.addEventListener('mei:viewchange', event => {
    if (event.detail && event.detail.view === 'time') {
      buildEventCache();
      updateTimeline();
    } else if (audio) {
      audio.pause();
    }
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    buildEventCache();
    updateTimeline();
  });

  initLazyImages();
  renderTimeline();
  loadPlaceIds().finally(() => {
    renderNodes();
    const requestedYear = Number(new URLSearchParams(window.location.search).get('year'));
    if (requestedYear) {
      const targetEvent = TIMELINE_EVENTS.find(event => yearOf(event) === requestedYear);
      const target = targetEvent && document.getElementById(`ev-${eventIndex(targetEvent)}`);
      if (target) {
        target.classList.remove('hide');
        lockUntil = Date.now() + 900;
        activeYear = requestedYear;
        updateTimelineButtons();
        const jump = () => window.scrollTo({
          top: target.getBoundingClientRect().top + window.scrollY - 140,
          behavior: 'auto'
        });
        jump();
        setTimeout(jump, 600);
      }
    }
  });
  initAudio();
  initVideo();
  initLightbox();
  buildEventCache();
  updateTimeline();
})();
