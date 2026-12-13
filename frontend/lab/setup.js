const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene(),
  stage = $("stage");
const renderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: false,
});
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.append(renderer.domElement);
const camera = new THREE.OrthographicCamera(-20, 20, 14, -14, 0.1, 180);
const ray = new THREE.DirectionalLight(0xfff8ec, 2.2);
ray.position.set(-15, 32, 14);
ray.castShadow = true;
Object.assign(ray.shadow.camera, {
  left: -26,
  right: 26,
  top: 23,
  bottom: -23,
  near: 1,
  far: 90,
});
ray.shadow.mapSize.set(2048, 2048);
ray.shadow.normalBias = 0.019;
ray.shadow.bias = -0.00018;
scene.add(ray, new THREE.HemisphereLight(0xf4faff, 0xc6d4e2, 1.86));
