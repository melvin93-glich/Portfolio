uniform vec3 uGlow;
uniform vec3 uCream;

varying float vAlpha;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float dist = length(c);
  if (dist > 0.5) discard;

  float core = smoothstep(0.5, 0.05, dist);
  vec3 color = mix(uGlow, uCream, core * 0.55);
  gl_FragColor = vec4(color, core * vAlpha * 0.85);
}
