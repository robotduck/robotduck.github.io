import { createSpectrumColors, disposeGroup, makeBeamMaterial } from "../utils/sceneHelpers.js";

export function createPrismStudio({ THREE, scene, camera }) {
  const root = new THREE.Group();
  scene.add(root);
  scene.background = new THREE.Color("#09050c");
  camera.position.set(0, 2, 10.5);

  const ambient = new THREE.AmbientLight("#f4e7ff", 0.35);
  const key = new THREE.SpotLight("#ffffff", 40, 40, Math.PI / 7, 0.6, 2);
  key.position.set(-6, 7, 4);
  const fill = new THREE.PointLight("#58c8ff", 6, 30, 2);
  fill.position.set(4, 2, 6);
  root.add(ambient, key, fill);

  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 5.2, 0.5, 64),
    new THREE.MeshStandardMaterial({
      color: "#10121e",
      metalness: 0.9,
      roughness: 0.24
    })
  );
  platform.position.y = -2.2;
  root.add(platform);

  const prism = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 3.8, 3),
    new THREE.MeshPhysicalMaterial({
      color: "#f4fbff",
      transmission: 1,
      transparent: true,
      opacity: 0.55,
      roughness: 0.03,
      metalness: 0,
      thickness: 2.1,
      ior: 1.52
    })
  );
  prism.rotation.z = Math.PI / 2;
  prism.rotation.y = Math.PI / 2;
  prism.position.y = -0.2;
  root.add(prism);

  const inlet = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.18, 0.42),
    new THREE.MeshBasicMaterial({
      color: "#fff2db",
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  inlet.position.set(-4.2, -0.15, 0);
  root.add(inlet);

  const colors = createSpectrumColors(THREE);
  const spectrum = colors.map((color, index) => {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.14, 0.24),
      makeBeamMaterial(THREE, color, 0.5)
    );
    beam.position.set(3.4, -0.65 + index * 0.2, 0);
    beam.rotation.z = THREE.MathUtils.degToRad(10 + index * 2.8);
    root.add(beam);
    return beam;
  });

  const reflectivePanels = [-1, 1].map((side) => {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 4.5),
      new THREE.MeshStandardMaterial({
        color: "#161627",
        metalness: 0.95,
        roughness: 0.18,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide
      })
    );
    panel.position.set(side * 3.7, 0.3, -2.4);
    panel.rotation.y = side * -0.45;
    root.add(panel);
    return panel;
  });

  const haze = [];
  colors.forEach((color, index) => {
    const hazeOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.45 + index * 0.05, 20, 20),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.07,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    hazeOrb.position.set(2 + index * 0.7, -0.4 + index * 0.2, -0.2 + index * 0.08);
    root.add(hazeOrb);
    haze.push(hazeOrb);
  });

  return {
    update({ elapsed, pointer }) {
      prism.rotation.x = Math.sin(elapsed * 0.6) * 0.04;
      platform.rotation.y = elapsed * 0.08;
      inlet.material.opacity = 0.52 + Math.sin(elapsed * 2.1) * 0.06;
      spectrum.forEach((beam, index) => {
        beam.material.opacity = 0.38 + Math.sin(elapsed * 1.8 + index * 0.6) * 0.1;
      });
      reflectivePanels.forEach((panel, index) => {
        panel.rotation.z = Math.sin(elapsed * 0.45 + index) * 0.04;
      });
      haze.forEach((orb, index) => {
        orb.scale.setScalar(1 + Math.sin(elapsed * 1.1 + index) * 0.2);
      });
      root.rotation.y = pointer.x * 0.12;
      root.rotation.x = pointer.y * 0.07;
    },
    dispose() {
      disposeGroup(root);
    }
  };
}
