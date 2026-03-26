import { createStarField, disposeGroup } from "../utils/sceneHelpers.js";

export function createBlackHolePortal({ THREE, scene, camera }) {
  const root = new THREE.Group();
  scene.add(root);
  scene.background = new THREE.Color("#03040d");
  camera.position.set(0, 1.4, 10.6);

  const ambient = new THREE.AmbientLight("#9aa7ff", 0.3);
  const side = new THREE.PointLight("#88ecff", 5, 30, 2);
  side.position.set(4, 2, 5);
  const opposite = new THREE.PointLight("#ff7dbc", 4, 28, 2);
  opposite.position.set(-4, -1, -2);
  root.add(ambient, side, opposite);

  const starField = createStarField(THREE, 1900, 48);
  root.add(starField);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 64, 64),
    new THREE.MeshBasicMaterial({ color: "#040404" })
  );
  root.add(core);

  const curveColors = ["#6ef3ff", "#ff75b5", "#ffd86f"];
  const ribbons = curveColors.map((hex, index) => {
    const points = [];
    for (let i = 0; i <= 120; i += 1) {
      const t = (i / 120) * Math.PI * 2;
      const radius = 2.5 + Math.sin(t * 3 + index) * 0.5;
      points.push(
        new THREE.Vector3(
          Math.cos(t + index) * radius,
          Math.sin(t * 2 + index) * 1.2,
          Math.sin(t + index) * radius
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(points, true);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 220, 0.06 + index * 0.02, 12, true),
      new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.58 - index * 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    root.add(tube);
    return tube;
  });

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(2.35, 0.14, 20, 180),
    new THREE.MeshBasicMaterial({
      color: "#c2ecff",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending
    })
  );
  halo.rotation.x = Math.PI / 2;
  root.add(halo);

  const fogParticles = [];
  for (let i = 0; i < 18; i += 1) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.5 + Math.random() * 0.5, 24, 24),
      new THREE.MeshBasicMaterial({
        color: "#7ec7ff",
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    mesh.position.set(
      (Math.random() - 0.5) * 9,
      (Math.random() - 0.5) * 6,
      (Math.random() - 0.5) * 9
    );
    root.add(mesh);
    fogParticles.push(mesh);
  }

  return {
    update({ elapsed, pointer }) {
      starField.rotation.y = elapsed * 0.014;
      halo.rotation.z = elapsed * 0.35;
      halo.material.opacity = 0.4 + Math.sin(elapsed * 2.4) * 0.1;
      ribbons.forEach((ribbon, index) => {
        ribbon.rotation.y = elapsed * (0.12 + index * 0.04);
        ribbon.rotation.x = elapsed * 0.08 * (index % 2 === 0 ? 1 : -1);
      });
      fogParticles.forEach((particle, index) => {
        particle.position.y += Math.sin(elapsed * 0.4 + index) * 0.002;
        particle.scale.setScalar(1 + Math.sin(elapsed + index * 0.7) * 0.18);
      });
      root.rotation.y = pointer.x * 0.2;
      root.rotation.z = pointer.y * 0.08;
    },
    dispose() {
      disposeGroup(root);
    }
  };
}
