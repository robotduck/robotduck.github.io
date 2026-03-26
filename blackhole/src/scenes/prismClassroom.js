import { createSpectrumColors, disposeGroup, makeBeamMaterial } from "../utils/sceneHelpers.js";

export function createPrismClassroom({ THREE, scene, camera }) {
  const root = new THREE.Group();
  scene.add(root);
  scene.background = new THREE.Color("#050812");
  camera.position.set(0, 1.8, 11);

  const ambient = new THREE.AmbientLight("#ffffff", 0.45);
  const key = new THREE.DirectionalLight("#d8ecff", 1.4);
  key.position.set(4, 6, 5);
  root.add(ambient, key);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(8, 80),
    new THREE.MeshPhongMaterial({
      color: "#0a1222",
      shininess: 20,
      transparent: true,
      opacity: 0.95
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.8;
  root.add(floor);

  const prism = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.25, 3.6, 3, 1, false),
    new THREE.MeshPhysicalMaterial({
      color: "#d9f1ff",
      transmission: 0.96,
      transparent: true,
      opacity: 0.45,
      roughness: 0.05,
      metalness: 0,
      thickness: 1.2,
      ior: 1.5
    })
  );
  prism.rotation.z = Math.PI / 2;
  prism.rotation.y = Math.PI / 2;
  root.add(prism);

  const whiteBeam = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.24, 0.7),
    new THREE.MeshBasicMaterial({
      color: "#f6fbff",
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  whiteBeam.position.set(-3.5, 0, 0);
  root.add(whiteBeam);

  const colors = createSpectrumColors(THREE);
  const spectrumBeams = colors.map((color, index) => {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.12, 0.32),
      makeBeamMaterial(THREE, color, 0.72)
    );
    beam.position.set(3.25, -0.36 + index * 0.13, 0);
    beam.rotation.z = THREE.MathUtils.degToRad(8 + index * 3.3);
    root.add(beam);
    return beam;
  });

  colors.forEach((color, index) => {
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 16),
      new THREE.MeshBasicMaterial({ color })
    );
    marker.position.copy(spectrumBeams[index].position);
    marker.position.x += 2.45;
    marker.position.y += (index - 3) * 0.22;
    root.add(marker);
  });

  return {
    update({ elapsed, pointer }) {
      prism.rotation.x = Math.sin(elapsed * 0.4) * 0.03;
      whiteBeam.material.opacity = 0.55 + Math.sin(elapsed * 2.4) * 0.08;
      spectrumBeams.forEach((beam, index) => {
        beam.material.opacity = 0.55 + Math.sin(elapsed * 2.1 + index * 0.5) * 0.08;
      });
      root.rotation.y = pointer.x * 0.1;
      root.rotation.x = pointer.y * 0.05;
    },
    dispose() {
      disposeGroup(root);
    }
  };
}
