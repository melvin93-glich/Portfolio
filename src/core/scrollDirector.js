import { ScrollTrigger } from 'gsap/ScrollTrigger';

export const SCENE_META = [
  { id: '01-city', index: '01', name: 'CPU & Kernel', selector: '#hero' },
  { id: '02-about', index: '02', name: 'AI & Vision', selector: '#about' },
  { id: '03-projects', index: '03', name: 'Project Engine', selector: '#work' },
  { id: '04-journey', index: '04', name: 'Experience', selector: '#journey' },
  { id: '05-neural', index: '05', name: 'Neural Core', selector: '#stack' },
  { id: '06-achievements', index: '06', name: 'Algorithms', selector: '#achievements' },
  { id: '07-contact', index: '07', name: 'Output Signal', selector: '#contact' },
];

/**
 * Tracks progress along either the desktop horizontal cinematic track (`main#main`
 * with `scrollLeft`) or vertical fallback scrolling on mobile / reduced motion.
 */
export class ScrollDirector {
  constructor() {
    this.scenes = [];
    this.triggers = [];
    this.listeners = new Set();
    this.track = null;
    this.isHorizontal = false;
    this._onScroll = null;
    this._onResize = null;
    this.state = {
      sceneIndex: 0,
      sceneId: SCENE_META[0].id,
      sceneLabel: SCENE_META[0].index,
      sceneName: SCENE_META[0].name,
      sceneProgress: 0,
      globalProgress: 0,
      lastScrollAt: performance.now(),
    };
  }

  init({ horizontal = false, track = null } = {}) {
    this.isHorizontal = horizontal && Boolean(track);
    this.track = track || document.querySelector('main#main');
    this.scenes = SCENE_META.map((meta, idx) => {
      const el = document.querySelector(`[data-scene="${meta.id}"]`) || document.querySelector(meta.selector);
      return { ...meta, order: idx, el, progress: 0 };
    }).filter(s => s.el);

    if (this.isHorizontal && this.track) {
      this._onScroll = () => this.#updateFromHorizontal();
      this._onResize = () => this.#updateFromHorizontal();
      this.track.addEventListener('scroll', this._onScroll, { passive: true });
      window.addEventListener('resize', this._onResize, { passive: true });
      this.#updateFromHorizontal();
      return;
    }

    // Fallback vertical ScrollTrigger mode (mobile / reduced-motion)
    this.scenes.forEach((scene, idx) => {
      const st = ScrollTrigger.create({
        trigger: scene.el,
        start: 'top center',
        end: 'bottom center',
        onUpdate: self => {
          scene.progress = self.progress;
          this.state.lastScrollAt = performance.now();
          if (self.isActive) {
            this.state.sceneIndex = idx;
            this.state.sceneId = scene.id;
            this.state.sceneLabel = scene.index;
            this.state.sceneName = scene.name;
            this.state.sceneProgress = self.progress;
          }
          this.#updateVerticalGlobal();
          this.#emit();
        },
        onEnter: () => this.#setActiveScene(idx, scene, 0),
        onEnterBack: () => this.#setActiveScene(idx, scene, 1),
      });
      this.triggers.push(st);
    });

    this.#updateVerticalGlobal();
    this.#emit();
  }

  #updateFromHorizontal() {
    if (!this.track) return;
    const maxScroll = Math.max(1, this.track.scrollWidth - this.track.clientWidth);
    const sl = this.track.scrollLeft;
    const progress = Math.min(1, Math.max(0, sl / maxScroll));
    this.state.globalProgress = progress;
    this.state.lastScrollAt = performance.now();

    const probe = sl + this.track.clientWidth * 0.45;
    let activeIdx = 0;
    for (let i = 0; i < this.scenes.length; i++) {
      const el = this.scenes[i].el;
      if (el && el.offsetLeft <= probe) {
        activeIdx = i;
      }
    }
    const activeScene = this.scenes[activeIdx];
    if (activeScene) {
      this.state.sceneIndex = activeIdx;
      this.state.sceneId = activeScene.id;
      this.state.sceneLabel = activeScene.index;
      this.state.sceneName = activeScene.name;
      const w = Math.max(1, activeScene.el.offsetWidth);
      this.state.sceneProgress = Math.min(1, Math.max(0, (probe - activeScene.el.offsetLeft) / w));
    }
    this.#emit();
  }

  #setActiveScene(idx, scene, progressFallback) {
    this.state.sceneIndex = idx;
    this.state.sceneId = scene.id;
    this.state.sceneLabel = scene.index;
    this.state.sceneName = scene.name;
    this.state.sceneProgress = scene.progress ?? progressFallback;
    this.#emit();
  }

  #updateVerticalGlobal() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    this.state.globalProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.getState());
    return () => this.listeners.delete(fn);
  }

  getState() {
    const idleMs = performance.now() - this.state.lastScrollAt;
    return {
      ...this.state,
      isIdle: idleMs > 2000,
    };
  }

  #emit() {
    const snapshot = this.getState();
    this.listeners.forEach(fn => fn(snapshot));
  }

  destroy() {
    if (this._onScroll && this.track) {
      this.track.removeEventListener('scroll', this._onScroll);
    }
    if (this._onResize) {
      window.removeEventListener('resize', this._onResize);
    }
    this.triggers.forEach(t => t.kill());
    this.triggers = [];
    this.listeners.clear();
  }
}
