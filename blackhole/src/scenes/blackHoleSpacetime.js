import { createStarField, disposeGroup } from "../utils/sceneHelpers.js";

export function createBlackHoleSpacetime({ THREE, scene, camera }) {
  const root = new THREE.Group();
  scene.add(root);
  scene.background = new THREE.Color("#02030a");
  camera.position.set(0, 2.2, 9.6);

  const ambient = new THREE.AmbientLight("#7ea6ff", 0.35);
  const rim = new THREE.DirectionalLight("#c4e5ff", 1.8);
  rim.position.set(6, 6, 5);
  root.add(ambient, rim);

  const starField = createStarField(THREE, 2600, 60);
  root.add(starField);

  const horizon = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 64, 64),
    new THREE.MeshBasicMaterial({ color: "#020202" })
  );
  root.add(horizon);

  const diskGeometry = new THREE.RingGeometry(2.1, 4.2, 160, 1);
  const diskMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
      }

      void main() {
        vec2 centered = vUv - 0.5;
        float r = length(centered) * 2.0;
        float angle = atan(centered.y, centered.x);
        float swirl = sin(angle * 8.0 - uTime * 1.8 + r * 4.0) * 0.5 + 0.5;
        float turbulent = noise(vec2(angle * 2.8, r * 7.0 - uTime * 0.4));
        float band = smoothstep(0.95, 0.35, abs(r - 1.15));
        float alpha = band * (0.28 + swirl * 0.36 + turbulent * 0.34);
        vec3 cold = vec3(0.38, 0.62, 1.0);
        vec3 warm = vec3(1.0, 0.79, 0.46);
        vec3 color = mix(cold, warm, swirl * 0.55 + turbulent * 0.45);
        gl_FragColor = vec4(color, alpha * smoothstep(1.8, 0.4, r));
      }
    `
  });

  const disk = new THREE.Mesh(diskGeometry, diskMaterial);
  disk.rotation.x = Math.PI / 2;
  root.add(disk);

  const lensRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.12, 0.08, 16, 160),
    new THREE.MeshBasicMaterial({
      color: "#d7efff",
      transparent: true,
      opacity: 0.6
    })
  );
  lensRing.rotation.x = Math.PI / 2;
  root.add(lensRing);

  const orbits = [];
  for (let i = 0; i < 3; i += 1) {
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(3.2 + i * 0.55, 0.012, 8, 220),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color().setHSL(0.58 + i * 0.04, 0.5, 0.7),
        transparent: true,
        opacity: 0.22
      })
    );
    orbit.rotation.x = Math.PI / 2 + i * 0.05;
    root.add(orbit);
    orbits.push(orbit);
  }

  return {
    update({ elapsed, pointer }) {
      diskMaterial.uniforms.uTime.value = elapsed;
      starField.rotation.y = elapsed * 0.015;
      starField.rotation.x = 0.12 + pointer.y * 0.08;
      lensRing.material.opacity = 0.48 + Math.sin(elapsed * 1.8) * 0.08;
      orbits.forEach((orbit, index) => {
        orbit.rotation.z = elapsed * (0.06 + index * 0.03);
      });
    },
    dispose() {
      disposeGroup(root);
    }
  };
}
