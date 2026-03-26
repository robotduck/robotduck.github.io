import { createStarField, disposeGroup } from "../utils/sceneHelpers.js";

export function createBlackHoleAccretion({ THREE, scene, camera }) {
  const root = new THREE.Group();
  scene.add(root);
  scene.background = new THREE.Color("#040109");
  camera.position.set(0, 1.5, 8.5);

  const ambient = new THREE.AmbientLight("#8ba2ff", 0.25);
  const key = new THREE.PointLight("#ffd19b", 8, 30, 2);
  key.position.set(0, 0, 0);
  const fill = new THREE.PointLight("#52a8ff", 5, 40, 2);
  fill.position.set(-6, 3, 4);
  root.add(ambient, key, fill);

  const starField = createStarField(THREE, 2200, 55);
  root.add(starField);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 64, 64),
    new THREE.MeshBasicMaterial({ color: "#050505" })
  );
  root.add(core);

  const ringMaterials = [
    new THREE.MeshBasicMaterial({
      color: "#ff7c47",
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    }),
    new THREE.MeshBasicMaterial({
      color: "#ffc14d",
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    }),
    new THREE.MeshBasicMaterial({
      color: "#6ec8ff",
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  ];

  const rings = ringMaterials.map((material, index) => {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(2.5 + index * 0.42, 0.3 - index * 0.04, 32, 220),
      material
    );
    mesh.rotation.x = Math.PI / 2 + 0.24 - index * 0.06;
    root.add(mesh);
    return mesh;
  });

  const dustCount = 2600;
  const dustGeometry = new THREE.BufferGeometry();
  const positions = new Float32Array(dustCount * 3);
  const colors = new Float32Array(dustCount * 3);
  const colorInner = new THREE.Color("#ffd38b");
  const colorOuter = new THREE.Color("#4db4ff");

  for (let i = 0; i < dustCount; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 2.1 + Math.random() * 2.8;
    const height = (Math.random() - 0.5) * 0.45;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = height;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    const color = colorInner.clone().lerp(colorOuter, Math.random() * 0.7);
    colors.set([color.r, color.g, color.b], i * 3);
  }

  dustGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  dustGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  root.add(dust);

  const flare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      color: "#ffb366",
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  flare.scale.set(7.5, 7.5, 1);
  root.add(flare);

  return {
    update({ elapsed, pointer }) {
      starField.rotation.y = elapsed * 0.018;
      flare.material.opacity = 0.24 + Math.sin(elapsed * 2.2) * 0.08;
      rings.forEach((ring, index) => {
        ring.rotation.z = elapsed * (0.18 + index * 0.08) * (index % 2 === 0 ? 1 : -1);
        ring.position.y = Math.sin(elapsed * 0.9 + index) * 0.05;
      });

      const position = dust.geometry.attributes.position;
      for (let i = 0; i < dustCount; i += 1) {
        const x = position.getX(i);
        const z = position.getZ(i);
        const angle = Math.atan2(z, x) + 0.004 + (i % 7) * 0.0001;
        const radius = Math.sqrt(x * x + z * z);
        position.setX(i, Math.cos(angle) * radius);
        position.setZ(i, Math.sin(angle) * radius);
      }
      position.needsUpdate = true;

      root.rotation.y = pointer.x * 0.16;
      root.rotation.x = pointer.y * 0.08;
    },
    dispose() {
      disposeGroup(root);
    }
  };
}
