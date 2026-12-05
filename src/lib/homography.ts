/**
 * Map an axis-aligned W×H rectangle onto an arbitrary quad (perspective-correct)
 * and express it as a CSS matrix3d. This is what keeps real, selectable HTML
 * glued to the 3D screen glass as the camera moves.
 *
 * dst = [topLeft, topRight, bottomRight, bottomLeft] in CSS pixels.
 */
export type Pt = [number, number];

export function rectToQuadMatrix3d(w: number, h: number, dst: [Pt, Pt, Pt, Pt]): string | null {
  const src: Pt[] = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  // Solve the 8 unknowns of H (h33 = 1):  u = (a x + b y + c) / (g x + h y + 1), v = (d x + e y + f) / (g x + h y + 1)
  const A: number[][] = [];
  const B: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    B.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    B.push(v);
  }
  const s = solve(A, B);
  if (!s) return null;
  const [a, b, c, d, e, f, g, hh] = s;
  // CSS matrix3d is column-major.
  const m = [a, d, 0, g, b, e, 0, hh, 0, 0, 1, 0, c, f, 0, 1];
  if (m.some((n) => !Number.isFinite(n))) return null;
  return `matrix3d(${m.map((n) => +n.toFixed(9)).join(',')})`;
}

/** Gaussian elimination with partial pivoting. */
function solve(A: number[][], B: number[]): number[] | null {
  const n = B.length;
  const M = A.map((row, i) => [...row, B[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-12) return null;
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col] / M[col][col];
      for (let k = col; k <= n; k++) M[r][k] -= f * M[col][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/**
 * The CSS size every screen's DOM is laid out at: the largest 16:9 box that fits
 * the viewport, times a margin so a sliver of bezel stays visible when focused.
 * The camera's focus pose is solved so the glass projects to exactly this box —
 * that equality is what makes the 3D→flat hand-off jump-free.
 */
export const FOCUS_MARGIN = 0.94;

export function screenBox(vw: number, vh: number, aspect: number) {
  let w = vw;
  let h = vw / aspect;
  if (h > vh) {
    h = vh;
    w = vh * aspect;
  }
  w *= FOCUS_MARGIN;
  h *= FOCUS_MARGIN;
  return { w: Math.round(w), h: Math.round(h), x: Math.round((vw - w) / 2), y: Math.round((vh - h) / 2) };
}
