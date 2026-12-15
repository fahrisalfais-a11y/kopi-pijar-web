/**
 * Kopi Pijar: Scroll-Responsive Three.js Graphic Motion
 *
 * Uses Three.js WebGPURenderer (automatic WebGPU with WebGL2 backend fallback).
 * Creates lightweight floating warm "Pijar Embers" & sculptural roasted-gold
 * geometry that tracks scroll progress smoothly from Hero to Footer.
 * Includes an accessible pause/resume toggle and respects prefers-reduced-motion.
 */
(function initMotion(global) {
  'use strict';

  const statusEl = () => document.getElementById('renderer-status-text');
  const toggleBtn = () => document.getElementById('motion-toggle');

  function setStatus(label, disabled) {
    const el = statusEl();
    if (el) el.textContent = label;
    const btn = toggleBtn();
    if (btn && typeof disabled === 'boolean') {
      btn.disabled = disabled;
    }
  }

  async function bootScene(THREE) {
    const canvas = document.getElementById('pijar-canvas');
    if (!canvas || !THREE) {
      setStatus('Mode Grafis Statis');
      return;
    }

    const reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) {
      canvas.style.display = 'none';
      setStatus('Reduced Motion (Statis)', true);
      return;
    }

    let renderer = null;
    let backendLabel = 'Three.js · WebGL Fallback';
    const rendererOpts = {
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    };

    try {
      const RendererCtor =
        typeof THREE.WebGPURenderer === 'function'
          ? THREE.WebGPURenderer
          : typeof THREE.WebGLRenderer === 'function'
            ? THREE.WebGLRenderer
            : null;

      if (!RendererCtor) {
        setStatus('Mode Grafis Statis', true);
        return;
      }

      renderer = new RendererCtor(rendererOpts);
      renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 1.75));
      renderer.setSize(global.innerWidth, global.innerHeight, false);

      if (typeof renderer.init === 'function') {
        await renderer.init();
        const isWebGPU = Boolean(
          renderer.backend && renderer.backend.isWebGPUBackend
        );
        backendLabel = isWebGPU ? 'Three.js · WebGPU' : 'Three.js · WebGL2 Fallback';
      }
    } catch (_) {
      canvas.style.display = 'none';
      setStatus('Mode Grafis Statis', true);
      return;
    }

    setStatus(`${backendLabel} · Jeda`, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      48,
      global.innerWidth / Math.max(global.innerHeight, 1),
      0.1,
      60
    );
    camera.position.set(0, 0, 9.5);

    // Warm nocturnal lighting
    const ambientLight = new THREE.AmbientLight(0xf6e7d2, 0.7);
    scene.add(ambientLight);

    const keyLight = new THREE.PointLight(0xf2b705, 16, 26);
    keyLight.position.set(4.5, 3.2, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xd18b47, 10, 22);
    rimLight.position.set(-5.0, -3.5, 4.0);
    scene.add(rimLight);

    // Sculptural Pijar assembly (subtle wireframe halo + faceted espresso-gold orbs)
    const assembly = new THREE.Group();
    scene.add(assembly);

    const goldRingMat = new THREE.MeshStandardMaterial({
      color: 0xf2b705,
      emissive: 0x6b4300,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.72,
      transparent: true,
      opacity: 0.32,
    });

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.025, 14, 72),
      goldRingMat
    );
    outerRing.rotation.set(0.65, 0.35, 0);
    assembly.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.018, 12, 64),
      new THREE.MeshStandardMaterial({
        color: 0xd18b47,
        emissive: 0x4a260a,
        emissiveIntensity: 0.35,
        roughness: 0.4,
        metalness: 0.6,
        transparent: true,
        opacity: 0.28,
      })
    );
    innerRing.rotation.set(-0.5, 0.8, 0.3);
    assembly.add(innerRing);

    // Three low-poly roasted coffee-bean inspired orbs drifting softly
    const orbSpecs = [
      { pos: [2.5, 1.1, -0.6], scale: [0.55, 0.72, 0.44], color: 0x5c2f11, emissive: 0x2e1505 },
      { pos: [-3.1, -1.6, -1.8], scale: [0.42, 0.56, 0.34], color: 0xd18b47, emissive: 0x522e0c },
      { pos: [1.6, -3.1, -1.2], scale: [0.36, 0.48, 0.3], color: 0xf2b705, emissive: 0x634500 },
    ];

    const orbs = orbSpecs.map((spec) => {
      const mesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1, 1),
        new THREE.MeshStandardMaterial({
          color: spec.color,
          emissive: spec.emissive,
          emissiveIntensity: 0.4,
          roughness: 0.42,
          metalness: 0.35,
          flatShading: true,
          transparent: true,
          opacity: 0.55,
        })
      );
      mesh.position.set(...spec.pos);
      mesh.scale.set(...spec.scale);
      assembly.add(mesh);
      return mesh;
    });

    // Lightweight Pijar Ember particles
    const particleCount = global.innerWidth < 768 ? 70 : 140;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
    }

    const emberGeometry = new THREE.BufferGeometry();
    emberGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const emberMaterial = new THREE.PointsMaterial({
      color: 0xf2b705,
      size: 0.055,
      transparent: true,
      opacity: 0.52,
      sizeAttenuation: true,
      depthWrite: false,
    });

    const embers = new THREE.Points(emberGeometry, emberMaterial);
    scene.add(embers);

    // Smooth scroll, pointer, and pause state tracking
    let targetScroll = 0;
    let currentScroll = 0;
    let pointerX = 0;
    let pointerY = 0;
    let isHidden = document.visibilityState === 'hidden';
    let isPaused = false;

    const btn = toggleBtn();
    if (btn) {
      btn.addEventListener('click', () => {
        isPaused = !isPaused;
        btn.setAttribute('aria-pressed', String(isPaused));
        setStatus(
          isPaused ? 'Grafis Dijeda · Lanjutkan' : `${backendLabel} · Jeda`,
          false
        );
      });
    }

    function updateScrollTarget() {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - global.innerHeight,
        1
      );
      targetScroll = Math.min(1, Math.max(0, global.scrollY / maxScroll));
    }

    function onResize() {
      const w = global.innerWidth;
      const h = Math.max(global.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      updateScrollTarget();
    }

    global.addEventListener('scroll', updateScrollTarget, { passive: true });
    global.addEventListener('resize', onResize, { passive: true });
    global.addEventListener(
      'pointermove',
      (event) => {
        pointerX = (event.clientX / Math.max(global.innerWidth, 1) - 0.5) * 2;
        pointerY = (event.clientY / Math.max(global.innerHeight, 1) - 0.5) * 2;
      },
      { passive: true }
    );

    document.addEventListener('visibilitychange', () => {
      isHidden = document.visibilityState === 'hidden';
    });

    reducedMotion.addEventListener('change', (event) => {
      if (event.matches) {
        renderer.setAnimationLoop(null);
        canvas.style.display = 'none';
        setStatus('Reduced Motion (Statis)', true);
      }
    });

    updateScrollTarget();

    const startTime = performance.now();

    function renderFrame() {
      if (isHidden || isPaused) return;

      const elapsed = (performance.now() - startTime) * 0.001;
      currentScroll += (targetScroll - currentScroll) * 0.07;

      // Scroll choreography from Hero (0) through Content (0.5) to Footer (1)
      const scrollAngle = currentScroll * Math.PI * 1.45;
      assembly.position.x = Math.cos(scrollAngle) * 2.1 + pointerX * 0.35;
      assembly.position.y = 0.75 - currentScroll * 2.1 - pointerY * 0.25;
      assembly.position.z = -1.2 - Math.sin(currentScroll * Math.PI) * 1.6;

      outerRing.rotation.x = 0.65 + elapsed * 0.14 + currentScroll * 1.2;
      outerRing.rotation.y = 0.35 + elapsed * 0.18 + currentScroll * 1.6;
      innerRing.rotation.x = -0.5 - elapsed * 0.16 - currentScroll * 1.1;
      innerRing.rotation.z = 0.3 + elapsed * 0.12;

      orbs.forEach((orb, idx) => {
        orb.rotation.x = elapsed * (0.2 + idx * 0.06) + currentScroll * 1.5;
        orb.rotation.y = elapsed * (0.24 - idx * 0.04);
      });

      embers.rotation.y = elapsed * 0.025 + currentScroll * 0.55;
      embers.position.y = currentScroll * 2.4;

      camera.position.x = pointerX * 0.28;
      camera.position.y = -currentScroll * 0.9 - pointerY * 0.18;
      camera.lookAt(0, -currentScroll * 0.6, -1);

      renderer.render(scene, camera);
    }

    renderer.setAnimationLoop(renderFrame);
  }

  function handleStaticFallback() {
    const canvas = document.getElementById('pijar-canvas');
    if (canvas) canvas.style.display = 'none';
    setStatus('Mode Grafis Statis', true);
  }

  if (global.__pijarThreeFailed) {
    handleStaticFallback();
  } else if (global.THREE) {
    bootScene(global.THREE);
  } else {
    global.addEventListener(
      'pijar:three-ready',
      (event) => bootScene(event.detail || global.THREE),
      { once: true }
    );
    global.addEventListener('pijar:three-error', handleStaticFallback, { once: true });
  }
})(window);
