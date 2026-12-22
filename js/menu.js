/**
 * Resting Pen Clickable Handwritten Index Menu
 * - Moves with the fountain pen trigger button
 * - Smart viewport edge clamping so it always opens cleanly beside the pen
 * - Smoothly scrolls to selected section, closes on select / outside click / Escape
 */
export function initPenMenu() {
  const trigger = document.getElementById('pen-menu-trigger');
  const menu = document.getElementById('pen-nav-menu');
  if (!trigger || !menu) return { updatePosition() {} };

  let isOpen = false;
  let penX = window.innerWidth * 0.6;
  let penY = window.innerHeight * 0.5;
  let currentSurface = 'cream';

  function positionMenu() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const menuWidth = menu.offsetWidth || 224;
    const menuHeight = menu.offsetHeight || 210;
    const gap = 36;
    const margin = 16;

    // Prefer opening to the right & slightly below the pen on desktop
    let left = penX + gap;
    let top = penY - menuHeight * 0.35;
    let originX = 'left';

    if (left + menuWidth > vw - margin) {
      left = penX - menuWidth - gap;
      originX = 'right';
    }

    // Narrow mobile fallback: center neatly below/above pen
    if (left < margin) {
      left = Math.max(margin, Math.min(vw - menuWidth - margin, penX - menuWidth / 2));
      top = penY + 46;
      originX = 'center';
    }

    if (top + menuHeight > vh - margin) {
      top = Math.max(margin, vh - menuHeight - margin);
    }
    if (top < margin) {
      top = margin;
    }

    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
    menu.style.transformOrigin = `${originX} top`;
    menu.setAttribute('data-surface', currentSurface);
  }

  function openMenu() {
    if (isOpen) return;
    isOpen = true;
    menu.hidden = false;
    positionMenu();
    // Force reflow for crisp CSS transition
    void menu.offsetWidth;
    menu.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
  }

  function closeMenu() {
    if (!isOpen) return;
    isOpen = false;
    menu.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
    window.setTimeout(() => {
      if (!isOpen) menu.hidden = true;
    }, 240);
  }

  function toggleMenu(e) {
    e.stopPropagation();
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  }

  trigger.addEventListener('click', toggleMenu);

  menu.querySelectorAll('[data-nav-target]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('data-nav-target');
      // Academics lives inside the full-screen About Me spread
      const resolvedId = targetId === 'academics' ? 'about' : targetId;
      const targetEl = document.getElementById(resolvedId);
      closeMenu();
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (!isOpen) return;
    if (!menu.contains(e.target) && !trigger.contains(e.target)) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      closeMenu();
      trigger.focus();
    }
  });

  // Close gracefully if user scrolls far away after opening
  window.addEventListener('resize', () => {
    if (isOpen) positionMenu();
  }, { passive: true });

  return {
    updatePosition(x, y, surface, isResting) {
      penX = x;
      penY = y;
      currentSurface = surface || 'cream';
      trigger.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      trigger.classList.toggle('is-resting', Boolean(isResting));
      if (isOpen) {
        positionMenu();
      }
    },
    close: closeMenu,
  };
}
