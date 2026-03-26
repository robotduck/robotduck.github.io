export function disposeGroup(root) {
  root.traverse((object) => {
    if (object.geometry) {
      object.geometry.dispose();
    }

    if (Array.isArray(object.material)) {
      object.material.forEach((material) => material.dispose());
    } else if (object.material) {
      object.material.dispose();
    }
  });
}

export function createSpectrumColors(THREE) {
  return [
    new THREE.Color("#ff355d"),
    new THREE.Color("#ff7b39"),
    new THREE.Color("#ffcc33"),
    new THREE.Color("#8cff54"),
    new THREE.Color("#2de2e6"),
    new THREE.Color("#4688ff"),
    new THREE.Color("#b36bff")
  ];
}

export function createStarField(THREE, count = 1800, radius = 45) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const colorA = new THREE.Color("#f5f7ff");
  const colorB = new THREE.Color("#8bc5ff");

  for (let i = 0; i < count; i += 1) {
    const r = radius * (0.35 + Math.random() * 0.65);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const x = r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.cos(phi);
    const z = r * Math.sin(phi) * Math.sin(theta);
    const mixed = colorA.clone().lerp(colorB, Math.random());

    positions.set([x, y, z], i * 3);
    colors.set([mixed.r, mixed.g, mixed.b], i * 3);
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 0.22,
    transparent: true,
    opacity: 0.95,
    vertexColors: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  return new THREE.Points(geometry, material);
}

export function makeBeamMaterial(THREE, color, opacity = 0.8) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

function drawWrappedGlow(context, width, x, y, radius, color, alpha) {
  [-width, 0, width].forEach((offset) => {
    const gradient = context.createRadialGradient(x + offset, y, 0, x + offset, y, radius);
    gradient.addColorStop(0, `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`);
    gradient.addColorStop(0.45, `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha * 0.28})`);
    gradient.addColorStop(1, `rgba(${color[0]}, ${color[1]}, ${color[2]}, 0)`);
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(x + offset, y, radius, 0, Math.PI * 2);
    context.fill();
  });
}

function drawWrappedStroke(context, width, x1, y1, x2, y2, strokeStyle, lineWidth, alpha = 1) {
  [-width, 0, width].forEach((offset) => {
    context.save();
    context.globalAlpha = alpha;
    context.strokeStyle = strokeStyle;
    context.lineWidth = lineWidth;
    context.beginPath();
    context.moveTo(x1 + offset, y1);
    context.lineTo(x2 + offset, y2);
    context.stroke();
    context.restore();
  });
}

export function createProceduralSkyTexture(THREE) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const context = canvas.getContext("2d");
  const { width, height } = canvas;

  const background = context.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, "#040611");
  background.addColorStop(0.45, "#07111f");
  background.addColorStop(1, "#03050c");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  const bandCenter = height * 0.52;
  const bandAmplitude = height * 0.13;
  const bandThickness = height * 0.19;

  for (let x = 0; x < width; x += 14) {
    const t = x / width;
    const y =
      bandCenter +
      Math.sin(t * Math.PI * 2 * 1.1 - 0.5) * bandAmplitude +
      Math.sin(t * Math.PI * 2 * 2.7 + 1.4) * bandAmplitude * 0.22;
    const gradient = context.createRadialGradient(x, y, 0, x, y, bandThickness);
    gradient.addColorStop(0, "rgba(255, 220, 170, 0.10)");
    gradient.addColorStop(0.28, "rgba(255, 186, 116, 0.08)");
    gradient.addColorStop(0.54, "rgba(120, 164, 255, 0.07)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = gradient;
    context.fillRect(x - bandThickness, y - bandThickness, bandThickness * 2, bandThickness * 2);
  }

  context.save();
  context.globalCompositeOperation = "multiply";
  for (let i = 0; i < 48; i += 1) {
    const x = Math.random() * width;
    const y =
      bandCenter +
      Math.sin((x / width) * Math.PI * 2 * 1.1 - 0.5) * bandAmplitude +
      (Math.random() - 0.5) * bandThickness * 0.95;
    drawWrappedGlow(
      context,
      width,
      x,
      y,
      110 + Math.random() * 220,
      [18, 14, 20],
      0.24 + Math.random() * 0.12
    );
  }
  context.restore();

  for (let i = 0; i < 26; i += 1) {
    drawWrappedGlow(
      context,
      width,
      Math.random() * width,
      height * (0.18 + Math.random() * 0.64),
      180 + Math.random() * 360,
      i % 3 === 0 ? [84, 126, 255] : i % 3 === 1 ? [255, 90, 116] : [255, 166, 110],
      0.08 + Math.random() * 0.06
    );
  }

  for (let i = 0; i < 12; i += 1) {
    const cx = Math.random() * width;
    const cy = height * (0.2 + Math.random() * 0.6);
    for (let arm = 0; arm < 2; arm += 1) {
      for (let s = 0; s < 420; s += 1) {
        const t = (s / 420) * Math.PI * 4.6;
        const radius = 6 + s * 0.76;
        const angle = t + arm * Math.PI + i * 0.7;
        const x = cx + Math.cos(angle) * radius * 0.9;
        const y = cy + Math.sin(angle) * radius * 0.32;
        drawWrappedGlow(
          context,
          width,
          x,
          y,
          6 + Math.random() * 18,
          arm === 0 ? [255, 226, 170] : [130, 210, 255],
          0.045
        );
      }
    }
  }

  context.save();
  context.globalCompositeOperation = "screen";
  for (let i = 0; i < 7200; i += 1) {
    const x = Math.random() * width;
    const t = x / width;
    const bandY =
      bandCenter +
      Math.sin(t * Math.PI * 2 * 1.1 - 0.5) * bandAmplitude +
      Math.sin(t * Math.PI * 2 * 2.7 + 1.4) * bandAmplitude * 0.22;
    const y = bandY + (Math.random() - 0.5) * bandThickness * 1.6;
    const radius = 2 + Math.random() * 8;
    drawWrappedGlow(
      context,
      width,
      x,
      y,
      radius,
      [255, 230, 184],
      0.028 + Math.random() * 0.032
    );
  }
  context.restore();

  for (let i = 0; i < 340; i += 1) {
    const x1 = Math.random() * width;
    const y1 = Math.random() * height;
    const length = 20 + Math.random() * 70;
    const angle = (Math.random() - 0.5) * 0.9;
    const x2 = x1 + Math.cos(angle) * length;
    const y2 = y1 + Math.sin(angle) * length;
    drawWrappedStroke(context, width, x1, y1, x2, y2, "rgba(180, 210, 255, 0.22)", 1 + Math.random() * 1.2, 0.28);
  }

  for (let i = 0; i < 28000; i += 1) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const brightness = Math.random();
    const radius = brightness > 0.996 ? 2.8 : brightness > 0.98 ? 1.6 : 0.55;
    const t = x / width;
    const bandY =
      bandCenter +
      Math.sin(t * Math.PI * 2 * 1.1 - 0.5) * bandAmplitude +
      Math.sin(t * Math.PI * 2 * 2.7 + 1.4) * bandAmplitude * 0.22;
    const distanceToBand = Math.abs(y - bandY) / bandThickness;
    const inBandBoost = Math.max(0, 1 - distanceToBand);
    const hue = 0.52 + (Math.random() - 0.5) * 0.2;
    const saturation = 0.22 + Math.random() * 0.56;
    const lightness = 0.68 + Math.random() * 0.28 + inBandBoost * 0.06;
    const color = new THREE.Color().setHSL(hue, saturation, lightness);
    drawWrappedGlow(
      context,
      width,
      x,
      y,
      radius * (brightness > 0.97 ? 3.6 : 2.2),
      [Math.round(color.r * 255), Math.round(color.g * 255), Math.round(color.b * 255)],
      brightness > 0.97 ? 0.92 : 0.56 + inBandBoost * 0.16
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}
