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
  vec2 coord = vWorldPos.xz * 0.28;
  vec2 cell = floor(coord);
  vec2 f = fract(coord);

  float lineX = smoothstep(0.045, 0.0, abs(f.x - 0.5));
  float lineY = smoothstep(0.045, 0.0, abs(f.y - 0.5));

  float rnd = hash21(cell);
  float activeTrace = step(0.52, rnd);

  // Soldered via pads at PCB intersections
  float distToCenter = length(f - 0.5);
  float viaPad = smoothstep(0.11, 0.06, distToCenter) * step(0.66, rnd);

  // Horizontal travelling bus signal along +X
  float pulseWave = sin(vWorldPos.x * 0.28 - uTime * 2.6 + rnd * 6.2831);
  float pulse = smoothstep(0.76, 1.0, pulseWave) * activeTrace;

  vec3 base = uBg;
  float traceStrength = max(lineX, lineY) * (0.16 + 0.42 * activeTrace);
  vec3 col = mix(base, uText * 0.35, traceStrength);
  col += uAccent * pulse * max(lineX, lineY) * 0.95;
  col += uText * viaPad * 0.55;

  // Fade gently along depth (Z) so horizon melts cleanly into forest green fog
  float zFade = 1.0 - smoothstep(14.0, 58.0, abs(vWorldPos.z + 6.0));
  float alpha = clamp((traceStrength + viaPad + pulse) * zFade * uBoot, 0.0, 0.85);

  gl_FragColor = vec4(col, alpha);
}
