/**
 * Quality tier configuration and runtime frame-time governor with hysteresis.
 */
export const QUALITY_TIERS = {
  high: {
    name: 'high',
    pixelRatioCap: 2,
    bloom: true,
    densityScale: 1.0,
    pointerEffects: true,
    glassBlur: true,
    idleFps: 30,
  },
  medium: {
    name: 'medium',
    pixelRatioCap: 1.5,
    bloom: false,
    densityScale: 0.6,
    pointerEffects: true,
    glassBlur: true,
    idleFps: 30,
  },
  low: {
    name: 'low',
    pixelRatioCap: 1.25,
    bloom: false,
    densityScale: 0.35,
    pointerEffects: false,
    glassBlur: false,
    idleFps: 30,
  },
};

export function pickInitialQuality(capabilities) {
  if (capabilities.isTouch || window.innerWidth < 768) {
    return QUALITY_TIERS.low;
  }
  const cores = navigator.hardwareConcurrency || 4;
  if (cores <= 4) {
    return QUALITY_TIERS.medium;
  }
  return QUALITY_TIERS.high;
}

export class QualityGovernor {
  constructor(initialTier, onChange) {
    this.tier = initialTier;
    this.onChange = onChange;
    this.samples = [];
    this.windowSize = 45;
    this.cooldownFrames = 0;
  }

  recordFrame(deltaMs) {
    if (this.cooldownFrames > 0) {
      this.cooldownFrames -= 1;
      return;
    }
    this.samples.push(deltaMs);
    if (this.samples.length < this.windowSize) return;

    const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
    this.samples.length = 0;

    // Step down if average frame time > 24ms (~41 fps)
    if (avg > 24 && this.tier.name !== 'low') {
      const next = this.tier.name === 'high' ? QUALITY_TIERS.medium : QUALITY_TIERS.low;
      this.tier = next;
      this.cooldownFrames = 120;
      this.onChange?.(next);
    } else if (avg < 13 && this.tier.name === 'medium') {
      // Step up with hysteresis if solidly under 13ms
      this.tier = QUALITY_TIERS.high;
      this.cooldownFrames = 180;
      this.onChange?.(QUALITY_TIERS.high);
    }
  }
}
