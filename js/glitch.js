/**
 * Premium Typographic Glitch Effect on "Arnav"
 * - Triggers on mouseenter (and keyboard focus)
 * - Short (~480ms), intentional, returns cleanly to "Arnav"
 * - Repeated hovering triggers the effect again
 * - Respects prefers-reduced-motion
 */
export function initNameGlitch({ reducedMotion = false } = {}) {
  const heading = document.getElementById('heading-arnav');
  if (!heading) return;

  const realSpan = heading.querySelector('.glitch-name__real');
  const orangeLayer = heading.querySelector('.glitch-name__layer--orange');
  const inkLayer = heading.querySelector('.glitch-name__layer--ink');
  if (!realSpan || !orangeLayer || !inkLayer) return;

  const TARGET = heading.getAttribute('data-text') || 'Arnav';
  // Clean geometric scramble glyphs per slot so width remains balanced
  const GLYPHS = ['A', 'R', 'N', 'Λ', 'V', 'Δ', '4', 'И', 'v', 'a', 'r', 'n', '/'];
  const DURATION_MS = 480;
  const FRAME_MS = 38;

  let isRunning = false;
  let timerId = null;

  function setText(str) {
    realSpan.textContent = str;
    orangeLayer.textContent = str;
    inkLayer.textContent = str;
  }

  function stopGlitch() {
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
    isRunning = false;
    heading.classList.remove('is-glitching');
    setText(TARGET);
  }

  function triggerGlitch() {
    if (reducedMotion || isRunning) return;

    isRunning = true;
    heading.classList.add('is-glitching');
    const startTime = performance.now();

    timerId = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / DURATION_MS, 1);

      if (progress >= 1) {
        stopGlitch();
        return;
      }

      // Progressively lock letters left-to-right while briefly scrambling remaining ones
      const lockedCount = Math.floor(progress * (TARGET.length + 0.6));
      let next = '';
      for (let i = 0; i < TARGET.length; i++) {
        const ch = TARGET[i];
        if (ch === ' ') {
          next += ' ';
        } else if (i < lockedCount || (i === 0 && progress > 0.16)) {
          next += ch;
        } else {
          // Match uppercase/lowercase feel for stable handwriting width
          const glyph = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          const isUpper = ch === ch.toUpperCase() && ch !== ch.toLowerCase();
          next += isUpper ? glyph.toUpperCase() : glyph.toLowerCase();
        }
      }
      setText(next);
    }, FRAME_MS);
  }

  heading.addEventListener('mouseenter', triggerGlitch);
  heading.addEventListener('focus', triggerGlitch);
  heading.addEventListener('mouseleave', () => {
    // Allow brief active burst to settle smoothly, never leave stuck
    if (isRunning) {
      window.setTimeout(() => {
        if (isRunning) stopGlitch();
      }, 120);
    } else {
      setText(TARGET);
    }
  });
}
