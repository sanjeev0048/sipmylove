import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const ThreeWaterGlassCanvas = ({ fillPercent = 75, heightClass = 'h-[450px]' }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene, Camera, Renderer setup
    const scene = new THREE.Scene();
    const width = container.clientWidth || 320;
    const height = container.clientHeight || 320;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 1.2, 5.5);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.maxWidth = '100%';
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Studio Lights
    const ambientLight = new THREE.AmbientLight(0xffe4e6, 1.2);
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 2.5);
    mainLight.position.set(5, 8, 5);
    mainLight.castShadow = true;
    scene.add(mainLight);

    const pinkPinkLight = new THREE.PointLight(0xf43f5e, 3, 10);
    pinkPinkLight.position.set(-3, -1, 2);
    scene.add(pinkPinkLight);

    const cyanRimLight = new THREE.PointLight(0x38bdf8, 2, 10);
    cyanRimLight.position.set(3, 2, -2);
    scene.add(cyanRimLight);

    // 3D Glass Mesh Outer
    const glassGeo = new THREE.CylinderGeometry(1.0, 0.75, 2.6, 64, 1, true);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
      roughness: 0.05,
      metalness: 0.1,
      transmission: 0.9,
      ior: 1.5,
      thickness: 0.5,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      side: THREE.DoubleSide
    });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    scene.add(glassMesh);

    // Glass Base Bottom Rim
    const baseGeo = new THREE.CylinderGeometry(0.78, 0.75, 0.2, 64);
    const baseMesh = new THREE.Mesh(baseGeo, glassMat);
    baseMesh.position.y = -1.3;
    scene.add(baseMesh);

    // Dynamic 3D Liquid Cylinder inside glass
    const fillRatio = Math.min(Math.max(fillPercent / 100, 0.02), 1.0);
    const liquidMaxH = 2.4;
    const currentH = liquidMaxH * fillRatio;

    const liquidGeo = new THREE.CylinderGeometry(
      0.95,
      0.73 + (0.95 - 0.73) * (1 - fillRatio),
      currentH,
      48
    );

    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      emissive: 0xfb7185,
      emissiveIntensity: 0.15,
      transparent: true,
      opacity: 0.75,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.6,
      clearcoat: 1.0
    });

    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    // Align liquid mesh base to bottom of glass container
    liquidMesh.position.y = -1.2 + currentH / 2;
    scene.add(liquidMesh);

    // Floating Bubbles inside liquid
    const bubbleCount = 35;
    const bubbleGeo = new THREE.SphereGeometry(0.03, 16, 16);
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.8,
      roughness: 0
    });

    const bubbleGroup = new THREE.Group();
    const bubbleData = [];
    for (let i = 0; i < bubbleCount; i++) {
      const bubble = new THREE.Mesh(bubbleGeo, bubbleMat);
      const rad = Math.random() * 0.6;
      const angle = Math.random() * Math.PI * 2;
      const x = Math.cos(angle) * rad;
      const z = Math.sin(angle) * rad;
      const y = -1.1 + Math.random() * currentH;
      bubble.position.set(x, y, z);
      bubbleGroup.add(bubble);
      bubbleData.push({
        mesh: bubble,
        speed: 0.005 + Math.random() * 0.01,
        initialX: x,
        wobble: Math.random() * Math.PI * 2
      });
    }
    scene.add(bubbleGroup);

    // Floating Translucent 3D Hearts in Surrounding Atmosphere
    const heartShape = new THREE.Shape();
    const x = 0;
    const y = 0;
    heartShape.moveTo(x + 0.25, y + 0.25);
    heartShape.bezierCurveTo(x + 0.25, y + 0.25, x + 0.2, y, x, y);
    heartShape.bezierCurveTo(x - 0.3, y, x - 0.3, y + 0.35, x - 0.3, y + 0.35);
    heartShape.bezierCurveTo(x - 0.3, y + 0.55, x - 0.1, y + 0.77, x + 0.25, y + 0.95);
    heartShape.bezierCurveTo(x + 0.6, y + 0.77, x + 0.8, y + 0.55, x + 0.8, y + 0.35);
    heartShape.bezierCurveTo(x + 0.8, y + 0.35, x + 0.8, y, x + 0.5, y);
    heartShape.bezierCurveTo(x + 0.35, y, x + 0.25, y + 0.25, x + 0.25, y + 0.25);

    const extrudeSettings = {
      depth: 0.08,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.03,
      bevelThickness: 0.03
    };
    const heartGeo = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
    heartGeo.scale(0.3, 0.3, 0.3);
    heartGeo.center();

    const heartMat = new THREE.MeshPhysicalMaterial({
      color: 0xf43f5e,
      roughness: 0.2,
      transmission: 0.7,
      thickness: 0.2,
      clearcoat: 1
    });

    const floatingHearts = [];
    for (let i = 0; i < 6; i++) {
      const hMesh = new THREE.Mesh(heartGeo, heartMat);
      hMesh.position.set(
        (Math.random() - 0.5) * 4.5,
        (Math.random() - 0.5) * 3,
        (Math.random() - 0.5) * 2
      );
      hMesh.rotation.z = Math.random() * Math.PI;
      scene.add(hMesh);
      floatingHearts.push({
        mesh: hMesh,
        rotSpeed: (Math.random() - 0.5) * 0.02,
        floatSpeed: 0.003 + Math.random() * 0.005,
        offsetY: hMesh.position.y
      });
    }

    // Dynamic Parallax Mouse Interaction
    let mouseX = 0;
    let mouseY = 0;
    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / container.clientWidth - 0.5) * 2;
      mouseY = ((e.clientY - rect.top) / container.clientHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Animation Render Loop
    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Smooth camera parallax
      camera.position.x += (mouseX * 0.6 - camera.position.x) * 0.05;
      camera.position.y += (-mouseY * 0.4 + 1.2 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      // Glass rotation
      glassMesh.rotation.y = elapsedTime * 0.25;
      liquidMesh.rotation.y = elapsedTime * 0.25;

      // Bubble upward physics
      bubbleData.forEach((b) => {
        b.mesh.position.y += b.speed;
        b.wobble += 0.03;
        b.mesh.position.x = b.initialX + Math.sin(b.wobble) * 0.05;
        if (b.mesh.position.y > -1.2 + currentH) {
          b.mesh.position.y = -1.1;
        }
      });

      // Floating heart animations
      floatingHearts.forEach((h, idx) => {
        h.mesh.rotation.y += h.rotSpeed;
        h.mesh.rotation.x += h.rotSpeed;
        h.mesh.position.y = h.offsetY + Math.sin(elapsedTime * 1.5 + idx) * 0.15;
      });

      renderer.render(scene, camera);
    };

    animate();

    // Window Resize Handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      glassGeo.dispose();
      glassMat.dispose();
      baseGeo.dispose();
      liquidGeo.dispose();
      liquidMat.dispose();
      bubbleGeo.dispose();
      bubbleMat.dispose();
      heartGeo.dispose();
      heartMat.dispose();
      renderer.dispose();
    };
  }, [fillPercent]);

  return <div ref={containerRef} className={`w-full ${heightClass} relative overflow-hidden cursor-grab active:cursor-grabbing`} />;
};

export default ThreeWaterGlassCanvas;
