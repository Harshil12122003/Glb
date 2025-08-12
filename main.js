import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EXRLoader } from 'https://unpkg.com/three@0.160.0/examples/jsm/loaders/EXRLoader.js';
import { MeshoptDecoder } from 'https://unpkg.com/three@0.155.0/examples/jsm/libs/meshopt_decoder.module.js';

import { setupExpressionAnimation } from './setupExpressionAnimation.js';
import { blinkEyesEvery2Sec } from './updateBlinking.js';
import { updateLipSync } from './updateLipSync.js';

// 1) Fetch cache (for identical URLs)
THREE.Cache.enabled = true;

// === Renderer ===
const renderer = new THREE.WebGLRenderer({ alpha: true });
renderer.setClearColor(0x000000, 0);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// === Scene & Camera ===
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 1000);
camera.position.set(0, 1.7, 1.5);
camera.lookAt(0, 1.7, 1.5);

// === Controls ===
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableZoom = false;
controls.enableRotate = false;
controls.enablePan = false;
controls.target.set(1, 1, 1);
controls.update();

// === Lights ===
////change the function------------------------------------------------------------------------------------------
const frontbottom = new THREE.PointLight(0xffffff, 5); frontbottom.position.set(0, 3, 5); scene.add(frontbottom);
const left_top    = new THREE.PointLight(0x8181f7, 20); left_top.position.set(-5, 3, 3); scene.add(left_top);
const right_top   = new THREE.PointLight(0xfc1c1c, 5); right_top.position.set(5, 3, 3); scene.add(right_top);
const right_back  = new THREE.PointLight(0xedb9b9, 20); right_back.position.set(5, 3, -3); scene.add(right_back);
const left_back   = new THREE.PointLight(0xededed, 50); left_back.position.set(-5, 3, -3); scene.add(left_back);
const top_centre  = new THREE.PointLight(0xededed, 40); top_centre.position.set(0, 6, 3); scene.add(top_centre);
///-------------------------------------------------------------------------------------------------------------

// === Clip Plane ===
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);

// === Audio/LipSync ===
let audio = null;
let mouthCues = [];

// 2) Scene cache (our own)
const modelCache = new Map();   // mode -> THREE.Object3D
let activeMode = null;
let currentModel = null;


// Shared loader
const loader = new GLTFLoader().setPath('/assets/');
loader.setMeshoptDecoder(MeshoptDecoder);

// File per mode
function fileForMode(mode) {
  if (mode === 'elder')  return 'Elder_mode_comp.glb';
  if (mode === 'friend') return 'Friend_mode_comp.glb';
  if (mode === 'love')   return 'Love_mode_comp.glb';
  return 'Love_mode_comp.glb';
}

// One-time prep for a model
function prepareModelForScene(obj) {
  obj.position.set(0, 0.15, -0.2);

  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.material) {
        child.material.clippingPlanes = [clipPlane];
        child.material.clipShadows = true;
      }
    }
  });

  setupExpressionAnimation(obj);
  blinkEyesEvery2Sec(obj);

  obj.traverse((child) => {
    if (child.isMesh && child.morphTargetDictionary) {
      // console.log('↪ morph targets:', child.name, child.morphTargetDictionary);
    }
  });
}

function hideAllModels() {
  for (const obj of modelCache.values()) obj.visible = false;
  currentModel = null;
}

function showModel(mode, obj) {
  hideAllModels();
  obj.visible = true;
  currentModel = obj;
  activeMode = mode;
  const progress = document.getElementById('progress-container');
  if (progress) progress.style.display = 'none';
  adjustCameraAndModel();
}

// === Mode loader with cache ===
function loadGLBForMode(newMode) {
  if (!newMode) newMode = 'love';
  console.log(`loadGLBForMode(${newMode})`);

  if (newMode === 'info') {
    hideAllModels();
    console.log('ℹ️ info mode: no GLB (hidden)');
    return;
  }

  if (modelCache.has(newMode)) {
    // console.log('⚡ using cached model for', newMode);
    showModel(newMode, modelCache.get(newMode));
    return;
  }

  const modelFile = fileForMode(newMode);
  console.log('⏬ first-time load:', modelFile);

  loader.load(
    modelFile,
    (gltf) => {
      const obj = gltf.scene;
      obj.visible = false;
      prepareModelForScene(obj);
      scene.add(obj);
      modelCache.set(newMode, obj);
      console.log('✅ loaded & cached:', newMode);
      showModel(newMode, obj);
    },
    (xhr) => {
      const pct = xhr.total ? (xhr.loaded / xhr.total * 100).toFixed(1) : '...';
      console.log(`⏳ Loading (${newMode}): ${pct}%`);
    },
    (err) => console.error(`❌ GLTF Load Error (${newMode}):`, err)
  );
}

// === Responsive ===
function adjustCameraAndModel() {
  const aspect = window.innerWidth / window.innerHeight;

  if (currentModel) {
    const baseScale = aspect < 0.7 ? 0.8 : 1.0;
    currentModel.scale.set(baseScale * 1.5, baseScale * 1.2, baseScale * 1.5);
  }

  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);

  controls.target.set(0, 1.7, 0);
  controls.update();
}

// === Audio & Mouth Cues ===
function loadAudioAndCues() {
  const audioUrl = window.NEW_AUDIO_URL;
  const jsonUrl  = window.NEW_JSON_URL;

  console.log('♫ audio:', audioUrl);
  console.log('📄 cues :', jsonUrl);

  if (audio) {
    audio.pause();
    audio.currentTime = 0;
    audio = null;
  }

  audio = new Audio(audioUrl);

  fetch(jsonUrl)
    .then(res => res.json())
    .then(data => {
      mouthCues = data.mouthCues || [];
      return audio.play();
    })
    .then(() => console.log('🎧 playing'))
    .catch(err => console.error(err));
}

// === Loop ===
function animate() {
  requestAnimationFrame(animate);
  const currentTimeMs = audio ? audio.currentTime * 1000 : 0;
  if (currentModel) updateLipSync(currentModel, mouthCues, currentTimeMs);
  controls.update();
  renderer.render(scene, camera);
}
animate();

// === Expose to Flutter ===
window.loadGLBForMode = loadGLBForMode;
window.startLipSync = function () {
  console.log('▶ startLipSync()');
  loadAudioAndCues();
};
window.setModelVisible = function (visible) {
  if (currentModel) {
    currentModel.visible = visible;
    console.log('👁️ visible:', visible);
  } else {
    console.log('⚠️ no active model yet');
  }
};

// Optional: background preloading for instant first switch
window.preloadGLBForModes = function (modes = ['elder','friend','love']) {
  modes.forEach((m) => {
    if (m === 'info' || modelCache.has(m)) return;
    const f = fileForMode(m);
    loader.load(f, (gltf) => {
      const obj = gltf.scene;
      obj.visible = false;
      prepareModelForScene(obj);
      scene.add(obj);
      modelCache.set(m, obj);
      console.log('📦 preloaded:', m);
    });
  });
};