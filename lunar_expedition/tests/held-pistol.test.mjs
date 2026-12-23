import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createHeldPistol } from '../held-pistol.js';

test('foreground pass is skipped before acquisition and preserves the world color and renderer settings', () => {
  const view = createHeldPistol(new THREE.PerspectiveCamera(72, 16 / 9, 0.1, 1200));
  const calls = [];
  const renderer = { autoClear: true,
    clearDepth() { calls.push('depth'); },
    render(scene, camera) {
      assert.equal(this.autoClear, false);
      assert.equal(scene, view.scene);
      assert.equal(camera, view.camera);
      calls.push('foreground');
    } };
  view.render(renderer, false);
  assert.deepEqual(calls, []);
  view.render(renderer, true);
  assert.deepEqual(calls, ['depth', 'foreground']);
  assert.equal(renderer.autoClear, true);
});

test('same four visual batches, independent of world movement and inside the lower-right view on resize', () => {
  const camera = new THREE.PerspectiveCamera(72, 16 / 9, 0.1, 1200);
  const view = createHeldPistol(camera);
  assert.equal(view.model.children.length, 4);
  const initial = view.model.position.clone();
  camera.position.set(80, 2, -40);
  camera.rotation.set(0.5, 1, 0);
  assert.ok(view.model.position.equals(initial));
  for (const aspect of [16 / 9, 4 / 3, 21 / 9, 9 / 16]) {
    camera.aspect = aspect;
    view.resize();
    view.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(view.model);
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const point = new THREE.Vector3(x, y, z).project(view.camera);
      assert.ok(point.x > 0.20 && point.x < 1, 'horizontal bounds: ' + point.x);
      assert.ok(point.y > -1 && point.y < 0, 'vertical bounds: ' + point.y);
    }
  }
});
