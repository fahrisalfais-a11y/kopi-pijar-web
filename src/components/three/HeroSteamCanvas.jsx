import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../lib/physics';
import { DUSK_HEX, getSafeDpr, isWebGLAvailable } from '../../lib/three-utils';

const PARTICLE_COUNT = 150;

export default function HeroSteamCanvas({ paused = false }) {
  const hostRef = useRef(null);
  const pausedRef = useRef(paused);
  const syncLoopRef = useRef(null);

  useEffect(() => {
    pausedRef.current = paused;
    syncLoopRef.current?.();
  }, [paused]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || prefersReducedMotion() || !isWebGLAvailable()) return undefined;

    let disposed = false;
    let rafId = 0;
    let renderer = null;
    let geometry = null;
    let material = null;
    let observer = null;
    let resizeObserver = null;
    let inView = true;
    let pointerX = 0;
    let targetPointerX = 0;

    const cleanupDom = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      syncLoopRef.current?.();
    };

    const onPointerMove = (event) => {
      if (event.pointerType === 'touch') return;
      targetPointerX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    };

    import('three').then((THREE) => {
      if (disposed || !hostRef.current) return;

      const width = host.clientWidth || window.innerWidth;
      const height = host.clientHeight || 560;

      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: false,
          powerPreference: 'low-power',
        });
      } catch {
        return;
      }

      renderer.setPixelRatio(getSafeDpr());
      renderer.setSize(width, height, false);
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.className = 'block h-full w-full';
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / Math.max(height, 1), 0.1, 30);
      camera.position.set(0, 0, 7.5);

      const positions = new Float32Array(PARTICLE_COUNT * 3);
      const seeds = new Float32Array(PARTICLE_COUNT);
      const scales = new Float32Array(PARTICLE_COUNT);
      const colors = new Float32Array(PARTICLE_COUNT * 3);

      const primaryTint = new THREE.Color(DUSK_HEX.pijar);
      const brightTint = new THREE.Color(DUSK_HEX.ink);
      const tempColor = new THREE.Color();

      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const i3 = i * 3;
        // Cluster mostly behind the right-side product preview while letting sparse motes drift across Hero
        const clusterRight = i < PARTICLE_COUNT * 0.72;
        positions[i3] = clusterRight
          ? 0.6 + Math.random() * 4.0
          : (Math.random() - 0.5) * 9.5;
        positions[i3 + 1] = (Math.random() - 0.5) * 5.6;
        positions[i3 + 2] = (Math.random() - 0.5) * 2.2;

        seeds[i] = Math.random() * Math.PI * 2;
        scales[i] = 0.7 + Math.random() * 1.4;

        tempColor.copy(i % 5 === 0 ? brightTint : primaryTint);
        colors[i3] = tempColor.r;
        colors[i3 + 1] = tempColor.g;
        colors[i3 + 2] = tempColor.b;
      }

      geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
      geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        uniforms: {
          uTime: { value: 0 },
          uPointerX: { value: 0 },
          uPixelRatio: { value: getSafeDpr() },
        },
        vertexShader: `
          attribute float aSeed;
          attribute float aScale;
          varying vec3 vColor;
          varying float vAlpha;
          uniform float uTime;
          uniform float uPointerX;
          uniform float uPixelRatio;

          void main() {
            vColor = color;
            float cycle = fract((position.y + 2.8) / 5.6 + uTime * (0.045 + mod(aSeed, 0.03)));
            float yPos = -2.8 + cycle * 5.6;
            float sway = sin(uTime * 0.7 + aSeed + cycle * 4.5) * 0.18;
            float xPos = position.x + sway + uPointerX * (0.14 + position.z * 0.04);

            // Fade softly near bottom spawn and top dissipation
            float edgeFade = smoothstep(0.0, 0.18, cycle) * (1.0 - smoothstep(0.75, 1.0, cycle));
            vAlpha = edgeFade * 0.34;

            vec4 mvPosition = modelViewMatrix * vec4(xPos, yPos, position.z, 1.0);
            gl_PointSize = (3.5 * aScale * uPixelRatio) * (7.5 / max(-mvPosition.z, 1.0));
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            float alpha = vAlpha * smoothstep(0.5, 0.25, d);
            gl_FragColor = vec4(vColor, alpha);
          }
        `,
      });

      const points = new THREE.Points(geometry, material);
      scene.add(points);

      let lastTime = performance.now();
      let elapsed = 0;

      const tick = (now) => {
        if (disposed || pausedRef.current || !inView || document.hidden) {
          rafId = 0;
          return;
        }
        const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        elapsed += dt;
        pointerX += (targetPointerX - pointerX) * Math.min(1, dt * 4);

        material.uniforms.uTime.value = elapsed;
        material.uniforms.uPointerX.value = pointerX;
        renderer.render(scene, camera);

        rafId = window.requestAnimationFrame(tick);
      };

      const syncLoop = () => {
        if (disposed) return;
        const shouldRun = !pausedRef.current && inView && !document.hidden;
        if (shouldRun && !rafId) {
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(tick);
        } else if (!shouldRun && rafId) {
          cleanupDom();
        }
      };

      syncLoopRef.current = syncLoop;

      observer = new IntersectionObserver(
        (entries) => {
          inView = Boolean(entries[0]?.isIntersecting);
          syncLoop();
        },
        { threshold: 0.05 }
      );
      observer.observe(host);

      resizeObserver = new ResizeObserver(() => {
        if (!hostRef.current || !renderer) return;
        const w = hostRef.current.clientWidth;
        const h = hostRef.current.clientHeight;
        if (!w || !h) return;
        const nextDpr = getSafeDpr();
        renderer.setPixelRatio(nextDpr);
        renderer.setSize(w, h, false);
        material.uniforms.uPixelRatio.value = nextDpr;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (!rafId && !pausedRef.current && inView) {
          renderer.render(scene, camera);
        }
      });
      resizeObserver.observe(host);

      document.addEventListener('visibilitychange', onVisibilityChange);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      syncLoop();
    });

    return () => {
      disposed = true;
      syncLoopRef.current = null;
      cleanupDom();
      observer?.disconnect();
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onPointerMove);
      geometry?.dispose();
      material?.dispose();
      if (renderer) {
        if (renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
        renderer.dispose();
      }
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    />
  );
}
