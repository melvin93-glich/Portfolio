varying vec2 vUv;
varying vec3 vNormal;
varying float vInstanceSeed;

attribute float aSeed;

void main() {
  vUv = uv;
  vInstanceSeed = aSeed;
  vec4 worldPos = instanceMatrix * vec4(position, 1.0);
  vNormal = normalize(mat3(instanceMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
