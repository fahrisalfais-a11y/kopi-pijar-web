import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../lib/physics';
import {
  DUSK_HEX,
  disposeObject3D,
  getSafeDpr,
  isWebGLAvailable,
} from '../../lib/three-utils';

export default function HeroCup3D({ temp = 'ice', onFallbackPhoto }) {
  const hostRef = useRef(null);
  const tempRef = useRef(temp);
  const updateTempVisualRef = useRef(null);
  const [supported, setSupported] = useState(() => isWebGLAvailable());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    tempRef.current = temp;
    updateTempVisualRef.current?.(temp);
  }, [temp]);

  useEffect(() => {
    if (!supported || !hostRef.current) return undefined;

    const host = hostRef.current;
    const reduced = prefersReducedMotion();
    let disposed = false;
    let rafId = 0;
    let renderer = null;
    let scene = null;
    let resizeObserver = null;
    let removePointerEvents = null;

    const pointerState = {
      active: false,
      locked: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      velY: 0,
      velX: 0,
    };

    import('three').then((THREE) => {
      if (disposed || !hostRef.current) return;

      const width = host.clientWidth || 420;
      const height = host.clientHeight || 315;

      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: 'low-power',
        });
      } catch {
        setSupported(false);
        return;
      }

      renderer.setPixelRatio(getSafeDpr());
      renderer.setSize(width, height, false);
      renderer.domElement.className = 'block h-full w-full touch-pan-y cursor-grab active:cursor-grabbing';
      host.appendChild(renderer.domElement);

      scene = new THREE.Scene();
      scene.background = new THREE.Color(DUSK_HEX.void);

      const camera = new THREE.PerspectiveCamera(34, width / Math.max(height, 1), 0.1, 40);
      camera.position.set(0, 1.35, 5.1);
      camera.lookAt(0, 0.15, 0);

      // Clean Dusk 3-point lighting without heavy shadow maps
      const hemi = new THREE.HemisphereLight(DUSK_HEX.ink, DUSK_HEX.card, 1.35);
      const keyLight = new THREE.DirectionalLight(DUSK_HEX.ink, 1.45);
      keyLight.position.set(3.2, 4.5, 3.8);
      const rimLight = new THREE.DirectionalLight(DUSK_HEX.pijar, 0.9);
      rimLight.position.set(-3.6, 2.2, -3.2);
      scene.add(hemi, keyLight, rimLight);

      const cupGroup = new THREE.Group();
      cupGroup.rotation.x = 0.08;
      cupGroup.rotation.y = 0.45;
      scene.add(cupGroup);

      // Coaster disk + Dusk accent rim
      const coaster = new THREE.Mesh(
        new THREE.CylinderGeometry(1.02, 1.08, 0.1, 32),
        new THREE.MeshStandardMaterial({
          color: DUSK_HEX.card,
          roughness: 0.85,
          metalness: 0.08,
        })
      );
      coaster.position.y = -1.04;
      const coasterRim = new THREE.Mesh(
        new THREE.TorusGeometry(1.03, 0.024, 10, 48),
        new THREE.MeshStandardMaterial({
          color: DUSK_HEX.pijar,
          roughness: 0.55,
          metalness: 0.25,
        })
      );
      coasterRim.rotation.x = Math.PI / 2;
      coasterRim.position.y = -0.99;
      cupGroup.add(coaster, coasterRim);

      // Outer cup profile via LatheGeometry
      const latheProfile = [
        new THREE.Vector2(0.0, -0.94),
        new THREE.Vector2(0.62, -0.94),
        new THREE.Vector2(0.66, -0.9),
        new THREE.Vector2(0.84, 0.78),
        new THREE.Vector2(0.87, 0.84),
        new THREE.Vector2(0.81, 0.84),
        new THREE.Vector2(0.76, 0.72),
        new THREE.Vector2(0.58, -0.84),
        new THREE.Vector2(0.0, -0.84),
      ];
      const cupGeo = new THREE.LatheGeometry(latheProfile, 36);
      const iceOuterMat = new THREE.MeshStandardMaterial({
        color: DUSK_HEX.iceTint,
        roughness: 0.22,
        metalness: 0.05,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      const hotOuterMat = new THREE.MeshStandardMaterial({
        color: DUSK_HEX.cardAccent,
        roughness: 0.68,
        metalness: 0.08,
      });

      const cupShell = new THREE.Mesh(cupGeo, iceOuterMat);
      cupGroup.add(cupShell);

      // Shared layered Kopi Susu Gula Aren core inside the cup
      const arenLayer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.61, 0.56, 0.26, 28),
        new THREE.MeshStandardMaterial({
          color: 0x3b2116,
          roughness: 0.5,
        })
      );
      arenLayer.position.y = -0.68;

      const coffeeLayer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.73, 0.61, 1.02, 28),
        new THREE.MeshStandardMaterial({
          color: 0x9c826d,
          roughness: 0.45,
        })
      );
      coffeeLayer.position.y = -0.04;

      const foamLayer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.745, 0.73, 0.14, 28),
        new THREE.MeshStandardMaterial({
          color: DUSK_HEX.milkCream,
          roughness: 0.72,
        })
      );
      foamLayer.position.y = 0.54;

      cupGroup.add(arenLayer, coffeeLayer, foamLayer);

      // ICE assembly: 7 instanced ice cubes + matte slate straw
      const iceAssembly = new THREE.Group();
      const iceGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
      const iceMat = new THREE.MeshStandardMaterial({
        color: DUSK_HEX.ink,
        roughness: 0.18,
        metalness: 0.04,
        transparent: true,
        opacity: 0.74,
      });
      const iceCubes = new THREE.InstancedMesh(iceGeo, iceMat, 7);
      const cubeDummy = new THREE.Object3D();
      const cubeOffsets = [
        [-0.24, 0.57, 0.18, 0.3],
        [0.18, 0.58, 0.22, 1.1],
        [0.02, 0.62, -0.22, 0.7],
        [-0.28, 0.56, -0.15, 1.6],
        [0.32, 0.55, -0.06, 0.9],
        [-0.04, 0.53, 0.3, 2.0],
        [0.12, 0.63, 0.02, 0.4],
      ];
      cubeOffsets.forEach(([x, y, z, rot], idx) => {
        cubeDummy.position.set(x, y, z);
        cubeDummy.rotation.set(rot * 0.5, rot, rot * 0.3);
        cubeDummy.updateMatrix();
        iceCubes.setMatrixAt(idx, cubeDummy.matrix);
      });
      iceCubes.instanceMatrix.needsUpdate = true;

      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.038, 2.15, 14),
        new THREE.MeshStandardMaterial({
          color: DUSK_HEX.pijar,
          roughness: 0.35,
          metalness: 0.18,
        })
      );
      straw.position.set(0.22, 0.38, -0.06);
      straw.rotation.z = -0.18;
      iceAssembly.add(iceCubes, straw);
      cupGroup.add(iceAssembly);

      // HOT assembly: ceramic handle + rising hot steam points
      const hotAssembly = new THREE.Group();
      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.38, 0.068, 12, 24, Math.PI),
        hotOuterMat
      );
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(0.75, 0.02, 0);
      hotAssembly.add(handle);

      const steamCount = 36;
      const steamPos = new Float32Array(steamCount * 3);
      const steamPhases = new Float32Array(steamCount);
      for (let i = 0; i < steamCount; i += 1) {
        const angle = (i / steamCount) * Math.PI * 2;
        const radius = 0.1 + (i % 3) * 0.14;
        steamPos[i * 3] = Math.cos(angle) * radius;
        steamPos[i * 3 + 1] = 0.72 + (i / steamCount) * 0.95;
        steamPos[i * 3 + 2] = Math.sin(angle) * radius;
        steamPhases[i] = Math.random() * Math.PI * 2;
      }
      const steamGeo = new THREE.BufferGeometry();
      steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
      const steamMat = new THREE.PointsMaterial({
        color: DUSK_HEX.ink,
        size: 0.075,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const steamPoints = new THREE.Points(steamGeo, steamMat);
      hotAssembly.add(steamPoints);
      cupGroup.add(hotAssembly);

      const renderScene = () => {
        if (!disposed && renderer && scene) {
          renderer.render(scene, camera);
        }
      };

      const applyTempVisual = (mode) => {
        const isIce = mode !== 'hot';
        cupShell.material = isIce ? iceOuterMat : hotOuterMat;
        iceAssembly.visible = isIce;
        hotAssembly.visible = !isIce;
        foamLayer.visible = true;
        renderScene();
      };

      updateTempVisualRef.current = applyTempVisual;
      applyTempVisual(tempRef.current);

      let lastTime = performance.now();
      let elapsed = 0;

      const animate = (now) => {
        if (disposed) return;
        const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        elapsed += dt;

        if (!pointerState.active) {
          cupGroup.rotation.y += pointerState.velY;
          cupGroup.rotation.x = Math.max(-0.25, Math.min(0.32, cupGroup.rotation.x + pointerState.velX));
          pointerState.velY *= 0.93;
          pointerState.velX *= 0.9;

          if (!reduced && Math.abs(pointerState.velY) < 0.004) {
            cupGroup.rotation.y += dt * 0.28;
          }
        }

        if (iceAssembly.visible && !reduced) {
          iceAssembly.position.y = Math.sin(elapsed * 1.8) * 0.014;
        }
        if (hotAssembly.visible && !reduced) {
          const arr = steamGeo.attributes.position.array;
          for (let i = 0; i < steamCount; i += 1) {
            const idx = i * 3;
            arr[idx + 1] += dt * 0.34;
            arr[idx] += Math.sin(elapsed * 2 + steamPhases[i]) * dt * 0.09;
            if (arr[idx + 1] > 1.75) {
              const angle = steamPhases[i];
              const radius = 0.08 + (i % 4) * 0.11;
              arr[idx] = Math.cos(angle) * radius;
              arr[idx + 1] = 0.72;
              arr[idx + 2] = Math.sin(angle) * radius;
            }
          }
          steamGeo.attributes.position.needsUpdate = true;
        }

        renderScene();

        const stillMoving =
          !reduced || pointerState.active || Math.abs(pointerState.velY) > 0.0005 || Math.abs(pointerState.velX) > 0.0005;
        if (stillMoving) {
          rafId = window.requestAnimationFrame(animate);
        } else {
          rafId = 0;
        }
      };

      const startLoop = () => {
        if (!disposed && !rafId) {
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(animate);
        }
      };

      const canvas = renderer.domElement;

      const onPointerDown = (event) => {
        if (event.button !== 0) return;
        pointerState.active = true;
        pointerState.locked = false;
        pointerState.pointerId = event.pointerId;
        pointerState.startX = event.clientX;
        pointerState.startY = event.clientY;
        pointerState.lastX = event.clientX;
        pointerState.lastY = event.clientY;
        pointerState.velX = 0;
        pointerState.velY = 0;
        startLoop();
      };

      const onPointerMove = (event) => {
        if (!pointerState.active || event.pointerId !== pointerState.pointerId) return;
        const dxTotal = event.clientX - pointerState.startX;
        const dyTotal = event.clientY - pointerState.startY;
        if (!pointerState.locked) {
          if (Math.abs(dxTotal) < 6 && Math.abs(dyTotal) < 6) return;
          if (Math.abs(dyTotal) > Math.abs(dxTotal)) {
            pointerState.active = false;
            return;
          }
          pointerState.locked = true;
          canvas.setPointerCapture?.(event.pointerId);
        }

        const dx = event.clientX - pointerState.lastX;
        const dy = event.clientY - pointerState.lastY;
        pointerState.lastX = event.clientX;
        pointerState.lastY = event.clientY;

        const rotY = dx * 0.012;
        const rotX = dy * 0.006;
        cupGroup.rotation.y += rotY;
        cupGroup.rotation.x = Math.max(-0.25, Math.min(0.32, cupGroup.rotation.x + rotX));
        pointerState.velY = rotY;
        pointerState.velX = rotX;
        renderScene();
      };

      const onPointerUp = (event) => {
        if (!pointerState.active || event.pointerId !== pointerState.pointerId) return;
        pointerState.active = false;
        pointerState.locked = false;
        startLoop();
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);

      removePointerEvents = () => {
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
      };

      resizeObserver = new ResizeObserver(() => {
        if (!hostRef.current || !renderer) return;
        const w = hostRef.current.clientWidth;
        const h = hostRef.current.clientHeight;
        if (!w || !h) return;
        renderer.setPixelRatio(getSafeDpr());
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderScene();
      });
      resizeObserver.observe(host);

      setLoading(false);
      renderScene();
      if (!reduced) startLoop();
    });

    return () => {
      disposed = true;
      updateTempVisualRef.current = null;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      removePointerEvents?.();
      resizeObserver?.disconnect();
      if (scene) disposeObject3D(scene);
      if (renderer) {
        if (renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
        renderer.dispose();
      }
    };
  }, [supported]);

  if (!supported) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-[10px] border border-line bg-void p-5 text-center">
        <p className="text-sm font-semibold text-ink-primary">
          Pratinjau 3D membutuhkan dukungan WebGL pada perangkat ini.
        </p>
        {onFallbackPhoto && (
          <button
            type="button"
            onClick={onFallbackPhoto}
            className="min-h-11 rounded-[6px] bg-pijar px-4 text-xs font-bold text-ink-dark"
          >
            Kembali ke Foto
          </button>
        )}
      </div>
    );
  }

  return (
    <div ref={hostRef} className="relative h-full w-full overflow-hidden rounded-[10px] bg-void">
      {loading && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 grid place-items-center bg-void text-xs font-medium text-ink-muted"
        >
          Memuat gelas 3D...
        </div>
      )}
      <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 rounded-[5px] border border-line bg-card/90 px-2.5 py-1 text-[0.72rem] font-medium text-ink-secondary">
        Geser horizontal untuk putar · {temp === 'hot' ? 'Mode Panas' : 'Mode Es'}
      </span>
    </div>
  );
}
