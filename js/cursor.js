/**
 * Custom Circular Mouse Cursor
 * - Desktop / fine-pointer devices only
 * - Smooth requestAnimationFrame lerp (responsive, minimal lag)
 * - Live surface contrast switching (#111111 on cream/orange, #F3EEE3 on ink)
 * - Clean scale ring feedback on interactive elements
 */
export function initCustomCursor() {
  const isFinePointer =
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (!isFinePointer) return;

  const cursorEl = document.getElementById('custom-cursor');
  if (!cursorEl) return;

  document.body.classList.add('has-custom-cursor');

  let targetX = -100;
  let targetY = -100;
  let currentX = -100;
  let currentY = -100;
  let hasMoved = false;
  let rafId = null;

  const LERP = 0.24;
  const INTERACTIVE_SELECTOR = 'a, button, [role="button"], .glitch-name, .pen-menu-trigger';

  function detectSurface(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return 'cream';
    const surfaceNode = el.closest('[data-surface]');
    return surfaceNode ? surfaceNode.getAttribute('data-surface') : 'cream';
  }

  function tick() {
    currentX += (targetX - currentX) * LERP;
    currentY += (targetY - currentY) * LERP;

    cursorEl.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;

    if (
      Math.abs(targetX - currentX) > 0.1 ||
      Math.abs(targetY - currentY) > 0.1
    ) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function schedule() {
    if (rafId === null) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function onMouseMove(e) {
    targetX = e.clientX;
    targetY = e.clientY;

    if (!hasMoved) {
      currentX = targetX;
      currentY = targetY;
      hasMoved = true;
      cursorEl.classList.add('is-visible');
    }

    const surface = detectSurface(targetX, targetY);
    if (cursorEl.getAttribute('data-surface') !== surface) {
      cursorEl.setAttribute('data-surface', surface);
    }

    const interactive = e.target && e.target.closest
      ? e.target.closest(INTERACTIVE_SELECTOR)
      : null;
    cursorEl.classList.toggle('is-hovering', Boolean(interactive));

    schedule();
  }

  function onMouseDown() {
    cursorEl.classList.add('is-pressing');
  }

  function onMouseUp() {
    cursorEl.classList.remove('is-pressing');
  }

  function onMouseLeave() {
    cursorEl.classList.remove('is-visible');
  }

  function onMouseEnter() {
    if (hasMoved) {
      cursorEl.classList.add('is-visible');
    }
  }

  function onScroll() {
    if (!hasMoved) return;
    const surface = detectSurface(targetX, targetY);
    if (cursorEl.getAttribute('data-surface') !== surface) {
      cursorEl.setAttribute('data-surface', surface);
    }
  }

  window.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('mousedown', onMouseDown, { passive: true });
  window.addEventListener('mouseup', onMouseUp, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('mouseleave', onMouseLeave);
  document.addEventListener('mouseenter', onMouseEnter);
}
