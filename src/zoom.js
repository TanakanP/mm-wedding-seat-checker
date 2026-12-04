// Pan / pinch / wheel zoom for a content element inside a clipped viewport.
// Taps still reach seats and checkboxes; a drag past a few pixels does not click.
export function createZoom(viewport, content, { min = 0.2, max = 4 } = {}) {
  let s = 1, x = 0, y = 0;
  const pointers = new Map();
  let gesture = null;
  let suppressClick = false;

  const size = () => ({ vw: viewport.clientWidth, vh: viewport.clientHeight, cw: content.offsetWidth, ch: content.offsetHeight });
  const local = e => { const r = viewport.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const clampScale = v => Math.min(max, Math.max(min, v));

  function clamp() {
    const { vw, vh, cw, ch } = size();
    const w = cw * s, h = ch * s;
    x = w <= vw ? (vw - w) / 2 : Math.min(0, Math.max(vw - w, x));
    y = h <= vh ? (vh - h) / 2 : Math.min(0, Math.max(vh - h, y));
  }
  function apply(animate = false) {
    clamp();
    content.classList.toggle('animating', animate);
    content.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  }
  function fitScale() {
    const { vw, vh, cw, ch } = size();
    return Math.min(vw / cw, vh / ch);
  }

  function zoomAt(next, px, py, animate = false) {
    next = clampScale(next);
    x = px - (px - x) * (next / s);
    y = py - (py - y) * (next / s);
    s = next;
    apply(animate);
  }

  function startGesture() {
    const pts = [...pointers.values()];
    if (pts.length === 1) gesture = { type: 'pan', px: pts[0].x, py: pts[0].y, x, y };
    else if (pts.length >= 2) {
      const [a, b] = pts;
      gesture = { type: 'pinch', dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, s, x, y };
    } else gesture = null;
  }

  viewport.addEventListener('pointerdown', e => {
    if (e.target.closest('.zoom-controls')) return;
    pointers.set(e.pointerId, local(e));
    if (pointers.size === 1) suppressClick = false;
    startGesture();
  });
  viewport.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, local(e));
    const pts = [...pointers.values()];
    if (gesture?.type === 'pan' && pts.length === 1) {
      const dx = pts[0].x - gesture.px, dy = pts[0].y - gesture.py;
      if (!suppressClick && Math.hypot(dx, dy) < 6) return;
      if (!suppressClick) { suppressClick = true; viewport.setPointerCapture(e.pointerId); }
      x = gesture.x + dx; y = gesture.y + dy;
      apply();
    } else if (gesture?.type === 'pinch' && pts.length >= 2) {
      suppressClick = true;
      const [a, b] = pts;
      const next = clampScale(gesture.s * Math.hypot(a.x - b.x, a.y - b.y) / gesture.dist);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      // Keep the room point that was under the fingers' midpoint under it.
      const cx = (gesture.mx - gesture.x) / gesture.s, cy = (gesture.my - gesture.y) / gesture.s;
      s = next; x = mx - cx * next; y = my - cy * next;
      apply();
    }
  });
  const end = e => {
    if (!pointers.delete(e.pointerId)) return;
    startGesture();
  };
  viewport.addEventListener('pointerup', end);
  viewport.addEventListener('pointercancel', end);
  viewport.addEventListener('click', e => {
    if (suppressClick) { e.preventDefault(); e.stopPropagation(); suppressClick = false; }
  }, true);

  viewport.addEventListener('wheel', e => {
    e.preventDefault();
    const p = local(e);
    if (e.ctrlKey) zoomAt(s * Math.exp(-e.deltaY * 0.01), p.x, p.y);
    else zoomAt(s * Math.exp(-e.deltaY * 0.0015), p.x, p.y);
  }, { passive: false });
  // iOS Safari: stop the page itself from zooming.
  for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, e => e.preventDefault());

  let fitted = true;
  window.addEventListener('resize', () => { if (fitted) fit(); else apply(); });

  function fit(animate = false) { fitted = true; s = fitScale(); apply(animate); }

  return {
    fit,
    zoomBy(factor) { fitted = false; const { vw, vh } = size(); zoomAt(s * factor, vw / 2, vh / 2, true); },
    /** Centre an element, zooming in to at least `minScale` (screen px per room px). */
    focus(el, minScale = 1.3) {
      fitted = false;
      const r = el.getBoundingClientRect(), c = content.getBoundingClientRect();
      const cx = (r.left + r.width / 2 - c.left) / s, cy = (r.top + r.height / 2 - c.top) / s;
      const { vw, vh } = size();
      s = clampScale(Math.max(s, minScale));
      x = vw / 2 - cx * s; y = vh / 2 - cy * s;
      apply(true);
    },
  };
}
