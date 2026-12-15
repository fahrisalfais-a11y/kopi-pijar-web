/**
 * Kopi Pijar: Scroll-World Three.js WebGPU + TSL Ember Motion
 *
 * Uses Three.js WebGPURenderer (automatic WebGPU with WebGL2 backend fallback)
 * and native TSL (Three.js Shading Language) nodes for:
 *   1. Procedural Ember Smoke & Cursor Light-Leak backdrop (WGSL & GLSL portable)
 *   2. Single-draw-call InstancedMesh golden embers (per threejs-performance)
 *   3. Multi-waypoint scroll-driven camera & sculptural Pijar halo rings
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

  function createTSLEmberBackdrop(THREE, uScroll, uPointer) {
    const TSL = THREE.TSL;
    if (!TSL || typeof THREE.MeshBasicNodeMaterial !== 'function') {
      return null;
    }

    const {
      color,
      float,
      mix,
      uv,
      time,
      smoothstep,
      length,
      vec2,
      vec3,
      mx_fractal_noise_float,
    } = TSL;

    const st = uv();
    const tSlow = time.mul(0.085);

    // Dual-layer fractal smoke wisps drifting upward with scroll depth
    const p1 = vec3(st.x.mul(2.4), st.y.mul(2.1).sub(tSlow).add(uScroll.mul(1.15)), tSlow.mul(0.55));
    const n1 = mx_fractal_noise_float(p1, 3, 2.0, 0.5).mul(0.5).add(0.5);

    const p2 = vec3(
      st.x.mul(4.2).add(n1.mul(0.45)),
      st.y.mul(3.6).sub(tSlow.mul(1.4)).add(uScroll.mul(0.65)),
      tSlow.mul(0.35).add(3.1)
    );
    const n2 = mx_fractal_noise_float(p2, 2, 2.0, 0.5).mul(0.5).add(0.5);

    const smoke = smoothstep(float(0.32), float(0.88), n1.mul(0.62).add(n2.mul(0.38)));

    // Grainy cursor light-leak halo (warm Pijar gold gathering softly under pointer)
    const pointerUv = vec2(uPointer.x.mul(0.5).add(0.5), uPointer.y.mul(-0.5).add(0.5));
    const distToPointer = length(st.sub(pointerUv).mul(vec2(1.35, 1.0)));
    const leak = smoothstep(float(0.62), float(0.0), distToPointer).mul(0.34);

    // Subtle horizon ember glow intensifying smoothly near hero & footer
    const edgeGlow = smoothstep(float(0.92), float(0.05), st.y).mul(0.22);

    const voidCol = color(0x08090a);
    const roastCol = color(0x281308);
    const caramelCol = color(0x9a5520);
    const pijarCol = color(0xf2b705);

    const baseMix = mix(voidCol, roastCol, smoke.mul(0.75).add(edgeGlow));
    const withCaramel = mix(baseMix, caramelCol, smoke.mul(n2).mul(0.42));
    const finalColor = mix(withCaramel, pijarCol, leak.mul(n1.mul(0.55).add(0.45)));

    const mat = new THREE.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
    });
    mat.colorNode = finalColor;
    mat.opacityNode = float(0.52).add(smoke.mul(0.22)).add(leak.mul(0.35)).clamp(0.0, 0.85);

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 16, 1, 1), mat);
    mesh.position.set(0, 0, -9.5);
    return mesh;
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
        backendLabel = isWebGPU ? 'Three.js · WebGPU TSL' : 'Three.js · WebGL2 TSL';
      }
    } catch (_) {
      canvas.style.display = 'none';
      setStatus('Mode Grafis Statis', true);
      return;
    }

    setStatus(`${backendLabel} · Jeda`, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      global.innerWidth / Math.max(global.innerHeight, 1),
      0.1,
      60
    );
    camera.position.set(0, 0, 9.6);

    // TSL Uniforms for GPU-driven scroll & pointer response
    const TSL = THREE.TSL;
    const uScroll = TSL && TSL.uniform ? TSL.uniform(0) : null;
    const uPointer = TSL && TSL.uniform ? TSL.uniform(new THREE.Vector2(0, 0)) : null;

    // 1. Procedural TSL Ember Smoke + Cursor Light-Leak Plane
    if (uScroll && uPointer) {
      try {
        const backdrop = createTSLEmberBackdrop(THREE, uScroll, uPointer);
        if (backdrop) scene.add(backdrop);
      } catch (_) {
        // Fallback gracefully to CSS ambient backdrop if TSL backdrop fails
      }
    }

    // 2. Warm nocturnal studio lights
    const ambientLight = new THREE.AmbientLight(0xf6e7d2, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.PointLight(0xf2b705, 18, 28);
    keyLight.position.set(4.5, 3.0, 5.8);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xd18b47, 11, 24);
    rimLight.position.set(-5.2, -3.4, 4.2);
    scene.add(rimLight);

    // 3. Sculptural Pijar Halo Assembly (scroll-world focal anchor)
    const assembly = new THREE.Group();
    scene.add(assembly);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.75, 0.022, 14, 80),
      new THREE.MeshStandardMaterial({
        color: 0xf2b705,
        emissive: 0x6b4300,
        emissiveIntensity: 0.48,
        roughness: 0.32,
        metalness: 0.78,
        transparent: true,
        opacity: 0.34,
      })
    );
    outerRing.rotation.set(0.65, 0.35, 0);
    assembly.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.016, 12, 68),
      new THREE.MeshStandardMaterial({
        color: 0xd18b47,
        emissive: 0x4a260a,
        emissiveIntensity: 0.36,
        roughness: 0.38,
        metalness: 0.65,
        transparent: true,
        opacity: 0.28,
      })
    );
    innerRing.rotation.set(-0.5, 0.8, 0.3);
    assembly.add(innerRing);

    const orbSpecs = [
      { pos: [2.6, 1.15, -0.5], scale: [0.52, 0.7, 0.42], color: 0x5c2f11, emissive: 0x2e1505 },
      { pos: [-3.2, -1.65, -1.7], scale: [0.4, 0.54, 0.32], color: 0xd18b47, emissive: 0x522e0c },
      { pos: [1.55, -3.15, -1.1], scale: [0.34, 0.46, 0.28], color: 0xf2b705, emissive: 0x634500 },
    ];

    const orbs = orbSpecs.map((spec) => {
      const mesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1, 1),
        new THREE.MeshStandardMaterial({
          color: spec.color,
          emissive: spec.emissive,
          emissiveIntensity: 0.42,
          roughness: 0.4,
          metalness: 0.38,
          flatShading: true,
          transparent: true,
          opacity: 0.52,
        })
      );
      mesh.position.set(...spec.pos);
      mesh.scale.set(...spec.scale);
      assembly.add(mesh);
      return mesh;
    });

    // 4. Single-Draw-Call InstancedMesh Golden Embers (threejs-performance pattern)
    const emberCount = global.innerWidth < 768 ? 64 : 132;
    const emberGeom = new THREE.OctahedronGeometry(0.036, 0);
    const emberMat = new THREE.MeshBasicMaterial({
      color: 0xf2b705,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const embers = new THREE.InstancedMesh(emberGeom, emberMat, emberCount);
    const emberSeeds = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < emberCount; i += 1) {
      const seed = {
        x: (Math.random() - 0.5) * 18,
        y: (Math.random() - 0.5) * 15,
        z: (Math.random() - 0.5) * 8 - 1.8,
        speed: 0.14 + Math.random() * 0.28,
        drift: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        scale: 0.55 + Math.random() * 1.15,
      };
      emberSeeds.push(seed);
      dummy.position.set(seed.x, seed.y, seed.z);
      dummy.scale.setScalar(seed.scale);
      dummy.updateMatrix();
      embers.setMatrixAt(i, dummy.matrix);
    }
    embers.instanceMatrix.needsUpdate = true;
    scene.add(embers);

    // Smooth scroll-world, pointer, and pause state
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

      if (uScroll) uScroll.value = currentScroll;
      if (uPointer) uPointer.value.set(pointerX, pointerY);

      // Scroll-world choreography: Hero (0) -> Menu Rail (0.2) -> 13-Meja Deck (0.45) -> Catalog (0.72) -> Footer (1)
      const angle = currentScroll * Math.PI * 1.6;
      assembly.position.x = Math.cos(angle) * 2.35 + pointerX * 0.4;
      assembly.position.y = 0.8 - currentScroll * 2.35 - pointerY * 0.28;
      assembly.position.z = -1.1 - Math.sin(currentScroll * Math.PI) * 1.9;

      outerRing.rotation.x = 0.65 + elapsed * 0.13 + currentScroll * 1.45;
      outerRing.rotation.y = 0.35 + elapsed * 0.17 + currentScroll * 1.8;
      innerRing.rotation.x = -0.5 - elapsed * 0.15 - currentScroll * 1.25;
      innerRing.rotation.z = 0.3 + elapsed * 0.11;

      orbs.forEach((orb, idx) => {
        orb.rotation.x = elapsed * (0.18 + idx * 0.05) + currentScroll * 1.6;
        orb.rotation.y = elapsed * (0.22 - idx * 0.04);
      });

      // Animate instanced embers gently upward with scroll parallax
      for (let i = 0; i < emberCount; i += 1) {
        const s = emberSeeds[i];
        const wrappedY = ((s.y + elapsed * s.speed + currentScroll * 4.2 + 7.5) % 15) - 7.5;
        dummy.position.set(
          s.x + Math.sin(elapsed * s.drift + s.phase) * 0.35,
          wrappedY,
          s.z
        );
        dummy.rotation.set(elapsed * 0.4 + s.phase, elapsed * 0.5, 0);
        const pulse = s.scale * (0.78 + Math.sin(elapsed * 1.4 + s.phase) * 0.22);
        dummy.scale.setScalar(pulse);
        dummy.updateMatrix();
        embers.setMatrixAt(i, dummy.matrix);
      }
      embers.instanceMatrix.needsUpdate = true;

      camera.position.x = Math.sin(currentScroll * Math.PI) * 0.45 + pointerX * 0.3;
      camera.position.y = -currentScroll * 0.95 - pointerY * 0.18;
      camera.position.z = 9.6 - Math.sin(currentScroll * Math.PI) * 0.7;
      camera.lookAt(0, -currentScroll * 0.65, -1);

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
