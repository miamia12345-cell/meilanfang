(() => {
  'use strict';

  const HOME_VIDEO_BASE = './assets/homepage/';
  const HOME_VIDEO_SRC = 'audio/intro-lite.mp4';
  const HOME_VIDEO_POSTER = 'poster/intro-poster.webp';
  const HOME_VIDEO_PRELOAD = 'auto';
  const HOME_BGM_SRC = '';

  const homeView = document.getElementById('home');
  const portalView = document.getElementById('portal');
  const stagesView = document.getElementById('stages');
  const timeView = document.getElementById('time');
  const aboutView = document.getElementById('about');
  const stageBack = document.getElementById('stageBack');
  const siteNav = document.getElementById('siteNav');
  const enterButton = document.getElementById('enterButton');
  const videoStage = document.getElementById('videoStage');
  const videoFallback = document.getElementById('videoFallback');
  const videoStatus = document.getElementById('videoStatus');
  const soundButton = document.getElementById('soundButton');
  const playButton = document.getElementById('playButton');
  const toastEl = document.getElementById('toast');

  const STAGE_TARGETS = ['#ch-0', '#ch-1', '#ch-2', '#ch-3', '#coda-content'];
  let pendingStage = null;

  let video = null;
  let backgroundMusic = null;
  let toastTimer = null;

  function resolveHomeSrc(src) {
    if (!src) return '';
    return /^(https?:|data:|\/|\.\/|\.\.\/)/.test(src) ? src : HOME_VIDEO_BASE + src;
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function setScrollTop(top) {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, top);
    root.style.scrollBehavior = previous;
  }

  function stageScrollTop(index) {
    const target = document.querySelector(STAGE_TARGETS[index]);
    if (!target) return 0;
    const navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-height'), 10) || 64;
    return Math.max(0, target.getBoundingClientRect().top + window.scrollY - navHeight - 12);
  }

  function applyView() {
    const hash = window.location.hash || '#home';
    const isPortal = hash === '#portal';
    const isStages = hash === '#stages';
    const isTime = hash === '#time';
    const view = isTime ? timeView : hash === '#about' ? aboutView : isStages ? stagesView : isPortal ? portalView : homeView;
    const isHome = view === homeView;

    [homeView, portalView, stagesView, timeView, aboutView].forEach(section => {
      if (section) section.hidden = section !== view;
    });

    document.body.classList.toggle('is-home', isHome);
    document.body.classList.toggle('is-content', !isHome);
    document.body.classList.toggle('is-portal', isPortal);
    document.body.classList.toggle('is-stages', isStages);
    document.body.classList.toggle('is-time', isTime);
    if (siteNav) siteNav.hidden = isHome;

    const current = isHome || isPortal ? '' : (isTime || isStages) ? 'time' : 'about';
    document.querySelectorAll('.nav-links a[data-nav]').forEach(link => {
      link.classList.toggle('active', link.dataset.nav === current);
    });

    if (isHome) {
      document.title = '梅兰芳与北京｜时空交织中的城市记忆';
    } else if (isPortal) {
      document.title = '一生一城｜梅兰芳与北京';
    } else if (isStages) {
      document.title = '时间·五段｜梅兰芳与北京';
    } else if (isTime) {
      document.title = '时间·人生｜梅兰芳与北京';
    } else {
      document.title = '关于·项目｜梅兰芳与北京';
    }

    let targetTop = 0;
    if (isTime && pendingStage !== null) {
      const index = pendingStage;
      pendingStage = null;
      targetTop = stageScrollTop(index);
    }
    setScrollTop(targetTop);
    requestAnimationFrame(() => setScrollTop(targetTop));
    document.dispatchEvent(new CustomEvent('mei:viewchange', { detail: { view: isHome ? 'home' : hash.replace('#', '') } }));
  }

  function initVideo() {
    const src = resolveHomeSrc(HOME_VIDEO_SRC);
    if (!src || !videoStage) return;

    video = document.createElement('video');
    video.className = 'home-video';
    video.src = src;
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;
    video.loop = true;
    video.setAttribute('playsinline', '');
    video.preload = HOME_VIDEO_PRELOAD;
    if (HOME_VIDEO_POSTER) video.poster = resolveHomeSrc(HOME_VIDEO_POSTER);

    video.addEventListener('loadeddata', () => {
      if (videoFallback) videoFallback.hidden = true;
      video.play().catch(() => {});
      if (videoStatus) videoStatus.textContent = '当前静音';
      if (playButton) playButton.hidden = false;
      if (soundButton && !backgroundMusic) {
        soundButton.textContent = '开启声音';
        soundButton.setAttribute('aria-pressed', 'false');
      }
    });

    video.addEventListener('error', () => {
      if (video.parentNode) video.parentNode.removeChild(video);
      video = null;
      if (videoFallback) videoFallback.hidden = false;
      if (videoStatus) videoStatus.textContent = '开屏视频加载失败';
      if (playButton) playButton.hidden = true;
      if (soundButton && !backgroundMusic) {
        soundButton.textContent = '开启声音';
        soundButton.setAttribute('aria-pressed', 'false');
      }
      showToast('开屏视频加载失败');
    });

    video.addEventListener('play', () => {
      if (playButton) playButton.textContent = '暂停影像';
    });
    video.addEventListener('pause', () => {
      if (playButton) playButton.textContent = '播放影像';
    });

    videoStage.insertBefore(video, videoFallback);
  }

  function initBackgroundMusic() {
    const src = resolveHomeSrc(HOME_BGM_SRC);
    if (!src) return;
    backgroundMusic = new Audio(src);
    backgroundMusic.preload = 'none';
    backgroundMusic.loop = true;
    if (soundButton) soundButton.textContent = '开启音乐';
  }

  if (enterButton) {
    enterButton.addEventListener('click', () => {
      window.location.hash = '#portal';
      applyView();
    });
  }

  if (soundButton) {
    soundButton.addEventListener('click', async () => {
      if (!backgroundMusic && !video) {
        showToast('暂无音频');
        return;
      }

      if (backgroundMusic) {
        if (backgroundMusic.paused) {
          try {
            await backgroundMusic.play();
            soundButton.textContent = '关闭音乐';
            soundButton.setAttribute('aria-pressed', 'true');
          } catch (error) {
            showToast('浏览器阻止了自动播放，请再次点击开启音乐');
          }
        } else {
          backgroundMusic.pause();
          soundButton.textContent = '开启音乐';
          soundButton.setAttribute('aria-pressed', 'false');
        }
        return;
      }

      video.muted = !video.muted;
      soundButton.textContent = video.muted ? '开启声音' : '关闭声音';
      soundButton.setAttribute('aria-pressed', String(!video.muted));
      if (videoStatus) videoStatus.textContent = video.muted ? '当前静音' : '声音开启';
    });
  }

  if (playButton) {
    playButton.addEventListener('click', async () => {
      if (!video) {
        showToast('视频加载失败');
        return;
      }
      if (video.paused) {
        try {
          await video.play();
        } catch (error) {
          showToast('浏览器阻止了播放，请再次点击');
        }
      } else {
        video.pause();
      }
    });
  }

  function initStageCards() {
    document.querySelectorAll('.stage-card[data-stage]').forEach(card => {
      card.addEventListener('click', () => {
        pendingStage = Number(card.dataset.stage);
        window.location.hash = '#time';
      });
    });
  }

  if (stageBack) {
    stageBack.addEventListener('click', () => {
      pendingStage = null;
      window.location.hash = '#stages';
      applyView();
    });
  }

  window.addEventListener('hashchange', applyView);

  initVideo();
  initBackgroundMusic();
  initStageCards();
  applyView();
})();
