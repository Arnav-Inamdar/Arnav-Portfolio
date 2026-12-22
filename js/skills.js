/**
 * My Skills Scroll-Synchronized Category Switcher
 * - Strictly ONE card visible at a time
 * - Scrolling down advances 01 -> 02 -> 03 -> 04
 * - Scrolling up smoothly reverses 04 -> 03 -> 02 -> 01
 * - Left heading "My Skills" stays fixed inside the sticky stage
 */
export function initSkillsController() {
  const track = document.getElementById('skills');
  const cards = Array.from(document.querySelectorAll('[data-skill-card]'));
  const steps = Array.from(document.querySelectorAll('[data-skill-jump]'));
  const railFill = document.getElementById('skills-rail-fill');

  if (!track || cards.length === 0) {
    return {
      activeIndex: 0,
      update() {
        return { activeIndex: 0, localProgress: 0, cardProgress: 0 };
      },
    };
  }

  let activeIndex = 0;

  function applyCardState(nextIndex) {
    if (nextIndex === activeIndex && cards[activeIndex].classList.contains('is-active')) {
      return;
    }
    activeIndex = nextIndex;

    cards.forEach((card, idx) => {
      card.classList.toggle('is-active', idx === activeIndex);
      card.classList.toggle('is-past', idx < activeIndex);
      card.classList.toggle('is-future', idx > activeIndex);
      card.setAttribute('aria-hidden', idx === activeIndex ? 'false' : 'true');
    });

    steps.forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === activeIndex);
      btn.setAttribute('aria-current', idx === activeIndex ? 'step' : 'false');
    });
  }

  function updateRail(localProgress) {
    if (!railFill) return;
    const isHorizontal = window.matchMedia('(max-width: 920px)').matches;
    const fillFrac = Math.max(0.18, Math.min(1, localProgress * 0.92 + 0.08));
    if (isHorizontal) {
      railFill.style.width = `${(fillFrac * 100).toFixed(1)}%`;
      railFill.style.height = '100%';
    } else {
      railFill.style.height = `${(fillFrac * 100).toFixed(1)}%`;
      railFill.style.width = '100%';
    }
  }

  // Click step index button (01-04) to smoothly scroll to that card slot
  steps.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-skill-jump'));
      const rect = track.getBoundingClientRect();
      const trackTop = rect.top + window.scrollY;
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      // Target middle of each card's scroll band so its heading is freshly written
      const slotFrac = (idx + 0.56) / cards.length;
      window.scrollTo({
        top: trackTop + scrollable * slotFrac,
        behavior: 'smooth',
      });
    });
  });

  // Initialize card 0 immediately
  applyCardState(0);

  return {
    get activeIndex() {
      return activeIndex;
    },
    /**
     * Given raw window.scrollY, returns normalized skills progress:
     * - localProgress: 0..1 across the sticky track
     * - activeIndex: 0..3
     * - slotProgress: 0..1 within the active card's band
     */
    update(scrollY) {
      const rect = track.getBoundingClientRect();
      const trackTop = rect.top + scrollY;
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const raw = (scrollY - trackTop) / scrollable;
      const localProgress = Math.max(0, Math.min(1, raw));

      // Split into 4 clean bands
      const scaled = localProgress * cards.length;
      const idx = Math.min(cards.length - 1, Math.max(0, Math.floor(scaled)));
      const slotProgress = Math.min(1, Math.max(0, scaled - idx));

      applyCardState(idx);
      updateRail(localProgress);

      return {
        raw,
        localProgress,
        activeIndex: idx,
        slotProgress,
      };
    },
  };
}
