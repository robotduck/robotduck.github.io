import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createBlackHoleLensingStylized } from "./scenes/blackHoleLensingStylized.js";
import { createBlackHoleLensingPhysical } from "./scenes/blackHoleLensingPhysical.js";
import { createBlackHoleAccretion } from "./scenes/blackHoleAccretion.js";
import { createBlackHolePortal } from "./scenes/blackHolePortal.js";
import { createPrismClassroom } from "./scenes/prismClassroom.js";
import { createPrismStudio } from "./scenes/prismStudio.js";
import { createPrismCathedral } from "./scenes/prismCathedral.js";

const sceneDefinitions = [
  {
    id: "black-hole-lensing-stylized",
    tag: "Black Hole / Stylized Lensing",
    title: "Lensing Study A",
    blurb: "A cinematic distortion study that visibly bends a seamless star-and-nebula panorama around the hole.",
    description:
      "This demonstration uses a stylized lensing curve to pull a panoramic background into arcs around the black hole. The emphasis is on a beautiful, legible result rather than the strictest physical approximation.",
    notes: [
      "Uses a custom render pass rather than moving star particles directly.",
      "Background stars, galaxies, and dust are generated into a seamless panoramic sky texture.",
      "Best fit when aesthetics and readability matter more than matching relativistic behavior exactly."
    ],
    factory: createBlackHoleLensingStylized
  },
  {
    id: "black-hole-lensing-physical",
    tag: "Black Hole / Physical Approximation",
    title: "Lensing Study B",
    blurb: "A more physically inspired deflection profile with a stronger photon-ring feel and steeper falloff near the core.",
    description:
      "This version uses a more aggressive deflection function intended to feel closer to a Schwarzschild-style lensing profile. It still runs in realtime, but behaves more like a strong-field optical distortion than a pure art treatment.",
    notes: [
      "Still an approximation, but much more grounded than the previous disc-only effect.",
      "Sampling is bent around the black-hole direction rather than re-positioning particles in 3D.",
      "Best fit for a science-oriented visual that still needs to stay interactive."
    ],
    factory: createBlackHoleLensingPhysical
  },
  {
    id: "black-hole-accretion",
    tag: "Black Hole / Cinematic",
    title: "Accretion Bloom",
    blurb: "A hotter, brighter black-hole concept with layered rings, dust, and dramatic glow.",
    description:
      "This version prioritizes spectacle. It treats the accretion disk as a luminous structure with energetic dust bands and cinematic bloom-like color contrast.",
    notes: [
      "Good candidate for hero visuals or title-sequence imagery.",
      "Combines layered torus geometry, particles, and additive blending.",
      "Could later be upgraded with post-processing for stronger glare and lens artifacts."
    ],
    factory: createBlackHoleAccretion
  },
  {
    id: "black-hole-portal",
    tag: "Black Hole / Abstract",
    title: "Portal Choir",
    blurb: "A more interpretive black-hole scene with chromatic ribbons and sculptural depth.",
    description:
      "This concept is less literal and more atmospheric, imagining the singularity as a ritual object surrounded by color-separated ribbons and slow celestial choreography.",
    notes: [
      "Useful when the goal is emotion or metaphor rather than accuracy.",
      "Uses animated tube curves and layered volumetric-feeling particles.",
      "Could fit editorial, album-art, or installation contexts."
    ],
    factory: createBlackHolePortal
  },
  {
    id: "prism-classroom",
    tag: "Prism / Educational",
    title: "Classroom Refraction",
    blurb: "A clean demonstration of white light entering a prism and separating into a visible spectrum.",
    description:
      "This scene treats the prism as a teaching object: clear geometry, readable beam paths, and a soft dark stage that makes wavelength separation easy to track.",
    notes: [
      "Strong baseline for educational diagrams and explainers.",
      "Uses transparent geometry and seven colored beam segments.",
      "Easy to pair with sliders for angle, refractive index, or wavelength emphasis."
    ],
    factory: createPrismClassroom
  },
  {
    id: "prism-studio",
    tag: "Prism / Product",
    title: "Studio Spectrum",
    blurb: "A polished, contemporary prism scene with reflective surfaces and gallery-like lighting.",
    description:
      "This version explores the same optical idea through a more design-led lens, using mirrored planes, spectral mist, and a premium studio-art direction.",
    notes: [
      "Good fit for visually rich websites or editorial storytelling.",
      "Uses an environment-inspired composition with beam trails and bloom-friendly color.",
      "Could later be paired with scroll-triggered camera transitions."
    ],
    factory: createPrismStudio
  },
  {
    id: "prism-cathedral",
    tag: "Prism / Artistic",
    title: "Cathedral of Color",
    blurb: "A stained-glass inspired light piece where the prism effect becomes architecture.",
    description:
      "This is the most poetic prism study. It imagines refracted light as a spatial installation with drifting dust, towering glass planes, and layered chromatic rays.",
    notes: [
      "Best for immersive mood and artistic interpretation.",
      "Uses repeated prisms, translucent planes, and moving volumetric-feeling shafts.",
      "Could become a rendered video piece with stronger atmosphere and camera choreography."
    ],
    factory: createPrismCathedral
  }
];

const FOCUSED_SCENE_ID = "black-hole-lensing-physical";
const FOCUS_MODE = true;

const appShell = document.querySelector(".app-shell");
const canvas = document.querySelector("#stage");
const nav = document.querySelector("#scene-nav");
const tagElement = document.querySelector("#scene-tag");
const titleElement = document.querySelector("#scene-title");
const descriptionElement = document.querySelector("#scene-description");
const notesElement = document.querySelector("#scene-notes");
const motionButton = document.querySelector("#toggle-motion");
const speedControl = document.querySelector("#speed-control");

if (FOCUS_MODE) {
  appShell.classList.add("is-focused");
}

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
camera.position.set(0, 1.8, 10);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.minDistance = 3;
controls.maxDistance = 24;

const AUTO_PAN_SPEED = THREE.MathUtils.degToRad(5);
const AUTO_ZOOM_HALF_CYCLE = 10;
const USER_IDLE_RESUME_MS = 5000;

let activeScene = null;
let activeDefinition = null;
let motionEnabled = true;
let speedMultiplier = 1;
const clock = new THREE.Clock();
const pointer = new THREE.Vector2();
const autoSpherical = new THREE.Spherical();
const autoOffset = new THREE.Vector3();
let cameraMode = "auto";
let lastInteractionAt = performance.now();
let autoAzimuth = 0;
let autoPolar = Math.PI / 2;
let autoZoomTime = 0;

function syncAutoCameraFromCurrent() {
  autoOffset.copy(camera.position).sub(controls.target);
  autoSpherical.setFromVector3(autoOffset);
  autoAzimuth = autoSpherical.theta;
  autoPolar = autoSpherical.phi;

  const minDistance = controls.minDistance;
  const maxDistance = controls.maxDistance;
  const midpoint = (minDistance + maxDistance) * 0.5;
  const amplitude = (maxDistance - minDistance) * 0.5;
  const normalized = amplitude > 0 ? THREE.MathUtils.clamp((autoSpherical.radius - midpoint) / amplitude, -1, 1) : 0;
  autoZoomTime = Math.asin(normalized) * (AUTO_ZOOM_HALF_CYCLE / Math.PI);
}

function setCameraMode(nextMode) {
  cameraMode = nextMode;
  if (nextMode === "auto") {
    syncAutoCameraFromCurrent();
  } else {
    lastInteractionAt = performance.now();
  }
}

function registerUserInteraction(event) {
  if (cameraMode !== "user") {
    setCameraMode("user");
  }
  lastInteractionAt = performance.now();
}

function setSize() {
  const viewer = canvas.parentElement;
  const width = viewer.clientWidth;
  const height = viewer.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  activeScene?.resize?.({ width, height, camera, renderer });
}

function clearScene() {
  if (!activeScene) {
    return;
  }

  activeScene.dispose?.();

  while (scene.children.length > 0) {
    scene.remove(scene.children[0]);
  }
}

function updateCopy(definition) {
  tagElement.textContent = definition.tag;
  titleElement.textContent = definition.title;
  descriptionElement.textContent = definition.description;
  notesElement.innerHTML = "";
  definition.notes.forEach((note) => {
    const item = document.createElement("li");
    item.textContent = note;
    notesElement.appendChild(item);
  });
}

function updateNav() {
  [...nav.querySelectorAll(".scene-button")].forEach((button) => {
    button.classList.toggle("is-active", button.dataset.sceneId === activeDefinition.id);
  });
}

function loadScene(id) {
  const definition = sceneDefinitions.find((item) => item.id === id) ?? sceneDefinitions[0];
  clearScene();
  activeDefinition = definition;
  activeScene = definition.factory({ THREE, scene, camera, renderer });
  updateCopy(definition);
  updateNav();
  setCameraMode("auto");
  setSize();
}

function populateNav() {
  sceneDefinitions.forEach((definition) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "scene-button";
    button.dataset.sceneId = definition.id;
    button.innerHTML = `
      <small>${definition.tag}</small>
      <strong>${definition.title}</strong>
      <span>${definition.blurb}</span>
    `;
    button.addEventListener("click", () => loadScene(definition.id));
    nav.appendChild(button);
  });
}

window.addEventListener("resize", setSize);

canvas.addEventListener("pointermove", (event) => {
  const bounds = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  if (cameraMode === "user" && event.buttons !== 0) {
    lastInteractionAt = performance.now();
  }
});

canvas.addEventListener("pointerdown", registerUserInteraction);
canvas.addEventListener("wheel", registerUserInteraction, { passive: true });

controls.addEventListener("change", () => {
  if (cameraMode === "user") {
    lastInteractionAt = performance.now();
  }
});

motionButton.addEventListener("click", () => {
  motionEnabled = !motionEnabled;
  motionButton.textContent = motionEnabled ? "Pause" : "Play";
});

speedControl.addEventListener("input", (event) => {
  speedMultiplier = Number(event.target.value);
});

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const elapsed = clock.elapsedTime;
  const timeScale = motionEnabled ? speedMultiplier : 0;
  const now = performance.now();

  if (cameraMode === "user" && now - lastInteractionAt >= USER_IDLE_RESUME_MS) {
    setCameraMode("auto");
  }

  if (cameraMode === "auto") {
    const minDistance = controls.minDistance;
    const maxDistance = controls.maxDistance;
    const midpoint = (minDistance + maxDistance) * 0.5;
    const amplitude = (maxDistance - minDistance) * 0.5;
    autoAzimuth += AUTO_PAN_SPEED * delta * timeScale;
    autoZoomTime += delta * timeScale;
    autoSpherical.radius = midpoint + amplitude * Math.sin((autoZoomTime / AUTO_ZOOM_HALF_CYCLE) * Math.PI);
    autoSpherical.theta = autoAzimuth;
    autoSpherical.phi = autoPolar;
    autoOffset.setFromSpherical(autoSpherical);
    camera.position.copy(controls.target).add(autoOffset);
    camera.lookAt(controls.target);
  } else {
    controls.update();
  }

  activeScene?.update({
    delta: delta * timeScale,
    elapsed: elapsed * timeScale,
    pointer,
    camera
  });
  if (activeScene?.render) {
    activeScene.render({ renderer, scene, camera });
  } else {
    renderer.render(scene, camera);
  }
}

populateNav();
loadScene(FOCUS_MODE ? FOCUSED_SCENE_ID : sceneDefinitions[0].id);
animate();
