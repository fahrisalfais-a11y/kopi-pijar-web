/**
 * Apple Fluid Interfaces Physics Core (WWDC "Designing Fluid Interfaces")
 *
 * Implements:
 * - project(velocity, decelerationRate): Apple's exponential-decay momentum projection
 * - rubberband(overshoot, dimension, constant): progressive soft-boundary resistance
 * - SpringAnimator: interruptible damped harmonic oscillator parameterized by
 *   Apple's dampingRatio (1.0 = critically damped, ~0.8 = momentum bounce) and response (s)
 * - haptic(pattern): frame-aligned Vibration API feedback on supported mobile devices
 */

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Apple's momentum projection formula (px/s -> projected offset in px).
 * decelerationRate: 0.998 normal scroll feel, 0.992 snappier sheet/card flick.
 */
export function project(initialVelocity, decelerationRate = 0.998) {
  return ((initialVelocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

/**
 * Apple's rubber-band damping formula for dragging past a boundary.
 */
export function rubberband(overshoot, dimension, constant = 0.55) {
  const safeDim = Math.max(dimension, 1);
  return (overshoot * safeDim * constant) / (safeDim + constant * Math.abs(overshoot));
}

/**
 * Computes pointer release velocity (px/s) from a rolling history of { value, time } samples.
 */
export function computeVelocity(samples) {
  if (!samples || samples.length < 2) return 0;
  const now = samples[samples.length - 1].time;
  let oldest = samples[0];
  for (let i = samples.length - 1; i >= 0; i -= 1) {
    if (now - samples[i].time <= 90) {
      oldest = samples[i];
    } else {
      break;
    }
  }
  const latest = samples[samples.length - 1];
  const dt = (latest.time - oldest.time) / 1000;
  if (dt <= 0.004) return 0;
  return (latest.value - oldest.value) / dt;
}

/**
 * Subtle multimodal haptic pulse fired on the exact causal frame (Android Chrome/Web).
 */
export function haptic(pattern = 8) {
  if (prefersReducedMotion()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Silently ignore unsupported or restricted vibration contexts
  }
}

/**
 * Interruptible 1D spring animator using Apple's (dampingRatio, response) model.
 * Animates from live presentation value and preserves velocity across mid-flight retargets.
 */
export class SpringAnimator {
  constructor(initialValue = 0, onUpdate = () => {}) {
    this.value = initialValue;
    this.velocity = 0;
    this.target = initialValue;
    this.dampingRatio = 1.0;
    this.response = 0.35;
    this.onUpdate = onUpdate;
    this.onRest = null;
    this.rafId = 0;
    this.lastTime = 0;
  }

  snap(value) {
    this.stop();
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.onUpdate(this.value);
  }

  stop() {
    if (this.rafId) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.lastTime = 0;
  }

  animateTo(target, options = {}) {
    const {
      dampingRatio = 1.0,
      response = 0.35,
      velocity,
      onRest = null,
    } = options;

    this.target = target;
    this.dampingRatio = dampingRatio;
    this.response = Math.max(0.08, response);
    this.onRest = onRest;

    if (typeof velocity === 'number' && Number.isFinite(velocity)) {
      this.velocity = velocity;
    }

    if (prefersReducedMotion()) {
      this.snap(target);
      if (this.onRest) this.onRest();
      return;
    }

    if (!this.rafId) {
      this.lastTime = performance.now();
      this.rafId = window.requestAnimationFrame(this._tick);
    }
  }

  _tick = (now) => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    // Advance full wall-clock dt (capped at 250ms) in fixed <=8ms substeps so springs
    // always settle in real time even on low-FPS/throttled displays without instability.
    const dt = Math.min(Math.max(rawDt, 0.001), 0.25);

    const omega = (2 * Math.PI) / this.response;
    const stiffness = omega * omega;
    const damping = 2 * this.dampingRatio * omega;

    const substeps = Math.max(2, Math.ceil(dt / 0.008));
    const h = dt / substeps;
    for (let i = 0; i < substeps; i += 1) {
      const displacement = this.value - this.target;
      const acceleration = -stiffness * displacement - damping * this.velocity;
      this.velocity += acceleration * h;
      this.value += this.velocity * h;
    }

    this.onUpdate(this.value);

    const atRest =
      Math.abs(this.value - this.target) < 0.5 && Math.abs(this.velocity) < 10;

    if (atRest) {
      this.value = this.target;
      this.velocity = 0;
      this.rafId = 0;
      this.onUpdate(this.value);
      const cb = this.onRest;
      this.onRest = null;
      if (cb) cb();
      return;
    }

    this.rafId = window.requestAnimationFrame(this._tick);
  };
}
