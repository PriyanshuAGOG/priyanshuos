/**
 * Per-frame values shared between scene components. Plain mutable object on
 * purpose: written and read inside useFrame, never through React state.
 */
export const rig = {
  /** Room light level 0..1 (intro fade + lights toggle), damped. */
  light: 0,
  /** 0 at the desk, 1 when the camera has fully leaned in to a screen. */
  focus: 0,
  /** Normalised pointer, -1..1, for parallax. */
  pointer: { x: 0, y: 0 },
  /** Per-screen hover highlight 0..1, damped. */
  hover: { work: 0, takes: 0, victus: 0, phone: 0 } as Record<string, number>,
};

/** Frame-rate independent exponential damping. */
export const damp = (a: number, b: number, lambda: number, dt: number) => a + (b - a) * (1 - Math.exp(-lambda * dt));

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);
