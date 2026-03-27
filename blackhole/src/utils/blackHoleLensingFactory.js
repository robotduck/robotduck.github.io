import { createProceduralSkyTexture, disposeGroup } from "./sceneHelpers.js";

export function createBlackHoleLensingFactory({ THREE, scene, camera, renderer, variant }) {
  scene.background = new THREE.Color("#020309");
  camera.position.set(0, 0.35, 7);
  camera.lookAt(0, 0, 0);

  const skyTexture = createProceduralSkyTexture(THREE);

  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const uniforms = {
        uSkyTexture: { value: skyTexture },
        uTime: { value: 0 },
        uBlackHoleDir: { value: new THREE.Vector3(0, 0, -1) },
        uBlackHoleAngularRadius: { value: 0.15 },
        uInvProjection: { value: camera.projectionMatrixInverse.clone() },
        uCameraWorld: { value: camera.matrixWorld.clone() },
        uSkyRotation: { value: 0 },
    uAccretionColorA: {
      value: new THREE.Color(variant === "physical" ? "#ffb159" : "#7dd9ff")
    },
    uAccretionColorB: {
      value: new THREE.Color(variant === "physical" ? "#5ac8ff" : "#ff7bc2")
    },
    uMode: { value: variant === "physical" ? 1 : 0 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D uSkyTexture;
      uniform float uTime;
      uniform vec3 uBlackHoleDir;
      uniform float uBlackHoleAngularRadius;
      uniform mat4 uInvProjection;
      uniform mat4 uCameraWorld;
      uniform float uSkyRotation;
      uniform vec3 uAccretionColorA;
      uniform vec3 uAccretionColorB;
      uniform int uMode;

      const float PI = 3.141592653589793;

      vec3 worldRayFromUv(vec2 uv) {
        vec2 ndc = uv * 2.0 - 1.0;
        vec4 clip = vec4(ndc, 1.0, 1.0);
        vec4 view = uInvProjection * clip;
        vec3 viewDir = normalize(view.xyz / view.w);
        return normalize((uCameraWorld * vec4(viewDir, 0.0)).xyz);
      }

      vec2 dirToEquirect(vec3 dir) {
        float u = atan(dir.z, dir.x) / (2.0 * PI) + 0.5;
        float v = asin(clamp(dir.y, -1.0, 1.0)) / PI + 0.5;
        return vec2(u, v);
      }

      vec3 rotateY(vec3 dir, float angle) {
        float c = cos(angle);
        float s = sin(angle);
        return vec3(
          c * dir.x + s * dir.z,
          dir.y,
          -s * dir.x + c * dir.z
        );
      }

      float noise(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float fbm(vec2 p) {
        float value = 0.0;
        float amplitude = 0.5;
        for (int i = 0; i < 4; i++) {
          value += noise(p) * amplitude;
          p = p * 2.03 + vec2(17.1, 9.2);
          amplitude *= 0.5;
        }
        return value;
      }

      bool intersectSphere(vec3 rayOrigin, vec3 rayDir, float radius, out float tHit) {
        float b = dot(rayOrigin, rayDir);
        float c = dot(rayOrigin, rayOrigin) - radius * radius;
        float h = b * b - c;
        if (h < 0.0) {
          tHit = -1.0;
          return false;
        }
        h = sqrt(h);
        float nearHit = -b - h;
        float farHit = -b + h;
        tHit = nearHit > 0.0 ? nearHit : farHit;
        return tHit > 0.0;
      }

      bool intersectDisk(
        vec3 rayOrigin,
        vec3 rayDir,
        vec3 diskNormal,
        vec3 diskX,
        vec3 diskY,
        out float tDisk,
        out vec2 plane,
        out float facing
      ) {
        float denom = dot(rayDir, diskNormal);
        facing = abs(denom);
        if (facing < 0.003) {
          tDisk = -1.0;
          plane = vec2(0.0);
          return false;
        }

        tDisk = -dot(rayOrigin, diskNormal) / denom;
        if (tDisk <= 0.0) {
          plane = vec2(0.0);
          return false;
        }

        vec3 hit = rayOrigin + rayDir * tDisk;
        plane = vec2(dot(hit, diskX), dot(hit, diskY));
        return true;
      }

      void getDiskBasis(out vec3 diskNormal, out vec3 diskX, out vec3 diskY) {
        vec3 worldUp = vec3(0.0, 1.0, 0.0);
        vec3 worldForward = vec3(0.0, 0.0, 1.0);
        diskNormal = normalize(vec3(0.0, 0.76, 0.65));
        diskX = normalize(cross(diskNormal, worldUp));
        if (length(diskX) < 0.001) {
          diskX = normalize(cross(diskNormal, worldForward));
        }
        diskY = normalize(cross(diskNormal, diskX));
      }

      vec4 shadeAccretionSample(
        vec2 plane,
        vec3 rayDir,
        vec3 diskNormal,
        vec3 diskX,
        vec3 diskY,
        float theta,
        float nearMask,
        float alphaScale
      ) {
        float radial = length(plane);
        float angle = atan(plane.y, plane.x);

        float innerRadius = mix(1.14, 1.18, float(uMode));
        float outerRadius = mix(4.1, 4.45, float(uMode));
        float innerThickness = mix(0.34, 0.28, float(uMode));
        float outerFeather = mix(1.0, 1.2, float(uMode));
        float ringBody = smoothstep(innerRadius, innerRadius + innerThickness, radial)
          * (1.0 - smoothstep(outerRadius - outerFeather, outerRadius, radial));
        if (ringBody <= 0.0001) {
          return vec4(0.0);
        }

        float innerHot = smoothstep(innerRadius + 0.015, innerRadius + 0.085, radial)
          * (1.0 - smoothstep(innerRadius + 0.14, innerRadius + 0.36, radial));
        float radialT = clamp((radial - innerRadius) / max(outerRadius - innerRadius, 0.001), 0.0, 1.0);

        float radialNoise = fbm(vec2(radial * 0.75, 1.7));
        float ringCoordA = radial * 42.0 + fbm(vec2(radial * 1.5, 2.4)) * 1.4;
        float ringCoordB = radial * 76.0 + fbm(vec2(radial * 2.2, 6.8)) * 1.5;
        float ringCoordC = radial * 124.0 + fbm(vec2(radial * 2.9, 11.2)) * 1.3;
        float ringA = pow(max(0.0, sin(ringCoordA)), 3.2);
        float ringB = pow(max(0.0, sin(ringCoordB)), 4.5);
        float ringC = pow(max(0.0, sin(ringCoordC)), 6.0);
        float azimuthVariation = fbm(vec2(cos(angle) * 4.0, sin(angle) * 4.0));
        float azimuthFine = fbm(vec2(cos(angle * 2.0) * 6.0, sin(angle * 2.0) * 6.0));
        float filaments = ringA * 0.28 + ringB * 0.34 + ringC * 0.38;
        float sharpRibbons = smoothstep(0.12, 0.58, filaments) * (0.92 + azimuthVariation * 0.2);
        float wideRibbons = smoothstep(0.04, 0.44, filaments) * (0.94 + azimuthVariation * 0.16);
        float innerRibbons = sharpRibbons * (1.0 - smoothstep(0.18, 0.8, radialT)) * (0.9 + azimuthFine * 0.18);
        float breakup = mix(0.98, 1.08, radialNoise) * (0.94 + azimuthVariation * 0.12);

        vec3 orbitalDir = normalize(-plane.y * diskX + plane.x * diskY);
        float beaming = 0.62 + 0.72 * max(dot(orbitalDir, -rayDir), 0.0);
        float frontBack = 0.52 + 0.48 * smoothstep(0.0, 0.09, dot(rayDir, diskNormal));

        vec3 hotInner = mix(vec3(0.88, 0.95, 1.0), vec3(1.0, 1.0, 1.0), float(uMode) * 0.94);
        vec3 yellowBand = mix(vec3(1.0, 0.92, 0.2), vec3(1.0, 0.72, 0.08), radialNoise * 0.24);
        vec3 emberOuter = mix(vec3(0.98, 0.24, 0.05), vec3(0.45, 0.05, 0.02), smoothstep(0.46, 1.0, radialT));
        vec3 coolOuter = mix(vec3(0.36, 0.58, 0.9), vec3(0.68, 0.85, 1.0), 0.24 + azimuthVariation * 0.36);
        float upperRim = smoothstep(0.02, 0.28, plane.y / max(radial, 0.001)) * smoothstep(0.0, 0.48, 1.0 - radialT);
        float innerBloom = smoothstep(0.0, 0.2, 1.0 - radialT) * smoothstep(0.0, 0.12, innerHot);

        vec3 thermal = mix(hotInner, yellowBand, smoothstep(0.0, 0.16, radialT));
        thermal = mix(thermal, emberOuter, smoothstep(0.26, 1.0, radialT));
        vec3 color = thermal;
        color += hotInner * innerHot * 1.4;
        color += yellowBand * sharpRibbons * 0.52;
        color += mix(yellowBand, emberOuter, smoothstep(0.32, 1.0, radialT)) * wideRibbons * 0.34;
        color += hotInner * innerRibbons * 0.42;
        color += hotInner * innerBloom * 0.55;
        color += coolOuter * upperRim * (0.18 + 0.5 * float(uMode));
        color *= 1.1 + sharpRibbons * 0.28 + wideRibbons * 0.2 + innerRibbons * 0.18;

        float alpha = ringBody * breakup * frontBack;
        alpha *= 0.16 + sharpRibbons * 0.3 + wideRibbons * 0.22 + innerRibbons * 0.18 + innerHot * 0.2;
        alpha *= mix(1.15, beaming, float(uMode) * 0.85 + 0.15);
        alpha *= 0.92 + smoothstep(innerRadius, innerRadius + 0.18, radial) * 0.18;
        alpha *= mix(0.92, 1.16, nearMask);
        alpha *= alphaScale;

        float photonOuter = uBlackHoleAngularRadius * 2.1;
        float photonInner = uBlackHoleAngularRadius * 1.45;
        float photon = smoothstep(photonOuter, photonInner, theta) * smoothstep(uBlackHoleAngularRadius, photonInner, theta);
        color += mix(vec3(0.36, 0.76, 1.0), vec3(1.0, 0.88, 0.64), float(uMode)) * photon * 0.85;
        return vec4(color, clamp(alpha, 0.0, 1.0));
      }

      vec3 lensDirection(vec3 rayDir, vec3 bhDir) {
        float cosTheta = clamp(dot(rayDir, bhDir), -0.9999, 0.9999);
        float theta = acos(cosTheta);
        vec3 tangent = rayDir - bhDir * cosTheta;
        float tangentLen = length(tangent);
        if (tangentLen < 1e-5) {
          tangent = normalize(cross(bhDir, vec3(0.0, 1.0, 0.0) + vec3(0.001, 0.0, 0.0)));
        } else {
          tangent /= tangentLen;
        }

        float rs = uBlackHoleAngularRadius;
        float photon = 0.23;
        float srcTheta = theta;

        if (uMode == 0) {
          float deflect = 0.0;
          if (theta > rs) {
            float focus = smoothstep(0.95, photon, theta);
            deflect = focus * (0.16 / (theta + 0.08) + 0.18 * exp(-theta * 2.5));
          }
          srcTheta = theta + deflect;
        } else {
          float impact = max(theta - rs, 0.012);
          float deflect = 0.0;
          if (theta > rs) {
            float nearRing = smoothstep(0.58, photon, theta);
            float farField = 0.028 / max(theta, 0.18);
            float strongField = 0.036 / impact;
            deflect = mix(farField, strongField, nearRing);
            deflect = min(deflect, 1.85);
          }
          srcTheta = theta + deflect;
        }

        srcTheta = clamp(srcTheta, 0.0, PI - 0.001);
        return normalize(cos(srcTheta) * bhDir + sin(srcTheta) * tangent);
      }

      vec4 renderAccretion(vec3 rayOrigin, vec3 rayDir, vec3 bhDir, float theta, float sphereHit, out float nearMask) {
        vec3 diskNormal;
        vec3 diskX;
        vec3 diskY;
        getDiskBasis(diskNormal, diskX, diskY);
        vec3 cameraDir = normalize(rayOrigin);

        float tDisk;
        vec2 plane;
        float planeSide;
        if (!intersectDisk(rayOrigin, rayDir, diskNormal, diskX, diskY, tDisk, plane, planeSide)) {
          nearMask = 0.0;
          return vec4(0.0);
        }

        vec3 hit = rayOrigin + rayDir * tDisk;
        float nearSide = dot(normalize(hit), cameraDir);
        nearMask = smoothstep(-0.06, 0.18, nearSide);

        if (sphereHit > 0.0 && tDisk > sphereHit && nearMask < 0.5) {
          return vec4(0.0);
        }

        return shadeAccretionSample(plane, rayDir, diskNormal, diskX, diskY, theta, nearMask, 1.0);
      }

      vec4 renderLensedAccretion(vec3 rayOrigin, vec3 lensedDir, vec3 bhDir, float theta) {
        vec3 diskNormal;
        vec3 diskX;
        vec3 diskY;
        getDiskBasis(diskNormal, diskX, diskY);

        float tDisk;
        vec2 plane;
        float planeSide;
        if (!intersectDisk(rayOrigin, lensedDir, diskNormal, diskX, diskY, tDisk, plane, planeSide)) {
          return vec4(0.0);
        }

        vec3 hit = rayOrigin + lensedDir * tDisk;
        float farMask = 1.0 - smoothstep(-0.06, 0.16, dot(normalize(hit), normalize(rayOrigin)));
        vec3 upSeed = abs(bhDir.y) > 0.92 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 right = normalize(cross(upSeed, bhDir));
        vec3 up = normalize(cross(bhDir, right));
        float forward = max(dot(lensedDir, bhDir), 0.001);
        vec2 lensPlane = vec2(dot(lensedDir, right), dot(lensedDir, up)) / forward;
        float arcRadius = length(lensPlane);
        float verticalArc = abs(lensPlane.y) / max(arcRadius, 0.001);

        float arcBandOuter = uBlackHoleAngularRadius * 2.22;
        float arcBandInner = uBlackHoleAngularRadius * 1.34;
        float ringMask = smoothstep(arcBandOuter, arcBandInner, theta) * smoothstep(uBlackHoleAngularRadius * 1.02, arcBandInner, theta);
        float silhouetteGuard = smoothstep(uBlackHoleAngularRadius * 1.02, uBlackHoleAngularRadius * 1.2, theta);
        float arcTightness = smoothstep(uBlackHoleAngularRadius * 1.9, uBlackHoleAngularRadius * 1.28, arcRadius);
        float verticalMask = smoothstep(0.18, 0.72, verticalArc);
        float alphaScale = farMask * ringMask * silhouetteGuard * arcTightness * verticalMask * 1.32;

        if (alphaScale <= 0.0001) {
          return vec4(0.0);
        }

        vec4 lensedDisk = shadeAccretionSample(plane, lensedDir, diskNormal, diskX, diskY, theta, 1.0, alphaScale);
        lensedDisk.rgb *= 1.18 + ringMask * 0.42;
        lensedDisk.rgb += vec3(1.0, 0.92, 0.78) * ringMask * verticalMask * 0.18;
        return lensedDisk;
      }

      void main() {
        vec3 bhDir = normalize(uBlackHoleDir);
        vec3 rayOrigin = uCameraWorld[3].xyz;
        vec3 rayDir = worldRayFromUv(vUv);
        float theta = acos(clamp(dot(rayDir, bhDir), -0.9999, 0.9999));

        float sphereHit;
        bool hitsSphere = intersectSphere(rayOrigin, rayDir, 1.08, sphereHit);

        vec3 sampleDir = lensDirection(rayDir, bhDir);
        sampleDir = rotateY(sampleDir, uSkyRotation);
        vec2 sampleUv = dirToEquirect(sampleDir);
        vec3 color = texture2D(uSkyTexture, sampleUv).rgb;

        float glowOuter = uBlackHoleAngularRadius * 2.7;
        float glowInner = uBlackHoleAngularRadius * 1.12;
        float horizonOuter = uBlackHoleAngularRadius * 1.34;
        float horizonInner = uBlackHoleAngularRadius * 1.02;
        float outerGlow = smoothstep(glowOuter, glowInner, theta) * 0.12;
        float horizonGlow = smoothstep(horizonOuter, horizonInner, theta) * smoothstep(uBlackHoleAngularRadius * 0.92, horizonInner, theta);

        float diskNearMask;
        vec4 disk = renderAccretion(rayOrigin, rayDir, bhDir, theta, hitsSphere ? sphereHit : -1.0, diskNearMask);
        vec4 lensedDisk = renderLensedAccretion(rayOrigin, sampleDir, bhDir, theta);
        color = mix(color, disk.rgb, disk.a);
        color = mix(color, lensedDisk.rgb, lensedDisk.a);
        color += mix(vec3(0.16, 0.28, 0.55), vec3(0.58, 0.76, 1.0), float(uMode)) * outerGlow;
        color += mix(vec3(0.18, 0.34, 0.68), vec3(1.0, 0.82, 0.58), float(uMode)) * horizonGlow * 0.35;

        if (hitsSphere) {
          color = vec3(0.0);
          color += mix(vec3(0.18, 0.34, 0.68), vec3(1.0, 0.82, 0.58), float(uMode)) * horizonGlow * 0.22;
          color = mix(color, lensedDisk.rgb, lensedDisk.a);
          color = mix(color, disk.rgb, disk.a * diskNearMask);
        }

        gl_FragColor = vec4(color, 1.0);
      }
    `
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  postScene.add(quad);

  return {
    update({ elapsed }) {
      uniforms.uTime.value = elapsed;
      camera.updateMatrixWorld();
      uniforms.uInvProjection.value.copy(camera.projectionMatrixInverse);
      uniforms.uCameraWorld.value.copy(camera.matrixWorld);
      uniforms.uBlackHoleDir.value.copy(camera.position).multiplyScalar(-1).normalize();
      const distance = camera.position.length();
      const blackHoleRadius = 1.08;
      uniforms.uBlackHoleAngularRadius.value = Math.asin(Math.min(blackHoleRadius / Math.max(distance, blackHoleRadius + 0.0001), 0.999));
      uniforms.uSkyRotation.value = elapsed * (variant === "physical" ? 0.004 : 0.007);
    },
    resize() {},
    render() {
      renderer.render(postScene, postCamera);
    },
    dispose() {
      disposeGroup(postScene);
      skyTexture.dispose();
    }
  };
}
