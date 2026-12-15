export const DUSK_HEX = {
  void: 0x1a1c2d,
  elevated: 0x1f2135,
  card: 0x23253a,
  cardHover: 0x2a2d45,
  cardAccent: 0x283042,
  line: 0x343857,
  lineHover: 0x4d5470,
  pijar: 0x8d99ae,
  pijarBright: 0xa9b4ca,
  ink: 0xeef0f6,
  inkSecondary: 0xc2c9d8,
  road: 0x151726,
  coffeeDark: 0x2f201b,
  milkCream: 0xd8d2ca,
  iceTint: 0xc8d4e6,
};

export function getSafeDpr() {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.devicePixelRatio || 1, 1.5);
}

export function isWebGLAvailable() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { powerPreference: 'low-power' }) ||
      canvas.getContext('webgl', { powerPreference: 'low-power' }) ||
      canvas.getContext('experimental-webgl');
    if (!gl) return false;
    const loseExt = gl.getExtension('WEBGL_lose_context');
    loseExt?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function disposeObject3D(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        if (mat?.map) mat.map.dispose();
        mat?.dispose?.();
      });
    }
    if (obj.isInstancedMesh) {
      obj.dispose();
    }
  });
}
