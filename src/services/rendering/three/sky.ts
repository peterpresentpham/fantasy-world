import * as THREE from 'three';
import { SUNSET, TSceneQuality } from 'src/configs/map/three';
import { hashSeed, simplex2D } from 'src/services/utils/math';
import { TAnimatedPart } from './water';

const SKY_RADIUS = 6000;
const CLOUD_TEXTURE_SIZE = 256;
const CLOUD_SIZE = 3400;

/** A sunset dome: warm at the horizon, night blue overhead, with a glow around the sun. */
export function createSky(center: THREE.Vector3, sunDirection: THREE.Vector3): TAnimatedPart {
  const geometry = new THREE.SphereGeometry(SKY_RADIUS, 32, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new THREE.Color(SUNSET.zenith) },
      middle: { value: new THREE.Color(SUNSET.middle) },
      horizon: { value: new THREE.Color(SUNSET.horizon) },
      sunColor: { value: new THREE.Color(SUNSET.sun) },
      sunDirection: { value: sunDirection },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 zenith;
      uniform vec3 middle;
      uniform vec3 horizon;
      uniform vec3 sunColor;
      uniform vec3 sunDirection;
      varying vec3 vDirection;
      void main() {
        vec3 direction = normalize(vDirection);
        float height = max(direction.y, 0.0);
        vec3 color = mix(horizon, middle, smoothstep(0.0, 0.22, height));
        color = mix(color, zenith, smoothstep(0.16, 0.7, height));
        float towardsSun = max(dot(direction, sunDirection), 0.0);
        color += sunColor * (pow(towardsSun, 8.0) * 0.22 + pow(towardsSun, 900.0) * 3.0);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(geometry, material);
  dome.position.copy(center);
  return {
    object: dome,
    update() {},
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** White clouds whose transparency forms banks; fades out at the rim so no edge shows. */
function createCloudTexture(layer: number) {
  const size = CLOUD_TEXTURE_SIZE;
  const pixels = new Uint8Array(size * size * 4);
  const seed = hashSeed(`three:clouds:${layer}`);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      let density = 0;
      let weight = 0.55;
      for (let octave = 0, scale = 5; octave < 4; octave += 1, scale *= 2.1) {
        density += simplex2D(u * scale, v * scale * 1.5, seed + octave) * weight;
        weight *= 0.5;
      }
      const rim = Math.min(1, (0.5 - Math.hypot(u - 0.5, v - 0.5)) * 5);
      const cover = THREE.MathUtils.smoothstep(density, 0.58, 0.86) * Math.max(0, rim);
      const offset = (y * size + x) * 4;
      pixels.fill(255, offset, offset + 3);
      pixels[offset + 3] = cover * 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Thin cloud banks that drift in a slow circle high above the land. */
export function createClouds(center: THREE.Vector3, quality: TSceneQuality): TAnimatedPart {
  const group = new THREE.Group();
  const parts = Array.from({ length: quality.cloudLayers }, (_, index) => {
    const geometry = new THREE.PlaneGeometry(CLOUD_SIZE, CLOUD_SIZE);
    const texture = createCloudTexture(index);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      color: SUNSET.cloud,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: true,
    });
    const layer = new THREE.Mesh(geometry, material);
    layer.rotation.x = -Math.PI / 2;
    layer.position.y = 130 + index * 45;
    group.add(layer);
    return { layer, geometry, texture, material };
  });
  group.position.copy(center);
  return {
    object: group,
    update(seconds) {
      parts.forEach(({ layer }, index) => {
        layer.rotation.z = seconds * (index % 2 === 0 ? 0.004 : -0.003);
      });
    },
    dispose() {
      for (const { geometry, texture, material } of parts) {
        geometry.dispose();
        texture.dispose();
        material.dispose();
      }
    },
  };
}
