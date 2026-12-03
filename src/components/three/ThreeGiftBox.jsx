import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';

const ThreeGiftBox = ({ onOpenMessage }) => {
  const mountRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const isOpenRef = useRef(false);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const w = container.clientWidth || 300;
    const h = container.clientHeight || 256;

    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0, 1.5, 4.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.maxWidth = '100%';
    container.appendChild(renderer.domElement);

    // Ambient & Point Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    const pLight = new THREE.PointLight(0xf43f5e, 2, 10);
    pLight.position.set(2, 3, 4);
    scene.add(pLight);

    // Gift Box Base Mesh
    const boxGeo = new THREE.BoxGeometry(1.6, 1.2, 1.6);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3, metalness: 0.1 });
    const boxMesh = new THREE.Mesh(boxGeo, boxMat);
    boxMesh.position.y = -0.6;
    scene.add(boxMesh);

    // Ribbon Mesh Cross
    const ribbonGeo = new THREE.BoxGeometry(1.62, 1.22, 0.25);
    const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.1, metalness: 0.3 });
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbonMesh.position.y = -0.6;
    scene.add(ribbonMesh);

    // Box Lid Mesh
    const lidGeo = new THREE.BoxGeometry(1.7, 0.35, 1.7);
    const lidMesh = new THREE.Mesh(lidGeo, boxMat);
    lidMesh.position.y = 0.15;
    scene.add(lidMesh);

    // Satin Ribbon Bow Top
    const bowGeo = new THREE.TorusGeometry(0.25, 0.08, 16, 32);
    const bowMesh1 = new THREE.Mesh(bowGeo, ribbonMat);
    bowMesh1.rotation.x = Math.PI / 2;
    bowMesh1.position.set(-0.2, 0.4, 0);
    lidMesh.add(bowMesh1);

    const bowMesh2 = new THREE.Mesh(bowGeo, ribbonMat);
    bowMesh2.rotation.x = Math.PI / 2;
    bowMesh2.position.set(0.2, 0.4, 0);
    lidMesh.add(bowMesh2);

    let animationId;
    let lidAngle = 0;

    const animate = () => {
      animationId = requestAnimationFrame(animate);

      if (isOpenRef.current && lidAngle < Math.PI * 0.6) {
        lidAngle += 0.04;
        lidMesh.position.y += 0.02;
        lidMesh.position.z -= 0.02;
        lidMesh.rotation.x = -lidAngle;
      }

      boxMesh.rotation.y += 0.005;
      ribbonMesh.rotation.y += 0.005;
      lidMesh.rotation.y += 0.005;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const rw = container.clientWidth || 300;
      const rh = container.clientHeight || 256;
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      boxGeo.dispose();
      boxMat.dispose();
      ribbonGeo.dispose();
      ribbonMat.dispose();
      lidGeo.dispose();
      bowGeo.dispose();
      renderer.dispose();
    };
  }, []);

  const handleClick = () => {
    if (!isOpen) {
      setIsOpen(true);
      if (onOpenMessage) onOpenMessage();
    }
  };

  return (
    <div className="relative flex flex-col items-center">
      <div
        ref={mountRef}
        onClick={handleClick}
        className="w-full h-52 sm:h-64 overflow-hidden cursor-pointer hover:scale-105 transition-transform duration-300"
        title="Click to Open Your Love Gift ❤️"
      />
      {!isOpen ? (
        <span className="text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-full border border-rose-200 animate-pulse">
          Click the 3D Gift Box to Open ❤️
        </span>
      ) : (
        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          Opened with Love ✨
        </span>
      )}
    </div>
  );
};

export default ThreeGiftBox;
