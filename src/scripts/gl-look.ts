/**
 * WEB-0017: shared "real material" look for the 3D scenes: filmic tone mapping, a studio environment for
 * reflections (generated in code, no download), soft sun shadows and painted-metal materials.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function realLook(renderer: THREE.WebGLRenderer, scene: THREE.Scene, exposure = 1): THREE.Texture {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  return env;
}

/** A sun that casts soft shadows over a box of `half` world units around the origin. */
export function shadowSun(color: number, intensity: number, pos: THREE.Vector3Like, half: number) {
  const sun = new THREE.DirectionalLight(color, intensity);
  sun.position.set(pos.x, pos.y, pos.z);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const c = sun.shadow.camera;
  c.left = c.bottom = -half;
  c.right = c.top = half;
  c.near = 10;
  c.far = 8000;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 1.5;
  sun.shadow.radius = 6;
  return sun;
}

export const paint = (color: number, rough = 0.32) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: rough,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
export const metal = (color: number, rough = 0.35) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.9 });
export const rubber = () =>
  new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.92, metalness: 0 });
export const tinted = () =>
  new THREE.MeshPhysicalMaterial({
    color: 0x0d1218,
    roughness: 0.04,
    metalness: 0.1,
    clearcoat: 1,
    side: THREE.DoubleSide,
  });

/** An invisible floor that only shows the shadows falling on it. */
export function shadowFloor(size: number, opacity = 0.28) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}
