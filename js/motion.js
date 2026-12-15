/**
 * Kopi Pijar: Scroll-World Three.js WebGPU + WebGL2 Sculptural Motion
 *
 * Uses Three.js WebGPURenderer (automatic WebGPU with WebGL2 backend fallback).
 * Zero gradient fog/glow planes: renders crisp flat-shaded roasted-coffee facets,
 * geometric Pijar gold rings, and single-draw-call InstancedMesh golden embers
 * following a multi-waypoint scroll path over solid obsidian.
 *
 * Includes accessible pause/resume toggle and respects prefers-reduced-motion.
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
      setStatus('Mode Grafis Statis', true);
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
      45,
      global.innerWidth / Math.max(global.innerHeight, 1),
      0.1,
      60
    );
    camera.position.set(0, 0, 9.8);

    // Crisp directional + warm ambient lighting (no blurry radial gradient planes)
    const ambientLight = new THREE.AmbientLight(0xf5f2eb, 0.55);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xf2b705, 1.65);
    keyLight.position.set(5, 4, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd18b47, 0.85);
    rimLight.position.set(-5, -3, 4);
    scene.add(rimLight);

    // Sculptural flat-shaded Pijar geometric assembly
    const assembly = new THREE.Group();
    scene.add(assembly);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.7, 0.02, 12, 72),
      new THREE.MeshStandardMaterial({
        color: 0xf2b705,
        roughness: 0.45,
        metalness: 0.55,
      })
    );
    outerRing.rotation.set(0.65, 0.35, 0);
    assembly.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.014, 10, 60),
      new THREE.MeshStandardMaterial({
        color: 0xd18b47,
        roughness: 0.5,
        metalness: 0.45,
      })
    );
    innerRing.rotation.set(-0.5, 0.8, 0.3);
    assembly.add(innerRing);

    const facetSpecs = [
      { pos: [2.6, 1.1, -0.6], scale: [0.46, 0.62, 0.38], color: 0x4a2611 },
      { pos: [-3.1, -1.6, -1.8], scale: [0.36, 0.48, 0.3], color: 0x8a5222 },
      { pos: [1.5, -3.1, -1.2], scale: [0.3, 0.42, 0.26], color: 0xf2b705 },
    ];

    const facets = facetSpecs.map((spec) => {
      const mesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1, 0),
        new THREE.MeshStandardMaterial({
          color: spec.color,
          roughness: 0.55,
          metalness: 0.2,
          flatShading: true,
        })
      );
      mesh.position.set(...spec.pos);
      mesh.scale.set(...spec.scale);
      assembly.add(mesh);
      return mesh;
    });

    // Single-draw-call InstancedMesh golden embers (threejs-performance)
    const emberCount = global.innerWidth < 768 ? 56 : 112;
    const emberGeom = new THREE.OctahedronGeometry(0.032, 0);
    const emberMat = new THREE.MeshBasicMaterial({
      color: 0xf2b705,
    });
    const embers = new THREE.InstancedMesh(emberGeom, emberMat, emberCount);
    const emberSeeds = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < emberCount; i += 1) {
      const seed = {
        x: (Math.random() - 0.5) * 18,
        y: (Math.random() - 0.5) * 15,
        z: (Math.random() - 0.5) * 8 - 2.2,
        speed: 0.12 + Math.random() * 0.24,
        drift: 0.22 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        scale: 0.5 + Math.random() * 0.95,
      };
      emberSeeds.push(seed);
      dummy.position.set(seed.x, seed.y, seed.z);
      dummy.scale.setScalar(seed.scale);
      dummy.updateMatrix();
      embers.setMatrixAt(i, dummy.matrix);
    }
    embers.instanceMatrix.needsUpdate = true;
    scene.add(embers);

    let targetScroll = 0;
    let currentScroll = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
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
        targetPointerX = (event.clientX / Math.max(global.innerWidth, 1) - 0.5) * 2;
        targetPointerY = (event.clientY / Math.max(global.innerHeight, 1) - 0.5) * 2;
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
      currentScroll += (targetScroll - currentScroll) * 0.065;
      pointerX += (targetPointerX - pointerX) * 0.08;
      pointerY += (targetPointerY - pointerY) * 0.08;

      const angle = currentScroll * Math.PI * 1.55;
      assembly.position.x = Math.cos(angle) * 2.4 + pointerX * 0.35;
      assembly.position.y = 0.75 - currentScroll * 2.25 - pointerY * 0.24;
      assembly.position.z = -1.4 - Math.sin(currentScroll * Math.PI) * 1.8;

      outerRing.rotation.x = 0.65 + elapsed * 0.12 + currentScroll * 1.4;
      outerRing.rotation.y = 0.35 + elapsed * 0.16 + currentScroll * 1.75;
      innerRing.rotation.x = -0.5 - elapsed * 0.14 - currentScroll * 1.2;
      innerRing.rotation.z = 0.3 + elapsed * 0.1;

      facets.forEach((mesh, idx) => {
        mesh.rotation.x = elapsed * (0.16 + idx * 0.05) + currentScroll * 1.5;
        mesh.rotation.y = elapsed * (0.2 - idx * 0.04);
      });

      for (let i = 0; i < emberCount; i += 1) {
        const s = emberSeeds[i];
        const wrappedY = ((s.y + elapsed * s.speed + currentScroll * 4.0 + 7.5) % 15) - 7.5;
        dummy.position.set(
          s.x + Math.sin(elapsed * s.drift + s.phase) * 0.3,
          wrappedY,
          s.z
        );
        dummy.rotation.set(elapsed * 0.35 + s.phase, elapsed * 0.45, 0);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        embers.setMatrixAt(i, dummy.matrix);
      }
      embers.instanceMatrix.needsUpdate = true;

      camera.position.x = Math.sin(currentScroll * Math.PI) * 0.4 + pointerX * 0.25;
      camera.position.y = -currentScroll * 0.9 - pointerY * 0.16;
      camera.position.z = 9.8 - Math.sin(currentScroll * Math.PI) * 0.65;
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
