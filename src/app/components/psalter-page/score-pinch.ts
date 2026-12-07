interface Pinch {
  readonly distance: number;
  readonly zoom: number;
  ratio: number;
}

export function observeScorePinch(
  viewport: HTMLElement,
  frame: HTMLElement,
  zoom: () => number,
  clampZoom: (zoom: number) => number,
  anchorAt: (x: number, y: number) => void,
  commit: (zoom: number) => void,
): () => void {
  const events = new AbortController();
  const options = { passive: false, signal: events.signal };
  let pinch: Pinch | undefined;

  const distance = (a: Touch, b: Touch) => Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
  const clear = () => {
    pinch = undefined;
    frame.style.removeProperty('transform');
    frame.style.removeProperty('transform-origin');
  };

  viewport.addEventListener('touchstart', event => {
    if (event.touches.length !== 2) {
      clear();
      return;
    }
    if (!event.cancelable) return;
    event.preventDefault();
    const [a, b] = Array.from(event.touches);
    const x = (a.clientX + b.clientX) / 2;
    const y = (a.clientY + b.clientY) / 2;
    const box = frame.getBoundingClientRect();
    frame.style.transformOrigin = `${x - box.left}px ${y - box.top}px`;
    anchorAt(x, y);
    pinch = { distance: distance(a, b), zoom: zoom(), ratio: 1 };
  }, options);

  viewport.addEventListener('touchmove', event => {
    if (!pinch || event.touches.length !== 2) return;
    if (event.cancelable) event.preventDefault();
    const [a, b] = Array.from(event.touches);
    pinch.ratio = clampZoom(pinch.zoom * distance(a, b) / pinch.distance) / pinch.zoom;
    frame.style.transform = `scale(${pinch.ratio})`;
  }, options);

  viewport.addEventListener('touchend', event => {
    if (!pinch || event.touches.length >= 2) return;
    const next = pinch.zoom * pinch.ratio;
    clear();
    commit(next);
  }, options);

  viewport.addEventListener('touchcancel', clear, options);
  return () => {
    events.abort();
    clear();
  };
}
