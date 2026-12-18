uniform float uTime;
uniform float uPixelRatio;

attribute float aSpeed;
attribute float aOffset;

varying float vAlpha;

void main() {
  vec3 pos = position;
  // Stream particles forward along Z toward the city horizon
  float travel = mod(pos.z + uTime * aSpeed + aOffset * 20.0, 76.0) - 34.0;
  pos.z = travel;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = clamp((16.0 * uPixelRatio) / max(1.0, -mvPosition.z), 1.5, 6.0);

  float fadeIn = smoothstep(-34.0, -22.0, pos.z);
  float fadeOut = 1.0 - smoothstep(28.0, 42.0, pos.z);
  vAlpha = fadeIn * fadeOut;
}
