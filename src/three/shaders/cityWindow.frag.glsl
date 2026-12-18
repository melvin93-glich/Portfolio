uniform float uTime;
uniform vec3 uPrimary;
uniform vec3 uGlow;
uniform vec3 uCream;
uniform vec3 uVoid;

varying vec2 vUv;
varying vec3 vNormal;
varying float vInstanceSeed;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  // Roof faces stay dark with subtle rim
  float isRoof = step(0.7, abs(vNormal.y));

  // Procedural window grid
  vec2 grid = vec2(6.0, 18.0);
  vec2 cell = floor(vUv * grid);
  vec2 local = fract(vUv * grid);

  float windowMask = step(0.18, local.x) * step(local.x, 0.82) * step(0.24, local.y) * step(local.y, 0.78);
  float rnd = hash21(cell + vInstanceSeed * 17.3);
  float pulse = 0.65 + 0.35 * sin(uTime * 1.4 + rnd * 12.0);
  float lit = step(0.52, rnd) * windowMask * (1.0 - isRoof);

  // Occasional cream accent windows
  float isCream = step(0.92, rnd);
  vec3 winColor = mix(uGlow, uCream, isCream * 0.75);

  vec3 base = mix(uVoid, uPrimary * 0.35, 0.25 + 0.25 * abs(vNormal.x));
  vec3 color = mix(base, winColor * pulse, lit * 0.9);

  // Subtle vertical edge glow
  float edge = smoothstep(0.45, 0.5, abs(vUv.x - 0.5));
  color += uPrimary * edge * 0.22;

  gl_FragColor = vec4(color, 1.0);
}
