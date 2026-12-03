import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const ThreeBloomingRoseCanvas = () => {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const w = container.clientWidth || 300;
    const h = container.clientHeight || 192;

    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0, 0, 4);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.maxWidth = '100%';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.2));
    const pLight = new THREE.PointLight(0xf43f5e, 3, 10);
    pLight.position.set(2, 3, 4);
    scene.add(pLight);

    // Rose Petals Group
    const roseGroup = new THREE.Group();
    scene.add(roseGroup);

    const petalGeo = new THREE.ConeGeometry(0.5, 0.8, 5);
    const petalMat = new THREE.MeshPhysicalMaterial({ color: 0xe11d48, roughness: 0.2, clearcoat: 1 });

    const petals = [];
    for (let i = 0; i < 12; i++) {
      const pMesh = new THREE.Mesh(petalGeo, petalMat);
      const angle = (i / 12) * Math.PI * 2;
      pMesh.position.set(Math.cos(angle) * 0.3, Math.sin(angle) * 0.3, (i % 3) * 0.1);
      pMesh.rotation.z = angle;
      pMesh.rotation.x = 0.5;
      roseGroup.add(pMesh);
      petals.push(pMesh);
    }

    let animId;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      roseGroup.rotation.y = elapsedTime * 0.5;
      petals.forEach((p, idx) => {
        p.rotation.x = 0.4 + Math.sin(elapsedTime * 2 + idx) * 0.1;
      });

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const rw = container.clientWidth || 300;
      const rh = container.clientHeight || 192;
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      petalGeo.dispose();
      petalMat.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="w-full h-44 sm:h-48 overflow-hidden" />;
};

export default ThreeBloomingRoseCanvas;
