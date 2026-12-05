import { useEffect, useRef, useState } from 'react';

/** A canvas that fills its parent at device resolution. Returns css size for layout maths. */
export function useCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 640, h: 480, dpr: 1 });
  useEffect(() => {
    const cv = ref.current!;
    const parent = cv.parentElement!;
    const ro = new ResizeObserver(() => {
      const r = parent.getBoundingClientRect();
      // Use layout size (offsetWidth) so the 3D projection's scale does not shrink the backing store.
      const w = Math.max(80, parent.offsetWidth || r.width);
      const h = Math.max(80, parent.offsetHeight || r.height);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      setSize({ w, h, dpr });
    });
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);
  return { ref, size };
}
