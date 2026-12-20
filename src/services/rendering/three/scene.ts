import * as THREE from 'three';
import { SUNSET, TERRAIN_HEIGHTS, TSceneQuality } from 'src/configs/map/three';
import { buildTerrainGeometry } from 'src/services/rendering/threeTerrain';
import { TMesh } from 'src/types/global';
import { createClouds, createSky } from './sky';
import { createSea } from './water';

export type TWorldScene = {
  scene: THREE.Scene;
  /** middle of the map at sea level */
  center: THREE.Vector3;
  update: (seconds: number) => void;
  dispose: () => void;
};

type TSceneInput = {
  mesh: TMesh;
  seaLevel: number;
  quality: TSceneQuality;
};

/** The land in a sea at sunset. Y points up; map x and y lie along world x and z. */
export function createWorldScene({ mesh, seaLevel, quality }: TSceneInput): TWorldScene {
  const { width, height } = mesh;
  const scene = new THREE.Scene();
  const center = new THREE.Vector3(width / 2, 0, height / 2);
  const size = Math.max(width, height);
  const sunDirection = new THREE.Vector3(...SUNSET.sunDirection).normalize();
  scene.background = new THREE.Color(SUNSET.horizon);
  // Mist that swallows the far sea, so water and sky meet without a line
  scene.fog = new THREE.Fog(SUNSET.horizon, size * 1.1, size * 3.6);

  const sun = new THREE.DirectionalLight(SUNSET.sun, 3.4);
  sun.position.copy(center).addScaledVector(sunDirection, size * 1.4);
  sun.target.position.copy(center);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(quality.shadowSize);
  Object.assign(sun.shadow.camera, {
    left: -size * 0.65,
    right: size * 0.65,
    top: size * 0.4,
    bottom: -size * 0.4,
    near: 1,
    far: size * 3,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target, new THREE.HemisphereLight('#9fb0e0', '#5b3f35', 1.5));

  const landMaterial = new THREE.MeshStandardMaterial({
    roughness: 0.85,
    metalness: 0,
    vertexColors: true,
  });
  const landGeometry = buildTerrainGeometry(mesh, seaLevel);
  if (landGeometry) {
    const land = new THREE.Mesh(landGeometry, landMaterial);
    land.castShadow = true;
    land.receiveShadow = true;
    scene.add(land);
  }

  // Beyond the map there is no sea floor; without this the clear water would show the sky below
  const depthGeometry = new THREE.PlaneGeometry(9000, 9000);
  const depthMaterial = new THREE.MeshBasicMaterial({ color: SUNSET.deepWater });
  const depth = new THREE.Mesh(depthGeometry, depthMaterial);
  depth.rotation.x = -Math.PI / 2;
  depth.position.set(center.x, TERRAIN_HEIGHTS.base - 1, center.z);
  scene.add(depth);

  const parts = [
    createSky(center, sunDirection),
    createSea(center, sunDirection, quality),
    createClouds(center, quality),
  ];
  for (const { object } of parts) scene.add(object);

  return {
    scene,
    center,
    update(seconds) {
      for (const part of parts) part.update(seconds);
    },
    dispose() {
      for (const part of parts) part.dispose();
      landGeometry?.dispose();
      landMaterial.dispose();
      depthGeometry.dispose();
      depthMaterial.dispose();
      sun.dispose();
    },
  };
}
