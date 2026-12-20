'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ORBIT_SPEED, SCENE_QUALITY } from 'src/configs/map/three';
import { useMapContext } from 'src/contexts/map.context';
import { createWorldScene } from 'src/services/rendering/three/scene';

const matches = (query: string) => window.matchMedia(query).matches;

/**
 * Returns a callback ref to attach to the 3D container element. A plain
 * RefObject's `.current` mutating from null to a DOM node doesn't trigger
 * effect deps, so toggling 3D mode on (which mounts the container for the
 * first time) would never re-run this hook's setup — a callback ref stores
 * the node in state instead, which does.
 */
export default function useThreeMap() {
  const { mesh, seaLevel } = useMapContext();
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  // The camera circles by itself until the reader takes over; never for people who avoid motion
  const [isOrbiting, setOrbiting] = useState(() => !matches('(prefers-reduced-motion: reduce)'));
  const isOrbitingRef = useRef(isOrbiting);
  const wakeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    isOrbitingRef.current = isOrbiting;
    wakeRef.current?.();
  }, [isOrbiting]);

  useEffect(() => {
    if (!container || mesh.cells.length === 0) return;
    const isStill = matches('(prefers-reduced-motion: reduce)');
    const isWeak = matches('(pointer: coarse)') || navigator.hardwareConcurrency <= 4;
    const quality = SCENE_QUALITY[isWeak ? 'low' : 'high'];
    const world = createWorldScene({ mesh, seaLevel, quality });
    const size = Math.max(mesh.width, mesh.height);

    const aspect = container.clientWidth / container.clientHeight;
    const camera = new THREE.PerspectiveCamera(34, aspect, 5, size * 10);
    camera.position.copy(world.center).add(new THREE.Vector3(size * 0.1, size * 0.24, size * 0.74));

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality.maxPixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Land and sun never move, so one picture of the shadows is enough
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    // Stay above the water and below the far mist
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = size * 0.08;
    controls.maxDistance = size * 1.6;
    controls.autoRotateSpeed = ORBIT_SPEED;
    controls.target.copy(world.center);
    controls.update();

    let frameId = 0;
    let lastFrame = 0;
    let seconds = 0;
    let needsRender = true;
    controls.addEventListener('change', () => {
      needsRender = true;
    });
    controls.addEventListener('start', () => setOrbiting(false));

    function animate(now: number) {
      frameId = requestAnimationFrame(animate);
      const elapsed = now - lastFrame;
      if (elapsed < quality.frameMs) return;
      lastFrame = now;
      // After a hidden tab or a slow frame, go on from where it stopped instead of jumping
      const delta = Math.min(elapsed, 100) / 1000;
      controls.autoRotate = isOrbitingRef.current;
      controls.update(delta);
      if (!isStill) {
        seconds += delta;
        world.update(seconds);
        needsRender = true;
      }
      if (!needsRender) return;
      renderer.render(world.scene, camera);
      needsRender = false;
    }

    function start() {
      cancelAnimationFrame(frameId);
      if (!document.hidden) frameId = requestAnimationFrame(animate);
    }
    wakeRef.current = start;
    document.addEventListener('visibilitychange', start);
    start();

    // observe the container (not the window): it also changes when the side panel opens
    const resizeObserver = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = container;
      if (clientWidth === 0 || clientHeight === 0) return;
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(clientWidth, clientHeight);
      needsRender = true;
    });
    resizeObserver.observe(container);

    return () => {
      wakeRef.current = null;
      cancelAnimationFrame(frameId);
      document.removeEventListener('visibilitychange', start);
      resizeObserver.disconnect();
      controls.dispose();
      world.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [container, mesh, seaLevel]);

  const containerRef = useCallback((node: HTMLDivElement | null) => setContainer(node), []);
  return { containerRef, isOrbiting, setOrbiting };
}
