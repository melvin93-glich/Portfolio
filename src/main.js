import './styles/fonts.css';
import './styles/style.css';
import './styles/3d.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import { THEME, applyThemeToDocument } from './config/theme.js';
import { detectCapabilities } from './core/capability.js';
import { pickInitialQuality } from './core/quality.js';
import { ScrollDirector } from './core/scrollDirector.js';
import { formatISTTime } from './fx/text.js';

const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];

// Apply centralized palette (#0F372B / #EFE7DA / #E8392B) and capability classes immediately
applyThemeToDocument(document);
const capabilities = detectCapabilities();
const initialQuality = pickInitialQuality(capabilities);
const prefersReduced = capabilities.prefersReducedMotion;

const preloader = $('#preloader');
const counterEl = $('.preloader-counter');
const curtain = $('.preloader-curtain');

function runPreloader() {
  return new Promise(resolve => {
    if (!preloader || !counterEl || !curtain || prefersReduced) {
      if (counterEl) counterEl.textContent = '100';
      resolve();
      return;
    }

    let completedSteps = 1;
    const totalSteps = 4;
    let targetProgress = (completedSteps / totalSteps) * 100;
    let displayProgress = 0;
    let allReady = false;

    const markStep = () => {
      completedSteps = Math.min(completedSteps + 1, totalSteps);
      targetProgress = (completedSteps / totalSteps) * 100;
      if (completedSteps >= totalSteps) allReady = true;
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(markStep, markStep);
    } else {
      markStep();
    }

    const heroImg = $('.hero-portrait-img');
    if (heroImg && !heroImg.complete) {
      heroImg.addEventListener('load', markStep, { once: true });
      heroImg.addEventListener('error', markStep, { once: true });
    } else {
      markStep();
    }

    if (document.readyState === 'complete') {
      markStep();
    } else {
      window.addEventListener('load', markStep, { once: true });
    }

    function tick() {
      displayProgress += (targetProgress - displayProgress) * 0.16;
      if (allReady && targetProgress - displayProgress < 0.8) {
        displayProgress = 100;
      }
      counterEl.textContent = Math.round(displayProgress);

      if (displayProgress >= 100 && allReady) {
        gsap.to(curtain, { height: '100%', duration: 0.65, ease: 'power3.inOut', onComplete: resolve });
      } else {
        requestAnimationFrame(tick);
      }
    }
    requestAnimationFrame(tick);
  });
}

let lenis;
function initLenis() {
  if (prefersReduced) return;
  lenis = new Lenis({
    duration: 1.15,
    easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  // Single driver: GSAP ticker steps Lenis and syncs ScrollTrigger
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

function initScrollReveals() {
  if (prefersReduced) return;
  $$('[data-reveal]').filter(el => !el.closest('.section--hero')).forEach(el => {
    gsap.fromTo(
      el,
      { y: 28, opacity: 0.92 },
      {
        y: 0,
        opacity: 1,
        duration: 0.75,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 90%',
          toggleActions: 'play none none reverse',
        },
      }
    );
  });
}

function scrollToTarget(target) {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el) return;
  if (lenis) {
    lenis.scrollTo(el, { offset: 0, duration: 1.1 });
    return;
  }
  el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
}

function initCursor() {
  const dot = $('.cursor-dot');
  const ring = $('.cursor-ring');
  const label = $('.cursor-label');
  if (!dot || !ring || !label) return;
  if (prefersReduced || capabilities.isTouch) return;

  let mouseX = 0, mouseY = 0;
  let dotX = 0, dotY = 0;
  let ringX = 0, ringY = 0;
  let cursorRafId = null;

  function animateCursor() {
    dotX += (mouseX - dotX) * 0.9;
    dotY += (mouseY - dotY) * 0.9;
    ringX += (mouseX - ringX) * 0.15;
    ringY += (mouseY - ringY) * 0.15;

    const settled =
      Math.abs(mouseX - dotX) < 0.05 &&
      Math.abs(mouseY - dotY) < 0.05 &&
      Math.abs(mouseX - ringX) < 0.05 &&
      Math.abs(mouseY - ringY) < 0.05;

    if (settled) {
      dotX = mouseX; dotY = mouseY;
      ringX = mouseX; ringY = mouseY;
    }

    dot.style.left = dotX + 'px';
    dot.style.top = dotY + 'px';
    ring.style.left = ringX + 'px';
    ring.style.top = ringY + 'px';
    label.style.left = mouseX + 'px';
    label.style.top = (mouseY - 30) + 'px';

    if (settled) {
      cursorRafId = null;
    } else {
      cursorRafId = requestAnimationFrame(animateCursor);
    }
  }

  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!cursorRafId) {
      cursorRafId = requestAnimationFrame(animateCursor);
    }
  }, { passive: true });

  $$('.magnetic').forEach(el => {
    el.addEventListener('mouseenter', () => {
      ring.style.width = '52px';
      ring.style.height = '52px';
      ring.style.borderColor = THEME.accent;
    });
    el.addEventListener('mouseleave', () => {
      ring.style.width = '';
      ring.style.height = '';
      ring.style.borderColor = '';
    });
  });

  $$('[data-cursor]').forEach(el => {
    el.addEventListener('mouseenter', () => {
      label.textContent = el.dataset.cursor.toUpperCase();
      label.classList.add('visible');
      ring.style.width = '0';
      ring.style.height = '0';
      ring.style.opacity = '0';
    });
    el.addEventListener('mouseleave', () => {
      label.classList.remove('visible');
      ring.style.width = '';
      ring.style.height = '';
      ring.style.opacity = '';
    });
  });
}

function setActiveLink(id) {
  $$('.nav-links a').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === id);
  });
}

function initNav() {
  const menuToggle = $('.nav-toggle');
  const menuOverlay = $('.menu-overlay');

  if (menuToggle && menuOverlay) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuOverlay.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', isOpen);
      menuOverlay.setAttribute('aria-hidden', !isOpen);
      document.body.classList.toggle('no-scroll', isOpen);
      document.documentElement.classList.toggle('menu-open', isOpen);
    });

    $$('[data-menu-link]').forEach(a => {
      a.addEventListener('click', () => {
        menuOverlay.classList.remove('open');
        document.body.classList.remove('no-scroll');
        document.documentElement.classList.remove('menu-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuOverlay.setAttribute('aria-hidden', 'true');
      });
    });
  }

  $$('[data-nav-link], [href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        scrollToTarget(href);
      }
    });
  });
}

function initScrollProgress() {
  const bar = $('.scroll-progress-bar');
  if (!bar) return;
  window.addEventListener('scroll', () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
  }, { passive: true });
}

function initHeroParallax() {
  const artWrap = $('.hero-art-wrap');
  const portrait = $('.hero-portrait');
  const hero = $('#hero');
  if (!artWrap || !hero || prefersReduced) return;

  if (portrait) {
    gsap.fromTo(
      portrait,
      { opacity: 0.25, y: 20, scale: 1.04 },
      { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out', delay: 0.1 }
    );
  }

  if (capabilities.isTouch) return;
  hero.addEventListener('mousemove', e => {
    const rect = hero.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(artWrap, {
      x: nx * 16,
      y: ny * 12,
      duration: 0.7,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  }, { passive: true });
}

const MIND_DATA = {
  ml: {
    badge: 'SUPERVISED / UNSUPERVISED',
    title: 'Machine Learning',
    desc: 'Turning structured features into reliable predictions through clean preprocessing, model selection, and iterative evaluation.',
    steps: ['Raw Data', 'Feature Eng.', 'Model Training', 'Evaluation'],
    highlight: 2,
  },
  dl: {
    badge: 'DEEP ARCHITECTURES',
    title: 'Deep Learning',
    desc: 'Layered neural representations that learn hierarchical patterns automatically across large, complex datasets.',
    steps: ['Input Tensor', 'Hidden Layers', 'Backprop', 'Inference'],
    highlight: 1,
  },
  cv: {
    badge: 'VISUAL PERCEPTION',
    title: 'Computer Vision',
    desc: 'Extracting structure and meaning from images and video using OCR, feature maps, and object-level detection.',
    steps: ['Image Input', 'Feature Maps', 'Detection', 'Post-Process'],
    highlight: 2,
  },
  nlp: {
    badge: 'LANGUAGE MODELS',
    title: 'Natural Language Processing',
    desc: 'Tokenization, semantic embeddings, and transformer attention to turn human language into actionable computation.',
    steps: ['Tokenize', 'Embeddings', 'Self-Attention', 'Response'],
    highlight: 2,
  },
  rag: {
    badge: 'GROUNDED GENERATION',
    title: 'Retrieval-Augmented Generation',
    desc: 'Pairing vector similarity search with language models so answers stay anchored in verifiable domain knowledge.',
    steps: ['Query Embed', 'Vector Search', 'Context Pack', 'LLM Output'],
    highlight: 1,
  },
  agents: {
    badge: 'ORCHESTRATION',
    title: 'Agentic AI',
    desc: 'Multi-step workflows where reasoning models coordinate tools, state, and checks to complete real engineering tasks.',
    steps: ['Goal Parse', 'Tool Select', 'Execute', 'Verify'],
    highlight: 1,
  },
  data: {
    badge: 'ANALYTICS',
    title: 'Data Science',
    desc: 'Cleaning messy datasets, modeling key KPIs, and communicating trends through clear, decision-ready visualizations.',
    steps: ['Ingest CSV', 'Clean & Model', 'Analyze', 'Dashboard'],
    highlight: 3,
  },
};

function initMindExplorer() {
  const tabs = $$('[data-mind-tab]');
  if (!tabs.length) return;
  const badgeEl = $('#mind-badge');
  const titleEl = $('#mind-title');
  const descEl = $('#mind-desc');
  const flowEl = $('#mind-flow');

  function activate(key) {
    const item = MIND_DATA[key];
    if (!item) return;
    tabs.forEach(t => {
      const active = t.dataset.mindTab === key;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active);
    });
    if (badgeEl) badgeEl.textContent = item.badge;
    if (titleEl) titleEl.textContent = item.title;
    if (descEl) descEl.textContent = item.desc;
    if (flowEl) {
      flowEl.innerHTML = item.steps
        .map((label, idx) => {
          const stepCls = idx === item.highlight ? 'mind-step is-highlight' : 'mind-step';
          const num = String(idx + 1).padStart(2, '0');
          const arrow = idx < item.steps.length - 1 ? '<div class="mind-arrow" aria-hidden="true">&rarr;</div>' : '';
          return `<div class="${stepCls}"><span>${num}</span><strong>${label}</strong></div>${arrow}`;
        })
        .join('');
    }
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => activate(tab.dataset.mindTab));
  });
}

function initWorkTouchInteractions() {
  if (!capabilities.isTouch) return;
  const cards = $$('.work-card');
  cards.forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('a')) return;
      const wasActive = card.classList.contains('is-active');
      cards.forEach(c => c.classList.remove('is-active'));
      if (!wasActive) card.classList.add('is-active');
    });
  });
}

function initCounters() {
  $$('[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count, 10);
    const suffix = el.dataset.suffix || '';
    const numEl = el.querySelector('.stat-number, .big-stat-number');
    if (!numEl) return;
    // Always display exact final numbers immediately in horizontal mode / reduced motion
    numEl.textContent = target + suffix;
  });
}

function showToast(msg) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => toast.classList.remove('show'), 2500);
}

function initCopyEmail() {
  const btn = $('.copy-email');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const email = btn.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = email;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    btn.classList.add('copied');
    showToast('Email copied to clipboard!');
    setTimeout(() => btn.classList.remove('copied'), 2000);
  });
}

function initLocalTime() {
  const el = $('#local-time');
  const hudTimeEl = $('#hud-time');
  if (!el && !hudTimeEl) return;
  function update() {
    const formatted = formatISTTime();
    if (el) el.textContent = formatted;
    if (hudTimeEl) hudTimeEl.textContent = `${formatted} IST`;
  }
  update();
  setInterval(update, 1000);
}

function initBackToTop() {
  const btn = $('.back-to-top');
  if (!btn) return;
  btn.addEventListener('click', e => {
    e.preventDefault();
    scrollToTarget('#hero');
  });
}

function initHud(scrollDirector, getEngine) {
  const sceneEl = $('#hud-scene');
  const depthEl = $('#hud-depth');
  const fillEl = $('#hud-journey-fill');
  const skipBtn = $('#hud-skip-intro');
  const indexLinks = $$('[data-scene-link]');

  scrollDirector.subscribe(state => {
    const pct = Math.round(state.globalProgress * 100);
    if (sceneEl) sceneEl.textContent = `${state.sceneLabel} / ${state.sceneName.toUpperCase()}`;
    if (depthEl) depthEl.textContent = `${pct}%`;
    if (fillEl) fillEl.style.width = `${pct}%`;
    indexLinks.forEach(link => {
      link.classList.toggle('active', link.dataset.sceneLink === state.sceneId);
    });
    const activeSection = scrollDirector.scenes[state.sceneIndex];
    if (activeSection?.selector) setActiveLink(activeSection.selector);
  });

  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      const engine = getEngine();
      engine?.skipIntro();
      skipBtn.classList.add('is-hidden');
    });
  }
}

async function init() {
  gsap.registerPlugin(ScrollTrigger);

  await runPreloader();

  document.documentElement.classList.add('is-loaded');
  document.documentElement.classList.remove('no-js');

  if (preloader) {
    gsap.to(preloader, { opacity: 0, duration: 0.4, onComplete: () => preloader.remove() });
  }

  initLenis();
  initCursor();
  initNav();
  initScrollProgress();
  initScrollReveals();
  initHeroParallax();
  initMindExplorer();
  initWorkTouchInteractions();
  initCounters();
  initCopyEmail();
  initLocalTime();
  initBackToTop();

  const scrollDirector = new ScrollDirector();
  scrollDirector.init({ horizontal: false });

  let activeEngine = null;
  initHud(scrollDirector, () => activeEngine);

  // Lazy-load horizontal 3D Computational Universe after first paint
  if (capabilities.webgl) {
    const boot3D = async () => {
      const canvas = $('#webgl-canvas');
      if (!canvas) return;
      const { mountEngine } = await import('./three/engine.js');
      activeEngine = mountEngine({
        canvas,
        initialQuality,
        scrollDirector,
        onIntroComplete: () => {
          const skipBtn = $('#hud-skip-intro');
          if (skipBtn) skipBtn.classList.add('is-hidden');
        },
      });
      window.__PORTFOLIO_CTX__ = { capabilities, initialQuality, scrollDirector, engine: activeEngine };
    };

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => { boot3D(); }, { timeout: 600 });
    } else {
      requestAnimationFrame(() => { boot3D(); });
    }
  } else {
    window.__PORTFOLIO_CTX__ = { capabilities, initialQuality, scrollDirector };
  }
}

setTimeout(() => {
  if (preloader && preloader.parentNode) {
    preloader.style.display = 'none';
    document.documentElement.classList.add('is-loaded');
  }
}, 4000);

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
