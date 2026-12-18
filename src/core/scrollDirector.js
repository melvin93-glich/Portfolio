import { ScrollTrigger } from 'gsap/ScrollTrigger';

export const SCENE_META = [
  { id: '01-city', index: '01', name: 'Digital City', selector: '#hero' },
  { id: '02-about', index: '02', name: 'About Plaza', selector: '#about' },
  { id: '03-projects', index: '03', name: 'Project Universe', selector: '#work' },
  { id: '04-journey', index: '04', name: 'Journey Corridor', selector: '#journey' },
  { id: '05-neural', index: '05', name: 'Neural Network', selector: '#stack' },
  { id: '06-achievements', index: '06', name: 'Milestones', selector: '#achievements' },
  { id: '07-contact', index: '07', name: 'Output Beam', selector: '#contact' },
];

/**
 * Computes scene boundaries from actual [data-scene] DOM elements
 * and tracks per-scene + global scroll progress via ScrollTrigger.
 */
export class ScrollDirector {
  constructor() {
    this.scenes = [];
    this.triggers = [];
    this.listeners = new Set();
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

  init() {
    this.scenes = SCENE_META.map((meta, idx) => {
      const el = document.querySelector(`[data-scene="${meta.id}"]`) || document.querySelector(meta.selector);
      return { ...meta, order: idx, el, progress: 0 };
    }).filter(s => s.el);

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
          this.#updateGlobalProgress();
          this.#emit();
        },
        onEnter: () => this.#setActiveScene(idx, scene, 0),
        onEnterBack: () => this.#setActiveScene(idx, scene, 1),
      });
      this.triggers.push(st);
    });

    // Global scroll progress
    const globalSt = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: self => {
        this.state.globalProgress = self.progress;
        this.state.lastScrollAt = performance.now();
        this.#emit();
      },
    });
    this.triggers.push(globalSt);

    this.#updateGlobalProgress();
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

  #updateGlobalProgress() {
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
    this.triggers.forEach(t => t.kill());
    this.triggers = [];
    this.listeners.clear();
  }
}
