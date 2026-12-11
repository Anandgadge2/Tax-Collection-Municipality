"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const GRID_COLS = 25;
const GRID_ROWS = 16;
const TILE_COUNT = GRID_COLS * GRID_ROWS;
const SPACING = 1.38;
const HOVER_RADIUS = 3.8;
const MAX_RIPPLES = 3;

interface Ripple {
  originX: number;
  originZ: number;
  startTime: number;
  strength: number;
}

const COLOR_REST_LOW = new THREE.Color("#f0fdf4");
const COLOR_REST_HIGH = new THREE.Color("#dcfce7");
const COLOR_MINT = new THREE.Color("#86efac");
const COLOR_EMERALD_MID = new THREE.Color("#10b981");
const COLOR_EMERALD_DARK = new THREE.Color("#047857");
const COLOR_EMERALD_DEEP = new THREE.Color("#064e3b");

const LoginMatrixScene: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 800;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2("#f8fafc", 0.014);

    const getResponsiveCameraConfig = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      if (w < 480 || aspect < 1.1) {
        return { fov: 48, baseCamX: 0, baseCamY: 5.0, baseCamZ: 10.0, lookY: 0.82 };
      }
      if (w < 768) {
        return { fov: 46, baseCamX: 0, baseCamY: 4.9, baseCamZ: 9.8, lookY: 0.78 };
      }
      return { fov: 44, baseCamX: 0, baseCamY: 4.85, baseCamZ: 9.7, lookY: 0.78 };
    };

    let camConfig = getResponsiveCameraConfig(width, height);
    const camera = new THREE.PerspectiveCamera(
      camConfig.fov,
      width / Math.max(height, 1),
      0.1,
      60
    );
    camera.position.set(camConfig.baseCamX, camConfig.baseCamY, camConfig.baseCamZ);
    camera.lookAt(0, camConfig.lookY, -1.0);

    // Crisp daylight 3D lighting so bevels stay sharp while hover tiles darken cleanly
    const hemiLight = new THREE.HemisphereLight("#ffffff", "#bbf7d0", 1.25);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight("#ffffff", 1.15);
    keyLight.position.set(7, 6.5, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#059669", 0.85);
    rimLight.position.set(-7, 4.5, -5);
    scene.add(rimLight);

    const cursorLight = new THREE.PointLight("#047857", 1.4, 14, 1.4);
    cursorLight.position.set(0, 2.4, 0);
    scene.add(cursorLight);

    // Single InstancedMesh for all tiles (distinct 0.32 unit architectural gap)
    const geometry = new THREE.BoxGeometry(1.06, 0.36, 1.06);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.08,
      emissive: new THREE.Color("#064e3b"),
      emissiveIntensity: 0.04,
    });

    const mesh = new THREE.InstancedMesh(geometry, material, TILE_COUNT);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const baseX = new Float32Array(TILE_COUNT);
    const baseZ = new Float32Array(TILE_COUNT);
    const edgeFalloffs = new Float32Array(TILE_COUNT);
    const tileHeights = new Float32Array(TILE_COUNT);
    const tileVelocities = new Float32Array(TILE_COUNT);
    const tileRotX = new Float32Array(TILE_COUNT);
    const tileRotZ = new Float32Array(TILE_COUNT);

    const dummy = new THREE.Object3D();
    const tempColor = new THREE.Color();
    const halfWidth = ((GRID_COLS - 1) * SPACING) / 2;
    const halfDepth = ((GRID_ROWS - 1) * SPACING) / 2;

    let idx = 0;
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const x = col * SPACING - halfWidth;
        const z = row * SPACING - halfDepth;
        baseX[idx] = x;
        baseZ[idx] = z;

        // Keep tiles full-height with only subtle tapering at the very back horizon
        const backNorm = Math.max(0, Math.min(1, (-z / Math.max(halfDepth, 1) + 0.15) / 1.15));
        edgeFalloffs[idx] = Math.max(0.62, 1 - Math.pow(backNorm, 2.4) * 0.32);

        dummy.position.set(x, 0, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        mesh.setColorAt(idx, COLOR_REST_LOW);
        idx++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);

    // Subtle solid plaza floor directly beneath the tiles so they never look floating
    const floorGeometry = new THREE.PlaneGeometry(
      GRID_COLS * SPACING + 6,
      GRID_ROWS * SPACING
    );
    const floorMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#e9f7f0"),
      transparent: true,
      opacity: 0.88,
    });
    const floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, -0.175, 0.2);
    scene.add(floorMesh);

    // Mathematical ground plane raycasting
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const ndc = new THREE.Vector2(0, 0);
    const hitPoint = new THREE.Vector3();

    let hasPointer = false;
    let lastPointerLeaveTime = -10;
    let pointerWorldX = 0;
    let pointerWorldZ = 0;
    let blendFocusX = 0;
    let blendFocusZ = 0;
    let parallaxTargetX = 0;
    let parallaxTargetY = 0;
    let lastAutoPulseTime = 0;
    const ripples: Ripple[] = [];

    const clock = new THREE.Clock();
    let elapsedTime = 0;

    const updatePointerFromEvent = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      ndc.set(nx, ny);
      parallaxTargetX = nx * 0.45;
      parallaxTargetY = ny * 0.32;

      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
        hasPointer = true;
        pointerWorldX = hitPoint.x;
        pointerWorldZ = hitPoint.z;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerFromEvent(e);
    };

    const onPointerLeave = () => {
      hasPointer = false;
      lastPointerLeaveTime = elapsedTime;
      parallaxTargetX = 0;
      parallaxTargetY = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointerFromEvent(e);
      if (!hasPointer) return;
      if (ripples.length >= MAX_RIPPLES) {
        ripples.shift();
      }
      ripples.push({
        originX: pointerWorldX,
        originZ: pointerWorldZ,
        startTime: elapsedTime,
        strength: 1.0,
      });
    };

    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);
    container.addEventListener("pointerdown", onPointerDown);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0 && renderer) {
          camConfig = getResponsiveCameraConfig(w, h);
          camera.fov = camConfig.fov;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let animId = 0;
    let disposed = false;

    const computeEnergyColor = (
      energy: number,
      waveNorm: number,
      edgeFalloff: number,
      out: THREE.Color
    ) => {
      const clamped = Math.max(0, Math.min(1, energy));
      if (clamped <= 0.06) {
        out.copy(COLOR_REST_LOW).lerp(COLOR_REST_HIGH, waveNorm);
      } else if (clamped < 0.32) {
        out.copy(COLOR_REST_HIGH).lerp(COLOR_MINT, (clamped - 0.06) / 0.26);
      } else if (clamped < 0.58) {
        out.copy(COLOR_MINT).lerp(COLOR_EMERALD_MID, (clamped - 0.32) / 0.26);
      } else if (clamped < 0.82) {
        out
          .copy(COLOR_EMERALD_MID)
          .lerp(COLOR_EMERALD_DARK, (clamped - 0.58) / 0.24);
      } else {
        out
          .copy(COLOR_EMERALD_DARK)
          .lerp(COLOR_EMERALD_DEEP, (clamped - 0.82) / 0.18);
      }

      // Gently soften only unhovered back-horizon tiles
      if (edgeFalloff < 0.95 && clamped < 0.35) {
        out.lerp(COLOR_REST_LOW, (1 - edgeFalloff) * 0.45);
      }
    };

    const renderFrame = () => {
      if (disposed || !renderer) return;
      if (document.hidden) {
        animId = 0;
        return;
      }

      const dt = Math.min(clock.getDelta(), 0.05);
      elapsedTime += dt;

      // Damped camera parallax
      camera.position.x +=
        (camConfig.baseCamX + parallaxTargetX - camera.position.x) * 0.06;
      camera.position.y +=
        (camConfig.baseCamY + parallaxTargetY - camera.position.y) * 0.06;
      camera.position.z += (camConfig.baseCamZ - camera.position.z) * 0.06;
      camera.lookAt(0, camConfig.lookY, -1.0);

      // Roaming figure-8 / Lissajous idle focal point
      const roamX = Math.sin(elapsedTime * 0.55) * 3.6;
      const roamZ = Math.sin(elapsedTime * 1.1) * 2.4;

      const isUsingPointer =
        hasPointer || elapsedTime - lastPointerLeaveTime < 1.5;
      const targetFocusX = isUsingPointer ? pointerWorldX : roamX;
      const targetFocusZ = isUsingPointer ? pointerWorldZ : roamZ;

      blendFocusX += (targetFocusX - blendFocusX) * 0.075;
      blendFocusZ += (targetFocusZ - blendFocusZ) * 0.075;

      cursorLight.position.x = blendFocusX;
      cursorLight.position.z = blendFocusZ;
      cursorLight.position.y = 2.2;
      cursorLight.intensity +=
        ((hasPointer ? 3.2 : 2.4) - cursorLight.intensity) * 0.08;

      // Auto soft radial pulse every 4.5s when idle
      if (!hasPointer && elapsedTime - lastAutoPulseTime >= 4.5) {
        lastAutoPulseTime = elapsedTime;
        const rRow = 4 + Math.floor(Math.random() * (GRID_ROWS - 8));
        const rCol = 6 + Math.floor(Math.random() * (GRID_COLS - 12));
        if (ripples.length >= MAX_RIPPLES) {
          ripples.shift();
        }
        ripples.push({
          originX: rCol * SPACING - halfWidth,
          originZ: rRow * SPACING - halfDepth,
          startTime: elapsedTime,
          strength: 0.72,
        });
      }

      // Prune expired ripples (> 2.6s)
      for (let r = ripples.length - 1; r >= 0; r--) {
        if (elapsedTime - ripples[r].startTime > 2.6) {
          ripples.splice(r, 1);
        }
      }

      const sigmaSq2 = 2 * (HOVER_RADIUS * 0.58) * (HOVER_RADIUS * 0.58);

      for (let i = 0; i < TILE_COUNT; i++) {
        const x = baseX[i];
        const z = baseZ[i];
        const edgeFalloff = edgeFalloffs[i];

        // Continuous 3D diagonal idle undulation (0.35 - 0.72 units)
        const waveA =
          Math.sin(x * 0.42 + z * 0.42 - elapsedTime * 1.25) * 0.5 + 0.5;
        const waveB =
          Math.cos(x * 0.28 - z * 0.36 + elapsedTime * 0.8) * 0.5 + 0.5;
        const idleWave = (waveA * 0.48 + waveB * 0.24) * edgeFalloff;

        let targetH = idleWave;
        let energy = (waveA * 0.22 + waveB * 0.12) * edgeFalloff;
        let targetRotX =
          Math.cos(x * 0.42 + z * 0.42 - elapsedTime * 1.25) * 0.04;
        let targetRotZ =
          -Math.sin(x * 0.28 - z * 0.36 + elapsedTime * 0.8) * 0.04;

        // Rolling focal wave (tracks live pointer or roaming idle orbit)
        const dx = x - blendFocusX;
        const dz = z - blendFocusZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < HOVER_RADIUS * HOVER_RADIUS * 2.4) {
          const rawInfluence = Math.exp(-distSq / sigmaSq2);
          const influence = rawInfluence * edgeFalloff;
          const liftBoost = hasPointer ? 1.15 : 0.82;
          targetH += influence * liftBoost;
          energy = Math.max(energy, rawInfluence * (hasPointer ? 1.0 : 0.78));
          targetRotX += Math.max(-0.24, Math.min(0.24, dz * influence * 0.1));
          targetRotZ += Math.max(-0.24, Math.min(0.24, -dx * influence * 0.1));
        }

        // Expanding radial shockwaves (click or auto-pulse)
        for (let r = 0; r < ripples.length; r++) {
          const rp = ripples[r];
          const age = elapsedTime - rp.startTime;
          const radius = age * 6.5;
          const dist = Math.hypot(x - rp.originX, z - rp.originZ);
          const ringDelta = dist - radius;
          const band = Math.exp(-(ringDelta * ringDelta) / 1.25);
          const fade = Math.max(0, 1 - age / 2.6);
          const pulse = band * fade * rp.strength * edgeFalloff;
          if (pulse > 0.01) {
            targetH += pulse * 1.05;
            energy = Math.min(1, energy + pulse * 0.95);
          }
        }

        // Spring-damped vertical physics
        const force = (targetH - tileHeights[i]) * 165;
        tileVelocities[i] =
          (tileVelocities[i] + force * dt) * Math.exp(-10.5 * dt);
        tileHeights[i] += tileVelocities[i] * dt;

        tileRotX[i] += (targetRotX - tileRotX[i]) * 0.15;
        tileRotZ[i] += (targetRotZ - tileRotZ[i]) * 0.15;

        const perimeterScale = 0.96 + 0.04 * edgeFalloff;
        dummy.position.set(x, tileHeights[i], z);
        dummy.rotation.set(tileRotX[i], 0, tileRotZ[i]);
        dummy.scale.set(perimeterScale, perimeterScale, perimeterScale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);

        computeEnergyColor(energy, waveA, edgeFalloff, tempColor);
        mesh.setColorAt(i, tempColor);
      }

      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(renderFrame);
    };

    const onVisibilityChange = () => {
      if (!document.hidden && !disposed && animId === 0) {
        clock.getDelta();
        animId = requestAnimationFrame(renderFrame);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    animId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      if (animId) cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("pointerdown", onPointerDown);

      geometry.dispose();
      material.dispose();
      floorGeometry.dispose();
      floorMaterial.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div
        aria-hidden="true"
        className="h-full w-full bg-gradient-to-br from-emerald-50 via-teal-50/60 to-slate-50"
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full w-full touch-pan-y select-none"
      aria-hidden="true"
    />
  );
};

export default LoginMatrixScene;
