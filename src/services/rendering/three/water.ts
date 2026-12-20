import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { SUNSET, TSceneQuality } from 'src/configs/map/three';
import { createSeededRandom } from 'src/services/utils/math';

const NORMAL_MAP_SIZE = 256;
const WAVE_COUNT = 28;
/** Bigger means flatter waves. */
const STEEPNESS = 6;
const SEA_SIZE = 9000;

/** A small wave pattern that repeats without a seam: every wave fits a whole number of times. */
export function createWavePixels(size: number): Uint8Array {
  const random = createSeededRandom('three:waves');
  const waves = Array.from({ length: WAVE_COUNT }, () => {
    const angle = random() * Math.PI * 2;
    const count = 2 + random() * 13;
    const kx = Math.round(Math.cos(angle) * count);
    const ky = Math.round(Math.sin(angle) * count);
    return { kx, ky, phase: random() * Math.PI * 2, height: 0.5 / (1 + Math.hypot(kx, ky)) };
  });
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let slopeX = 0;
      let slopeY = 0;
      for (const { kx, ky, phase, height } of waves) {
        const slope = height * Math.cos(((x * kx + y * ky) / size) * Math.PI * 2 + phase);
        slopeX += slope * kx;
        slopeY += slope * ky;
      }
      const length = Math.hypot(slopeX, slopeY, STEEPNESS);
      const offset = (y * size + x) * 4;
      pixels[offset] = (-slopeX / length) * 127.5 + 127.5;
      pixels[offset + 1] = (-slopeY / length) * 127.5 + 127.5;
      pixels[offset + 2] = (STEEPNESS / length) * 127.5 + 127.5;
      pixels[offset + 3] = 255;
    }
  }
  return pixels;
}

export type TAnimatedPart = {
  object: THREE.Object3D;
  /** `seconds` since the scene started */
  update: (seconds: number) => void;
  dispose: () => void;
};

/** The sea: mirrors the land and the sky, or only glints in the sun on slow devices. */
export function createSea(
  center: THREE.Vector3,
  sunDirection: THREE.Vector3,
  quality: TSceneQuality
): TAnimatedPart {
  const normals = new THREE.DataTexture(
    createWavePixels(NORMAL_MAP_SIZE),
    NORMAL_MAP_SIZE,
    NORMAL_MAP_SIZE
  );
  normals.wrapS = THREE.RepeatWrapping;
  normals.wrapT = THREE.RepeatWrapping;
  normals.magFilter = THREE.LinearFilter;
  normals.minFilter = THREE.LinearMipmapLinearFilter;
  normals.generateMipmaps = true;
  normals.needsUpdate = true;
  const geometry = new THREE.PlaneGeometry(SEA_SIZE, SEA_SIZE);

  if (quality.mirrorSize === null) {
    normals.repeat.set(SEA_SIZE / 90, SEA_SIZE / 90);
    const material = new THREE.MeshStandardMaterial({
      color: SUNSET.water,
      roughness: 0.28,
      metalness: 0.35,
      normalMap: normals,
      normalScale: new THREE.Vector2(0.5, 0.5),
      transparent: true,
      opacity: 0.9,
    });
    const sea = new THREE.Mesh(geometry, material);
    sea.rotation.x = -Math.PI / 2;
    sea.position.copy(center);
    return {
      object: sea,
      update(seconds) {
        normals.offset.set(seconds * 0.012, seconds * 0.008);
      },
      dispose() {
        geometry.dispose();
        material.dispose();
        normals.dispose();
      },
    };
  }

  const sea = new Water(geometry, {
    textureWidth: quality.mirrorSize,
    textureHeight: quality.mirrorSize,
    waterNormals: normals,
    sunDirection,
    sunColor: SUNSET.sun,
    waterColor: SUNSET.water,
    distortionScale: 5,
    alpha: 0.94,
    fog: true,
  });
  const { uniforms } = sea.material;
  uniforms.size.value = 2.2;
  sea.material.transparent = true;
  sea.rotation.x = -Math.PI / 2;
  sea.position.copy(center);
  return {
    object: sea,
    update(seconds) {
      uniforms.time.value = seconds * 0.35;
    },
    dispose() {
      geometry.dispose();
      // Water keeps its mirror picture to itself; the texture knows the target it belongs to
      const mirror = uniforms.mirrorSampler.value as THREE.Texture & {
        renderTarget?: THREE.WebGLRenderTarget | null;
      };
      mirror.renderTarget?.dispose();
      sea.material.dispose();
      normals.dispose();
    },
  };
}
