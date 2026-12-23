import * as THREE from 'three';
import { createLaserPistol } from './base-armory.js';

// Purely visual foreground layer: it never enters the world scene, collisions,
// or the mission's interaction rules. The existing pickup model is reused.
export function createHeldPistol(worldCamera) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(worldCamera.fov, worldCamera.aspect, 0.1, 10);
  const model = createLaserPistol();
  model.name = 'held-laser-pistol';
  model.rotation.set(0.08, 2.0, 0.10);
  model.traverse((part) => {
    if (part.isMesh) {
      part.castShadow = false;
      part.receiveShadow = false;
      // A soft visor fill keeps the same material colors legible in darkness.
      part.material.metalness *= 0.45;
    }
  });
  scene.add(model, new THREE.HemisphereLight(0xc8dbe0, 0x303944, 1.15));
  const key = new THREE.DirectionalLight(0xe1ecf5, 2.0);
  key.position.set(-2, 4, 3);
  scene.add(key);

  function resize() {
    camera.fov = worldCamera.fov;
    camera.aspect = worldCamera.aspect;
    camera.updateProjectionMatrix();
    const depth = 2.2;
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * depth;
    const halfWidth = halfHeight * camera.aspect;
    model.position.set(halfWidth * 0.57, -halfHeight * 0.38, -depth);
    model.scale.setScalar(0.54 * Math.min(1, camera.aspect / (16 / 9)));
  }
  resize();

  function render(renderer, acquired) {
    if (!acquired) return;
    // Keep the landscape's color buffer but discard its depth. Nearby terrain
    // and walls cannot clip this camera-relative foreground object.
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    try {
      renderer.clearDepth();
      renderer.render(scene, camera);
    } finally {
      renderer.autoClear = autoClear;
    }
  }

  return { scene, camera, model, resize, render };
}
