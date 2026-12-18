uniform float uTime;
uniform float uBoot;
uniform vec3 uBg;
uniform vec3 uAccent;
uniform vec3 uGlow;
uniform vec3 uText;

varying vec2 vUv;
varying vec3 vWorldPos;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

void main() {
  vec2 coord = vWorldPos.xz * 0.24;
  vec2 cell = floor(coord);
  vec2 f = fract(coord);

  // Fine PCB trace grid
  float lineX = smoothstep(0.04, 0.0, abs(f.x - 0.5));
  float lineY = smoothstep(0.04, 0.0, abs(f.y - 0.5));

  float rnd = hash21(cell);
  float activeTrace = step(0.55, rnd);

  // Via pads at intersections
  float distToCenter = length(f - 0.5);
  float viaPad = smoothstep(0.11, 0.06, distToCenter) * step(0.68, rnd);

  // Travelling data pulse along traces
  float pulseWave = sin(vWorldPos.z * 0.35 + uTime * 2.8 + rnd * 6.2831);
  float pulse = smoothstep(0.75, 1.0, pulseWave) * activeTrace;

  // Radial boot expansion from kernel origin
  float distOrigin = length(vWorldPos.xz - vec2(0.0, 14.0));
  float bootMask = smoothstep(uBoot * 140.0, uBoot * 140.0 - 18.0, distOrigin);

  vec3 base = uBg;
  float traceStrength = max(lineX, lineY) * (0.14 + 0.45 * activeTrace);
  vec3 col = mix(base, uAccent * 0.55, traceStrength);
  col += uGlow * pulse * max(lineX, lineY) * 0.85;
  col += uText * viaPad * 0.55;

  // Distance fade into charcoal void
  float distFade = 1.0 - smoothstep(24.0, 95.0, length(vWorldPos.xz - vec2(0.0, -20.0)));
  float alpha = clamp((traceStrength + viaPad + pulse) * distFade * bootMask, 0.0, 0.9);

  gl_FragColor = vec4(col, alpha);
}
