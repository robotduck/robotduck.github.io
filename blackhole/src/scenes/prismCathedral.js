import { createSpectrumColors, disposeGroup } from "../utils/sceneHelpers.js";

export function createPrismCathedral({ THREE, scene, camera }) {
  const root = new THREE.Group();
  scene.add(root);
  scene.background = new THREE.Color("#05020b");
  camera.position.set(0, 2.4, 13);

  const ambient = new THREE.AmbientLight("#f8e4ff", 0.28);
  const topLight = new THREE.DirectionalLight("#fff7eb", 1.3);
  topLight.position.set(0, 6, 2);
  const sideLight = new THREE.PointLight("#66cfff", 8, 40, 2);
  sideLight.position.set(-5, 1, 4);
  root.add(ambient, topLight, sideLight);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(10, 100),
    new THREE.MeshStandardMaterial({
      color: "#120d19",
      roughness: 0.8,
      metalness: 0.05
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.3;
  root.add(floor);

  const colors = createSpectrumColors(THREE);
  const prismGroup = new THREE.Group();
  root.add(prismGroup);

  for (let i = 0; i < 5; i += 1) {
    const prism = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85 + i * 0.12, 0.85 + i * 0.12, 3.2 + i * 0.35, 3),
      new THREE.MeshPhysicalMaterial({
        color: "#eef8ff",
        transmission: 1,
        transparent: true,
        opacity: 0.22,
        roughness: 0.02,
        thickness: 1.6,
        ior: 1.48
      })
    );
    prism.rotation.z = Math.PI / 2;
    prism.position.set((i - 2) * 1.4, -0.3 + Math.sin(i) * 0.18, -1.4 + i * 0.45);
    prism.rotation.y = Math.PI / 2 + i * 0.18;
    prismGroup.add(prism);
  }

  const shafts = colors.map((color, index) => {
    const geometry = new THREE.PlaneGeometry(10.5, 0.45 + index * 0.08);
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const shaft = new THREE.Mesh(geometry, material);
    shaft.position.set(1.5 + index * 0.45, -0.2 + index * 0.22, -0.8 + index * 0.12);
    shaft.rotation.z = THREE.MathUtils.degToRad(12 + index * 4);
    shaft.rotation.y = -0.25;
    root.add(shaft);
    return shaft;
  });

  const glassWalls = [-1, 1].map((side) => {
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 8.5),
      new THREE.MeshPhysicalMaterial({
        color: side === -1 ? "#8de7ff" : "#ffa5d5",
        transparent: true,
        opacity: 0.14,
        transmission: 0.88,
        roughness: 0.04,
        side: THREE.DoubleSide
      })
    );
    wall.position.set(side * 4.8, 1.2, -1.6);
    wall.rotation.y = side * -0.18;
    root.add(wall);
    return wall;
  });

  const dustGeometry = new THREE.BufferGeometry();
  const dustCount = 2200;
  const positions = new Float32Array(dustCount * 3);
  const particleColors = new Float32Array(dustCount * 3);

  for (let i = 0; i < dustCount; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = Math.random() * 8 - 2.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    const color = colors[i % colors.length].clone().lerp(new THREE.Color("#ffffff"), 0.6);
    particleColors.set([color.r, color.g, color.b], i * 3);
  }

  dustGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  dustGeometry.setAttribute("color", new THREE.BufferAttribute(particleColors, 3));

  const dust = new THREE.Points(
    dustGeometry,
    new THREE.PointsMaterial({
      size: 0.06,
      transparent: true,
      opacity: 0.85,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  root.add(dust);

  return {
    update({ elapsed, pointer }) {
      prismGroup.rotation.y = elapsed * 0.12;
      prismGroup.rotation.x = Math.sin(elapsed * 0.4) * 0.04;
      shafts.forEach((shaft, index) => {
        shaft.material.opacity = 0.08 + Math.sin(elapsed * 1.4 + index) * 0.03;
        shaft.position.y = -0.2 + index * 0.22 + Math.sin(elapsed * 0.6 + index) * 0.1;
      });
      glassWalls.forEach((wall, index) => {
        wall.position.y = 1.2 + Math.sin(elapsed * 0.5 + index) * 0.12;
      });
      dust.rotation.y = elapsed * 0.02;
      root.rotation.y = pointer.x * 0.08;
      root.rotation.x = pointer.y * 0.05;
    },
    dispose() {
      disposeGroup(root);
    }
  };
}
