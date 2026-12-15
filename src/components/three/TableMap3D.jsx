import { useEffect, useRef, useState } from 'react';
import { haptic, prefersReducedMotion } from '../../lib/physics';
import { TABLE_AREAS, getTableArea } from '../../lib/tables';
import {
  DUSK_HEX,
  disposeObject3D,
  getSafeDpr,
  isWebGLAvailable,
} from '../../lib/three-utils';

// Exact 13-table coordinates mapped to Kopi Pijar's 3 real seating zones
const TABLE_LAYOUT = [
  // Dalam (Meja 1 - 7)
  { num: 1, x: -2.4, z: -2.15, area: 'dalam' },
  { num: 2, x: -0.8, z: -2.15, area: 'dalam' },
  { num: 3, x: 0.8, z: -2.15, area: 'dalam' },
  { num: 4, x: 2.4, z: -2.15, area: 'dalam' },
  { num: 5, x: -1.65, z: -0.95, area: 'dalam' },
  { num: 6, x: 0.0, z: -0.95, area: 'dalam' },
  { num: 7, x: 1.65, z: -0.95, area: 'dalam' },
  // Luar (Meja 8 - 9)
  { num: 8, x: -1.1, z: 0.78, area: 'luar' },
  { num: 9, x: 1.1, z: 0.78, area: 'luar' },
  // Seberang Jalan (Meja 10 - 13)
  { num: 10, x: -2.4, z: 3.65, area: 'seberang' },
  { num: 11, x: -0.8, z: 3.65, area: 'seberang' },
  { num: 12, x: 0.8, z: 3.65, area: 'seberang' },
  { num: 13, x: 2.4, z: 3.65, area: 'seberang' },
];

const AREA_CAMERA = {
  all: { lookZ: 0.55, zoom: 1.0, yaw: 0.58 },
  dalam: { lookZ: -1.75, zoom: 1.28, yaw: 0.52 },
  luar: { lookZ: 0.75, zoom: 1.4, yaw: 0.58 },
  seberang: { lookZ: 3.55, zoom: 1.32, yaw: 0.62 },
};

export default function TableMap3D({
  selectedTable = 9,
  onSelectTable,
  onOpenCart,
}) {
  const sectionRef = useRef(null);
  const canvasHostRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [webglSupported, setWebglSupported] = useState(() => isWebGLAvailable());
  const [hoveredTable, setHoveredTable] = useState(null);
  const [focusArea, setFocusArea] = useState('all');

  const selectedRef = useRef(selectedTable);
  const hoveredRef = useRef(null);
  const focusAreaRef = useRef('all');
  const onSelectRef = useRef(onSelectTable);
  const syncSceneStateRef = useRef(null);

  useEffect(() => {
    onSelectRef.current = onSelectTable;
  }, [onSelectTable]);

  useEffect(() => {
    selectedRef.current = selectedTable;
    syncSceneStateRef.current?.();
  }, [selectedTable]);

  useEffect(() => {
    hoveredRef.current = hoveredTable;
    syncSceneStateRef.current?.();
  }, [hoveredTable]);

  useEffect(() => {
    focusAreaRef.current = focusArea;
    syncSceneStateRef.current?.();
  }, [focusArea]);

  // Lazy mount WebGL only when user scrolls near #tentang
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !webglSupported || shouldLoad) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [webglSupported, shouldLoad]);

  // Render-on-demand 3D Diorama
  useEffect(() => {
    if (!shouldLoad || !webglSupported || !canvasHostRef.current) return undefined;

    const host = canvasHostRef.current;
    const reduced = prefersReducedMotion();
    let disposed = false;
    let rafId = 0;
    let renderer = null;
    let scene = null;
    let resizeObserver = null;
    let removePointerEvents = null;

    import('three').then((THREE) => {
      if (disposed || !canvasHostRef.current) return;

      const width = host.clientWidth || 720;
      const height = host.clientHeight || 320;

      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: 'low-power',
        });
      } catch {
        setWebglSupported(false);
        return;
      }

      renderer.setPixelRatio(getSafeDpr());
      renderer.setSize(width, height, false);
      renderer.domElement.className = 'block h-full w-full touch-pan-y cursor-grab active:cursor-grabbing';
      host.appendChild(renderer.domElement);

      scene = new THREE.Scene();
      scene.background = new THREE.Color(DUSK_HEX.void);

      const frustumHeight = 9.2;
      const aspect = width / Math.max(height, 1);
      const camera = new THREE.OrthographicCamera(
        (-frustumHeight * aspect) / 2,
        (frustumHeight * aspect) / 2,
        frustumHeight / 2,
        -frustumHeight / 2,
        0.1,
        50
      );

      // Clean isometric lighting (no shadows)
      const hemi = new THREE.HemisphereLight(DUSK_HEX.ink, DUSK_HEX.card, 1.3);
      const sun = new THREE.DirectionalLight(DUSK_HEX.ink, 1.15);
      sun.position.set(5, 9, 6);
      scene.add(hemi, sun);

      // Architectural Floor Pads
      const addBox = (w, h, d, color, x, y, z) => {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05 })
        );
        mesh.position.set(x, y, z);
        scene.add(mesh);
        return mesh;
      };

      // Pad 1: Dalam (Meja 1-7)
      addBox(7.2, 0.24, 3.25, DUSK_HEX.card, 0, -0.12, -2.0);
      // Espresso Bar Counter inside back wall
      addBox(4.3, 0.72, 0.65, DUSK_HEX.cardHover, 0, 0.36, -3.15);
      addBox(4.36, 0.08, 0.7, DUSK_HEX.pijar, 0, 0.74, -3.15);

      // Pad 2: Luar / Teras (Meja 8-9)
      addBox(5.2, 0.24, 1.35, DUSK_HEX.cardAccent, 0, -0.12, 0.78);

      // Pad 3: Jalan / Pemisah
      addBox(8.6, 0.16, 0.96, DUSK_HEX.road, 0, -0.16, 2.2);
      const dashGeo = new THREE.BoxGeometry(0.55, 0.02, 0.08);
      const dashMat = new THREE.MeshBasicMaterial({ color: DUSK_HEX.line });
      const dashes = new THREE.InstancedMesh(dashGeo, dashMat, 6);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 6; i += 1) {
        dummy.position.set(-3.1 + i * 1.24, -0.07, 2.2);
        dummy.updateMatrix();
        dashes.setMatrixAt(i, dummy.matrix);
      }
      dashes.instanceMatrix.needsUpdate = true;
      scene.add(dashes);

      // Pad 4: Seberang Jalan (Meja 10-13)
      addBox(7.2, 0.24, 1.42, DUSK_HEX.card, 0, -0.12, 3.65);

      // 13 Tables via InstancedMesh (tabletops + legs + 26 stools)
      const topGeo = new THREE.BoxGeometry(0.95, 0.12, 0.72);
      const topMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.55,
        metalness: 0.1,
      });
      const tableTops = new THREE.InstancedMesh(topGeo, topMat, TABLE_LAYOUT.length);

      const legGeo = new THREE.CylinderGeometry(0.07, 0.13, 0.52, 8);
      const legMat = new THREE.MeshStandardMaterial({
        color: DUSK_HEX.line,
        roughness: 0.7,
      });
      const tableLegs = new THREE.InstancedMesh(legGeo, legMat, TABLE_LAYOUT.length);

      const stoolGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.34, 10);
      const stoolMat = new THREE.MeshStandardMaterial({
        color: DUSK_HEX.lineHover,
        roughness: 0.72,
      });
      const stools = new THREE.InstancedMesh(stoolGeo, stoolMat, TABLE_LAYOUT.length * 2);

      TABLE_LAYOUT.forEach((t, idx) => {
        dummy.position.set(t.x, 0.54, t.z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        tableTops.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(t.x, 0.26, t.z);
        dummy.updateMatrix();
        tableLegs.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(t.x - 0.58, 0.17, t.z);
        dummy.updateMatrix();
        stools.setMatrixAt(idx * 2, dummy.matrix);

        dummy.position.set(t.x + 0.58, 0.17, t.z);
        dummy.updateMatrix();
        stools.setMatrixAt(idx * 2 + 1, dummy.matrix);
      });
      tableTops.instanceMatrix.needsUpdate = true;
      tableLegs.instanceMatrix.needsUpdate = true;
      stools.instanceMatrix.needsUpdate = true;
      scene.add(tableTops, tableLegs, stools);

      // Selection beacon (ring + marker)
      const beaconGroup = new THREE.Group();
      const beaconRing = new THREE.Mesh(
        new THREE.RingGeometry(0.58, 0.7, 28),
        new THREE.MeshBasicMaterial({
          color: DUSK_HEX.ink,
          side: THREE.DoubleSide,
        })
      );
      beaconRing.rotation.x = -Math.PI / 2;
      beaconRing.position.y = 0.03;

      const beaconPin = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({
          color: DUSK_HEX.ink,
          roughness: 0.25,
          metalness: 0.2,
        })
      );
      beaconPin.position.y = 1.05;
      beaconGroup.add(beaconRing, beaconPin);
      scene.add(beaconGroup);

      const defaultColor = new THREE.Color(DUSK_HEX.lineHover);
      const hoverColor = new THREE.Color(DUSK_HEX.pijarBright);
      const selectedColor = new THREE.Color(DUSK_HEX.ink);

      let targetYaw = AREA_CAMERA.all.yaw;
      let currentYaw = AREA_CAMERA.all.yaw;
      let manualYawOffset = 0;
      let targetLookZ = AREA_CAMERA.all.lookZ;
      let currentLookZ = AREA_CAMERA.all.lookZ;
      let targetZoom = AREA_CAMERA.all.zoom;
      let currentZoom = AREA_CAMERA.all.zoom;

      const initialTable =
        TABLE_LAYOUT.find((t) => t.num === selectedRef.current) || TABLE_LAYOUT[8];
      let beaconX = initialTable.x;
      let beaconZ = initialTable.z;
      let targetBeaconX = initialTable.x;
      let targetBeaconZ = initialTable.z;

      const applyTableColors = () => {
        TABLE_LAYOUT.forEach((t, idx) => {
          if (t.num === selectedRef.current) {
            tableTops.setColorAt(idx, selectedColor);
          } else if (t.num === hoveredRef.current) {
            tableTops.setColorAt(idx, hoverColor);
          } else {
            tableTops.setColorAt(idx, defaultColor);
          }
        });
        if (tableTops.instanceColor) {
          tableTops.instanceColor.needsUpdate = true;
        }
      };

      const updateCameraTransform = () => {
        const dist = 12;
        const elev = 8.4;
        const yaw = currentYaw + manualYawOffset;
        camera.position.set(
          Math.sin(yaw) * dist,
          elev,
          currentLookZ + Math.cos(yaw) * dist
        );
        camera.lookAt(0, 0.15, currentLookZ);
        if (Math.abs(camera.zoom - currentZoom) > 0.0005) {
          camera.zoom = currentZoom;
          camera.updateProjectionMatrix();
        }
      };

      const renderOnce = () => {
        if (disposed || !renderer || !scene) return;
        beaconGroup.position.set(beaconX, 0, beaconZ);
        updateCameraTransform();
        renderer.render(scene, camera);
      };

      const tick = () => {
        if (disposed) {
          rafId = 0;
          return;
        }
        const lerp = reduced ? 1 : 0.18;
        currentYaw += (targetYaw - currentYaw) * lerp;
        currentLookZ += (targetLookZ - currentLookZ) * lerp;
        currentZoom += (targetZoom - currentZoom) * lerp;
        beaconX += (targetBeaconX - beaconX) * lerp;
        beaconZ += (targetBeaconZ - beaconZ) * lerp;

        renderOnce();

        const settled =
          Math.abs(targetYaw - currentYaw) < 0.001 &&
          Math.abs(targetLookZ - currentLookZ) < 0.001 &&
          Math.abs(targetZoom - currentZoom) < 0.001 &&
          Math.abs(targetBeaconX - beaconX) < 0.001 &&
          Math.abs(targetBeaconZ - beaconZ) < 0.001;

        if (!settled && !reduced) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          currentYaw = targetYaw;
          currentLookZ = targetLookZ;
          currentZoom = targetZoom;
          beaconX = targetBeaconX;
          beaconZ = targetBeaconZ;
          renderOnce();
          rafId = 0;
        }
      };

      const scheduleRender = () => {
        if (disposed) return;
        if (reduced) {
          currentYaw = targetYaw;
          currentLookZ = targetLookZ;
          currentZoom = targetZoom;
          beaconX = targetBeaconX;
          beaconZ = targetBeaconZ;
          renderOnce();
          return;
        }
        if (!rafId) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      syncSceneStateRef.current = () => {
        const chosen =
          TABLE_LAYOUT.find((t) => t.num === selectedRef.current) || TABLE_LAYOUT[8];
        targetBeaconX = chosen.x;
        targetBeaconZ = chosen.z;

        const camPreset = AREA_CAMERA[focusAreaRef.current] || AREA_CAMERA.all;
        targetYaw = camPreset.yaw;
        targetLookZ = camPreset.lookZ;
        targetZoom = camPreset.zoom;

        applyTableColors();
        scheduleRender();
      };

      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      const canvas = renderer.domElement;

      const pickTable = (clientX, clientY) => {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObject(tableTops, false);
        if (hits.length > 0 && typeof hits[0].instanceId === 'number') {
          return TABLE_LAYOUT[hits[0].instanceId]?.num || null;
        }
        return null;
      };

      const drag = {
        active: false,
        moved: false,
        pointerId: null,
        startX: 0,
        startY: 0,
        startOffset: 0,
      };

      const onPointerDown = (event) => {
        if (event.button !== 0) return;
        drag.active = true;
        drag.moved = false;
        drag.pointerId = event.pointerId;
        drag.startX = event.clientX;
        drag.startY = event.clientY;
        drag.startOffset = manualYawOffset;
      };

      const onPointerMove = (event) => {
        if (drag.active && event.pointerId === drag.pointerId) {
          const dx = event.clientX - drag.startX;
          const dy = event.clientY - drag.startY;
          if (!drag.moved && (Math.abs(dx) >= 6 || Math.abs(dy) >= 6)) {
            if (Math.abs(dy) > Math.abs(dx)) {
              drag.active = false;
              return;
            }
            drag.moved = true;
            canvas.setPointerCapture?.(event.pointerId);
          }
          if (drag.moved) {
            manualYawOffset = Math.max(-0.45, Math.min(0.45, drag.startOffset - dx * 0.005));
            renderOnce();
            return;
          }
        }

        if (event.pointerType !== 'touch') {
          const hit = pickTable(event.clientX, event.clientY);
          canvas.style.cursor = hit ? 'pointer' : drag.active ? 'grabbing' : 'grab';
          if (hit !== hoveredRef.current) {
            setHoveredTable(hit);
          }
        }
      };

      const onPointerUp = (event) => {
        if (!drag.active || event.pointerId !== drag.pointerId) return;
        const wasMoved = drag.moved;
        drag.active = false;
        drag.moved = false;
        if (!wasMoved) {
          const hit = pickTable(event.clientX, event.clientY);
          if (hit) {
            haptic(6);
            onSelectRef.current?.(hit);
          }
        }
      };

      const onPointerLeave = () => {
        if (hoveredRef.current !== null) {
          setHoveredTable(null);
        }
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      canvas.addEventListener('pointerleave', onPointerLeave);

      removePointerEvents = () => {
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        canvas.removeEventListener('pointerleave', onPointerLeave);
      };

      resizeObserver = new ResizeObserver(() => {
        if (!canvasHostRef.current || !renderer) return;
        const w = canvasHostRef.current.clientWidth;
        const h = canvasHostRef.current.clientHeight;
        if (!w || !h) return;
        const nextAspect = w / h;
        renderer.setPixelRatio(getSafeDpr());
        renderer.setSize(w, h, false);
        camera.left = (-frustumHeight * nextAspect) / 2;
        camera.right = (frustumHeight * nextAspect) / 2;
        camera.updateProjectionMatrix();
        renderOnce();
      });
      resizeObserver.observe(host);

      applyTableColors();
      renderOnce();
    });

    return () => {
      disposed = true;
      syncSceneStateRef.current = null;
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
  }, [shouldLoad, webglSupported]);

  const selectedArea = getTableArea(selectedTable);
  const hoveredArea = hoveredTable ? getTableArea(hoveredTable) : null;
  const visibleTables =
    focusArea === 'all'
      ? TABLE_LAYOUT.map((t) => t.num)
      : (TABLE_AREAS.find((a) => a.id === focusArea)?.tables || []);

  return (
    <div
      ref={sectionRef}
      className="rounded-[12px] border border-line bg-card p-5 sm:p-6"
      aria-label="Denah 3D interaktif 13 meja Kopi Pijar"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-ink-primary">
            Denah 3D 13 Meja Interaktif
          </h3>
          <p className="mt-0.5 text-[0.84rem] text-ink-secondary">
            Klik meja di diorama atau pilih nomor untuk menyinkronkan meja ke keranjang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            data-testid="map3d-selected-readout"
            className="rounded-[6px] border border-line bg-void px-3 py-2 text-[0.82rem] font-bold text-ink-primary tabular-nums"
          >
            Meja {selectedTable} · {selectedArea.areaLabel}
          </span>
          {onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex min-h-11 items-center rounded-[6px] bg-pijar px-4 text-[0.84rem] font-semibold text-ink-dark hover:bg-pijar-hover active:scale-[0.97]"
            >
              Buka Keranjang
            </button>
          )}
        </div>
      </div>

      {webglSupported ? (
        <div
          ref={canvasHostRef}
          className="relative h-[280px] w-full overflow-hidden rounded-[10px] border border-line bg-void sm:h-[320px]"
        >
          {!shouldLoad && (
            <div className="grid h-full w-full place-items-center text-sm text-ink-muted">
              Menyiapkan denah 3D...
            </div>
          )}

          {hoveredTable && hoveredArea && (
            <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-[6px] border border-line-hover bg-card px-3 py-1.5 text-xs font-bold text-ink-primary tabular-nums">
              Meja {hoveredTable} · {hoveredArea.areaLabel}
            </div>
          )}

          <div className="pointer-events-none absolute right-3 bottom-3 left-3 z-10 flex flex-wrap items-center justify-between gap-2 text-[0.74rem] text-ink-muted">
            <span className="rounded-[5px] border border-line bg-card/90 px-2.5 py-1">
              Bar &amp; Dalam (1-7) · Luar (8-9) · Seberang (10-13)
            </span>
            <span className="hidden sm:inline rounded-[5px] border border-line bg-card/90 px-2.5 py-1">
              Geser untuk putar · Klik meja
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-[10px] border border-line bg-void p-4 text-sm text-ink-secondary">
          Tampilan WebGL tidak aktif di perangkat ini. Gunakan tombol meja di bawah untuk memilih meja 1 sampai 13.
        </div>
      )}

      {/* Keyboard, mobile quick-tap, & non-WebGL companion selector */}
      <div className="mt-4 flex flex-col gap-3">
        <div
          role="tablist"
          aria-label="Filter area denah meja"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={focusArea === 'all'}
            onClick={() => {
              haptic(5);
              setFocusArea('all');
            }}
            className={[
              'min-h-11 rounded-[6px] border px-3.5 text-[0.82rem] font-semibold transition-colors active:scale-[0.97]',
              focusArea === 'all'
                ? 'border-pijar bg-pijar text-ink-dark'
                : 'border-line bg-void text-ink-secondary hover:border-line-hover hover:text-ink-primary',
            ].join(' ')}
          >
            Semua (13)
          </button>
          {TABLE_AREAS.map((area) => (
            <button
              key={area.id}
              type="button"
              role="tab"
              aria-selected={focusArea === area.id}
              onClick={() => {
                haptic(5);
                setFocusArea(area.id);
              }}
              className={[
                'min-h-11 rounded-[6px] border px-3.5 text-[0.82rem] font-semibold transition-colors active:scale-[0.97]',
                focusArea === area.id
                  ? 'border-pijar bg-pijar text-ink-dark'
                  : 'border-line bg-void text-ink-secondary hover:border-line-hover hover:text-ink-primary',
              ].join(' ')}
            >
              {area.label} ({area.range})
            </button>
          ))}
        </div>

        <div
          role="radiogroup"
          aria-label="Pilih meja langsung dari denah"
          className="grid grid-cols-4 gap-2 sm:grid-cols-7 lg:grid-cols-13"
        >
          {visibleTables.map((num) => {
            const area = getTableArea(num);
            const active = selectedTable === num;
            return (
              <button
                key={num}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={`Meja ${num} (${area.areaLabel})`}
                onClick={() => {
                  haptic(6);
                  onSelectTable?.(num);
                }}
                className={[
                  'inline-flex min-h-11 items-center justify-center rounded-[6px] border px-2 text-[0.82rem] tabular-nums transition-colors active:scale-[0.97]',
                  active
                    ? 'border-pijar bg-pijar font-bold text-ink-dark'
                    : 'border-line bg-void font-semibold text-ink-primary hover:border-line-hover',
                ].join(' ')}
              >
                M{num}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
