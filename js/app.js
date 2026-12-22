/**
 * Arnav Portfolio — Main Application Bootstrap
 */
import { initCustomCursor } from './cursor.js';
import { initNameGlitch } from './glitch.js';
import { initPenMenu } from './menu.js';
import { initSkillsController } from './skills.js';
import { initPenEngine } from './pen-engine.js';

function bootstrap() {
  document.body.classList.remove('no-js');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    document.body.classList.add('reduced-motion');
  }

  // Initialize interactive layers
  initCustomCursor();
  initNameGlitch({ reducedMotion });
  const penMenu = initPenMenu();
  const skillsCtrl = initSkillsController();
  initPenEngine({ skillsCtrl, penMenu, reducedMotion });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
