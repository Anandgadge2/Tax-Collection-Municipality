"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export interface TaxBlockVisual {
  category: string;
  status: string;
}

interface CivicScene3DProps {
  taxes?: TaxBlockVisual[];
  compact?: boolean;
}

export default function CivicScene3D({
  taxes = [],
  compact = false,
}: CivicScene3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || (compact ? 250 : 380);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xf1f5f9, 0.04);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 4.2, 9.2);
    camera.lookAt(0, 0.6, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Studio Light Mode Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 1.8);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(5, 9, 6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.9);
    fillLight.position.set(-5, 4, -3);
    scene.add(fillLight);

    // Light architectural grid
    const grid = new THREE.GridHelper(16, 24, 0x94a3b8, 0xe2e8f0);
    grid.position.y = -0.01;
    scene.add(grid);

    const group = new THREE.Group();
    scene.add(group);

    const specs = [
      { category: "PROPERTY_TAX", x: -2.7, z: 0.4, h: 2.8, w: 1.25 },
      { category: "SHOP_RENT_TAX", x: -0.9, z: -0.5, h: 2.1, w: 1.35 },
      { category: "WATER_TAX", x: 0.9, z: 0.5, h: 1.65, w: 1.1 },
      { category: "TRADE_LICENSE", x: 2.7, z: -0.3, h: 2.35, w: 1.2 },
    ];

    const buildings: { mesh: THREE.Mesh; baseH: number; phase: number }[] = [];

    specs.forEach((spec, i) => {
      const match = taxes.find((t) => t.category === spec.category);
      const isPaid = match?.status === "PAID";
      const isOverdue = match?.status === "OVERDUE";

      const color = isPaid ? 0x10b981 : isOverdue ? 0xf59e0b : 0x0284c7;

      const geo = new THREE.BoxGeometry(spec.w, spec.h, spec.w);
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.3,
        metalness: 0.15,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(spec.x, spec.h / 2, spec.z);
      group.add(mesh);

      const edges = new THREE.EdgesGeometry(geo);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.65,
        })
      );
      mesh.add(line);

      buildings.push({ mesh, baseH: spec.h, phase: i * 1.3 });
    });

    let mouseX = 0;
    let mouseY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener("pointermove", onPointerMove);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      group.rotation.y = Math.sin(t * 0.25) * 0.22 + mouseX * 0.25;
      group.rotation.x = mouseY * 0.08;

      buildings.forEach((b) => {
        b.mesh.position.y = b.baseH / 2 + Math.sin(t * 1.4 + b.phase) * 0.06;
      });

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 600;
      const h = container.clientHeight || (compact ? 250 : 380);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      container.removeEventListener("pointermove", onPointerMove);
      renderer.dispose();
    };
  }, [taxes, compact]);

  return (
    <div
      ref={mountRef}
      className={`w-full overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-sky-50/70 via-slate-50 to-white shadow-inner ${
        compact ? "h-[240px]" : "h-[340px] md:h-[380px]"
      }`}
    />
  );
}
