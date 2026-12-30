import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const SpaceTour: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x02040a);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 300);
    camera.position.set(0, 0, 12);

    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const sun = new THREE.PointLight(0xffffff, 2.2, 260);
    sun.position.set(20, 20, 20);
    scene.add(sun);

    const rim = new THREE.PointLight(0x38bdf8, 0.8, 220);
    rim.position.set(-20, -20, -20);
    scene.add(rim);

    // Starfield
    const starCount = 2400;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 180;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 140;
      starPositions[i * 3 + 2] = -Math.random() * 180;
    }
    const starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.28, transparent: true, opacity: 0.85 });
    const stars = new THREE.Points(starGeom, starMat);
    scene.add(stars);

    // Ringed Saturn Group
    const saturnGroup = new THREE.Group();
    saturnGroup.position.set(0, 1, -55);
    const saturnBody = new THREE.Mesh(
      new THREE.SphereGeometry(3, 32, 32),
      new THREE.MeshStandardMaterial({ color: 0xf4d4ad, roughness: 0.8 })
    );
    saturnGroup.add(saturnBody);

    const ring1 = new THREE.Mesh(
      new THREE.RingGeometry(4, 6.4, 64),
      new THREE.MeshStandardMaterial({ color: 0xc5ab6e, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    ring1.rotation.x = Math.PI / 2.5;
    saturnGroup.add(ring1);
    scene.add(saturnGroup);

    // Distant Planets
    const planetSpecs = [
      { pos: [16, 9, -80], size: 2, color: 0xff5722, speed: 0.04 },
      { pos: [-18, -12, -110], size: 3.4, color: 0x3b82f6, speed: 0.025 },
      { pos: [22, -6, -150], size: 1.8, color: 0x8b5cf6, speed: 0.05 },
    ];
    const planetMeshes = planetSpecs.map((p) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(p.size, 28, 28),
        new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.68, metalness: 0.2 })
      );
      m.position.set(p.pos[0], p.pos[1], p.pos[2]);
      scene.add(m);
      return { mesh: m, speed: p.speed };
    });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 100);
        const h = Math.max(entry.contentRect.height, 100);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      stars.rotation.y += 0.0003;
      stars.rotation.z += 0.0001;

      saturnGroup.position.z += 0.05;
      saturnGroup.rotation.y += 0.002;
      if (saturnGroup.position.z > 14) {
        saturnGroup.position.z = -140;
        saturnGroup.position.x = (Math.random() - 0.5) * 45;
      }

      planetMeshes.forEach((p) => {
        p.mesh.position.z += p.speed;
        p.mesh.rotation.y += 0.006;
        if (p.mesh.position.z > 14) {
          p.mesh.position.z = -120 - Math.random() * 60;
          p.mesh.position.x = (Math.random() - 0.5) * 45;
        }
      });

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material?.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  return <div ref={containerRef} className="absolute inset-0 z-0 pointer-events-none" />;
};

export default SpaceTour;
