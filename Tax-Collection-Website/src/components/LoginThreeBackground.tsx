"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface FloatingNode {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  floatPhase: number;
  floatAmp: number;
}

export default function LoginThreeBackground() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xf8fafc, 0.035);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0, 14);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0xf8fafc, 0);

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.6);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x10b981, 1.4);
    keyLight.position.set(6, 8, 8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x1d4ed8, 1.1);
    fillLight.position.set(-8, -4, 6);
    scene.add(fillLight);

    // Interactive cursor point light
    const cursorLight = new THREE.PointLight(0x059669, 2.5, 14);
    cursorLight.position.set(0, 0, 6);
    scene.add(cursorLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Subtle architectural particle field
    const particleCount = 160;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleBasePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);

    const emerald = new THREE.Color(0x059669);
    const blue = new THREE.Color(0x1d4ed8);
    const slate = new THREE.Color(0x94a3b8);

    for (let i = 0; i < particleCount; i++) {
      const x = (Math.random() - 0.5) * 26;
      const y = (Math.random() - 0.5) * 16;
      const z = (Math.random() - 0.5) * 10 - 2;

      particlePositions[i * 3] = x;
      particlePositions[i * 3 + 1] = y;
      particlePositions[i * 3 + 2] = z;

      particleBasePositions[i * 3] = x;
      particleBasePositions[i * 3 + 1] = y;
      particleBasePositions[i * 3 + 2] = z;

      const c = i % 3 === 0 ? emerald : i % 3 === 1 ? blue : slate;
      particleColors[i * 3] = c.r;
      particleColors[i * 3 + 1] = c.g;
      particleColors[i * 3 + 2] = c.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3)
    );
    particleGeo.setAttribute(
      "color",
      new THREE.BufferAttribute(particleColors, 3)
    );

    const particleMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    rootGroup.add(particles);

    // 2. Floating Civic Geometric Nodes (wireframe + translucent core)
    const nodeSpecs = [
      { pos: [-7.5, 3.8, -2.5], scale: 1.15, color: 0x059669, type: "ico" },
      { pos: [7.8, -3.2, -3.0], scale: 1.35, color: 0x1d4ed8, type: "oct" },
      { pos: [-6.2, -3.6, -1.8], scale: 0.85, color: 0x0284c7, type: "ico" },
      { pos: [6.4, 4.1, -2.2], scale: 0.95, color: 0x10b981, type: "oct" },
      { pos: [0.5, 4.8, -4.5], scale: 1.45, color: 0x047857, type: "ico" },
      { pos: [-1.2, -4.5, -3.8], scale: 1.1, color: 0x3b82f6, type: "oct" },
    ];

    const nodes: FloatingNode[] = [];
    const geometriesToDispose: THREE.BufferGeometry[] = [particleGeo];
    const materialsToDispose: THREE.Material[] = [particleMat];

    nodeSpecs.forEach((spec, idx) => {
      const geo =
        spec.type === "ico"
          ? new THREE.IcosahedronGeometry(spec.scale, 0)
          : new THREE.OctahedronGeometry(spec.scale, 0);
      geometriesToDispose.push(geo);

      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.25,
        metalness: 0.15,
        transparent: true,
        opacity: 0.14,
      });
      materialsToDispose.push(mat);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);

      const edges = new THREE.EdgesGeometry(geo);
      geometriesToDispose.push(edges);

      const lineMat = new THREE.LineBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.35,
      });
      materialsToDispose.push(lineMat);

      const wireframe = new THREE.LineSegments(edges, lineMat);
      mesh.add(wireframe);

      rootGroup.add(mesh);

      nodes.push({
        mesh,
        basePos: new THREE.Vector3(spec.pos[0], spec.pos[1], spec.pos[2]),
        rotSpeed: new THREE.Vector3(
          0.002 + idx * 0.0004,
          0.003 + idx * 0.0005,
          0.0015
        ),
        floatPhase: idx * 1.15,
        floatAmp: 0.35 + (idx % 3) * 0.12,
      });
    });

    // Mouse cursor tracking (normalized -1 to 1)
    const targetMouse = new THREE.Vector2(0, 0);
    const currentMouse = new THREE.Vector2(0, 0);

    const handlePointerMove = (e: PointerEvent) => {
      targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener("resize", handleResize);

    let animId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      const elapsed = clock.getElapsedTime();

      // Smooth cursor interpolation
      currentMouse.lerp(targetMouse, 0.06);

      // Camera & root group parallax
      camera.position.x += (currentMouse.x * 1.15 - camera.position.x) * 0.05;
      camera.position.y += (currentMouse.y * 0.85 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      rootGroup.rotation.y = currentMouse.x * 0.08;
      rootGroup.rotation.x = -currentMouse.y * 0.06;

      // Move cursor light in world space
      const cursorWorldX = currentMouse.x * 10;
      const cursorWorldY = currentMouse.y * 6;
      cursorLight.position.set(cursorWorldX, cursorWorldY, 5);

      // Animate floating geometric nodes + subtle cursor repulsion/tilt
      nodes.forEach((node) => {
        node.mesh.rotation.x += node.rotSpeed.x;
        node.mesh.rotation.y += node.rotSpeed.y;
        node.mesh.rotation.z += node.rotSpeed.z;

        const floatY =
          Math.sin(elapsed * 0.9 + node.floatPhase) * node.floatAmp;
        const dx = node.basePos.x - cursorWorldX;
        const dy = node.basePos.y - cursorWorldY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const influence = Math.max(0, 1 - dist / 8) * 0.65;

        node.mesh.position.x =
          node.basePos.x + (dist > 0.01 ? (dx / dist) * influence : 0);
        node.mesh.position.y =
          node.basePos.y +
          floatY +
          (dist > 0.01 ? (dy / dist) * influence : 0);
      });

      // Animate particles with gentle drift + cursor attraction
      const posAttr = particleGeo.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        const bx = particleBasePositions[i * 3];
        const by = particleBasePositions[i * 3 + 1];
        const bz = particleBasePositions[i * 3 + 2];

        const waveY = Math.sin(elapsed * 0.6 + bx * 0.3) * 0.18;
        const dx = cursorWorldX - bx;
        const dy = cursorWorldY - by;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const pull = Math.max(0, 1 - dist / 6.5) * 0.45;

        posAttr.setXYZ(
          i,
          bx + dx * pull * 0.25,
          by + waveY + dy * pull * 0.25,
          bz + pull * 0.8
        );
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    if (prefersReducedMotion) {
      renderer.render(scene, camera);
    } else {
      const animate = () => {
        renderFrame();
        animId = requestAnimationFrame(animate);
      };
      animate();
    }

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    />
  );
}
