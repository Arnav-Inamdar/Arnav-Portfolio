/**
 * Signature Classic Fountain Pen & Continuous Ink Trace Engine
 * --------------------------------------------------------------------------
 * 4 full-screen editorial pages:
 *   1. Landing (Cream):          writes "Arnav" on load -> rests beside it
 *   2. About Me + Academics (Ink + Orange panel): writes "About Me", glides down
 *                                to write "Academics" inside the combined spread
 *   3. My Skills (Cream sticky): writes "My Skills" then writes active card 01-04
 *   4. Contact (Burnt Orange):   writes 2-line closing heading -> rests
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function clamp(v, min = 0, max = 1) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function cubicBezier(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

function buildCurveControls(start, end, sideBias = 0.5) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const absDy = Math.abs(dy);
  const swing = Math.min(180, Math.max(48, absDy * 0.28 + Math.abs(dx) * 0.22));
  const dir = sideBias >= 0 ? 1 : -1;

  const p1 = {
    x: start.x + swing * dir * 0.72 + dx * 0.12,
    y: start.y + dy * 0.34,
  };
  const p2 = {
    x: end.x - swing * dir * 0.48 - dx * 0.12,
    y: end.y - dy * 0.34,
  };
  const d = `M ${start.x.toFixed(1)},${start.y.toFixed(1)} C ${p1.x.toFixed(1)},${p1.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)} ${end.x.toFixed(1)},${end.y.toFixed(1)}`;
  return { p0: start, p1, p2, p3: end, d };
}

function handwritingWave(t, lineHeight, seed = 0) {
  const amp = Math.min(14, lineHeight * 0.16);
  return (
    Math.sin(t * Math.PI * 11 + seed) * amp * 0.55 +
    Math.sin(t * Math.PI * 23 + seed * 1.7) * amp * 0.28 +
    Math.cos(t * Math.PI * 5 + seed * 0.6) * amp * 0.17
  );
}

export function initPenEngine({ skillsCtrl, penMenu, reducedMotion = false }) {
  const penRig = document.getElementById('fountain-pen-rig');
  const shadowGroup = document.getElementById('pen-shadow-group');
  const traceSvg = document.getElementById('ink-trace-svg');
  const traceLayer = document.getElementById('ink-trace-layer');
  const skillsTracePath = document.getElementById('skills-trace-path');
  const arnavUnderlinePath = document.getElementById('arnav-underline-path');

  const headings = {
    arnav: document.getElementById('heading-arnav'),
    about: document.getElementById('heading-about'),
    academics: document.getElementById('heading-academics'),
    skills: document.getElementById('heading-skills'),
    skill0: document.getElementById('heading-skill-0'),
    skill1: document.getElementById('heading-skill-1'),
    skill2: document.getElementById('heading-skill-2'),
    skill3: document.getElementById('heading-skill-3'),
    contact: document.getElementById('heading-contact'),
  };

  const sections = {
    landing: document.getElementById('landing'),
    about: document.getElementById('about'),
    academicsCard: document.getElementById('academics'),
    skills: document.getElementById('skills'),
    contact: document.getElementById('contact'),
  };

  const restAnchor = document.getElementById('landing-pen-rest');

  function getLines(el) {
    if (!el) return [];
    return Array.from(el.querySelectorAll('.pen-line'));
  }

  function setLineReveal(lineEl, progress) {
    if (!lineEl) return;
    if (reducedMotion) {
      lineEl.style.clipPath = 'none';
      return;
    }
    const p = clamp(progress);
    if (p <= 0.002) {
      lineEl.style.clipPath = 'polygon(-4% -24%, 0% -24%, 0% 124%, -4% 124%)';
      return;
    }
    if (p >= 0.998) {
      lineEl.style.clipPath = 'polygon(-4% -24%, 106% -24%, 106% 124%, -4% 124%)';
      return;
    }
    const pct = p * 102;
    const slant = 3.2;
    const topX = Math.min(106, pct + slant * 0.55);
    const botX = Math.max(0, pct - slant * 0.45);
    lineEl.style.clipPath = `polygon(-4% -24%, ${topX.toFixed(2)}% -24%, ${botX.toFixed(2)}% 124%, -4% 124%)`;
  }

  function applyHeadingWrite(el, progress, seed = 0) {
    const lines = getLines(el);
    if (lines.length === 0) return null;

    const p = clamp(progress);
    const lineCount = lines.length;
    let activeLineIdx = 0;
    let activeLocalT = 0;
    let inReturn = false;

    if (lineCount === 1) {
      activeLineIdx = 0;
      activeLocalT = p;
      setLineReveal(lines[0], p);
    } else {
      const segSpan = 1 / lineCount;
      const returnGap = 0.08;
      for (let i = 0; i < lineCount; i++) {
        const start = i * segSpan;
        const end = start + segSpan;
        if (i < lineCount - 1) {
          const writeEnd = end - returnGap * 0.5;
          const nextWriteStart = end + returnGap * 0.5;
          if (p <= writeEnd) {
            setLineReveal(lines[i], (p - start) / (writeEnd - start));
            for (let j = i + 1; j < lineCount; j++) setLineReveal(lines[j], 0);
            activeLineIdx = i;
            activeLocalT = clamp((p - start) / (writeEnd - start));
            inReturn = false;
            break;
          } else if (p < nextWriteStart) {
            setLineReveal(lines[i], 1);
            for (let j = i + 1; j < lineCount; j++) setLineReveal(lines[j], 0);
            const rt = clamp((p - writeEnd) / (nextWriteStart - writeEnd));
            const r0 = lines[i].getBoundingClientRect();
            const r1 = lines[i + 1].getBoundingClientRect();
            const from = { x: r0.right, y: r0.top + r0.height * 0.62 };
            const to = { x: r1.left, y: r1.top + r1.height * 0.62 };
            const ctrl = {
              x: (from.x + to.x) * 0.5,
              y: from.y + Math.max(24, (to.y - from.y) * 0.5),
            };
            const er = easeInOutCubic(rt);
            const mt = 1 - er;
            return {
              x: mt * mt * from.x + 2 * mt * er * ctrl.x + er * er * to.x,
              y: mt * mt * from.y + 2 * mt * er * ctrl.y + er * er * to.y,
              writing: false,
              traveling: true,
              wave: 0,
            };
          } else {
            setLineReveal(lines[i], 1);
          }
        } else {
          const writeStart = i * segSpan + returnGap * 0.5;
          const t = clamp((p - writeStart) / (1 - writeStart));
          setLineReveal(lines[i], t);
          activeLineIdx = i;
          activeLocalT = t;
          inReturn = false;
        }
      }
    }

    const rect = lines[activeLineIdx].getBoundingClientRect();
    const wave =
      activeLocalT > 0.01 && activeLocalT < 0.99
        ? handwritingWave(activeLocalT, rect.height, seed + activeLineIdx * 3.1)
        : 0;
    return {
      x: rect.left + rect.width * activeLocalT,
      y: rect.top + rect.height * 0.63 + wave,
      writing: p > 0.01 && p < 0.99 && !inReturn,
      traveling: false,
      wave,
    };
  }

  function getHeadingAnchors(el) {
    const lines = getLines(el);
    if (!lines.length) return { start: { x: 0, y: 0 }, end: { x: 0, y: 0 } };
    const first = lines[0].getBoundingClientRect();
    const last = lines[lines.length - 1].getBoundingClientRect();
    return {
      start: { x: first.left, y: first.top + first.height * 0.63 },
      end: { x: last.right, y: last.top + last.height * 0.63 },
    };
  }

  // ---- Build & update document-level curved ink trace SVG ----
  const tracePaths = {
    landingToAbout: null,
    aboutToAcademics: null,
    academicsToSkills: null,
    skillsToContact: null,
  };
  const traceCurves = {};

  function createTracePath(id, gradientId, width = 1.85) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('id', id);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', `url(#${gradientId})`);
    path.setAttribute('stroke-width', String(width));
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    traceLayer.appendChild(path);
    return path;
  }

  function ensureGradient(id, y1, y2, stops) {
    let defs = traceSvg.querySelector('defs');
    if (!defs) {
      defs = document.createElementNS(SVG_NS, 'defs');
      traceSvg.insertBefore(defs, traceSvg.firstChild);
    }
    let grad = defs.querySelector(`#${id}`);
    if (!grad) {
      grad = document.createElementNS(SVG_NS, 'linearGradient');
      grad.setAttribute('id', id);
      grad.setAttribute('gradientUnits', 'userSpaceOnUse');
      defs.appendChild(grad);
    }
    grad.setAttribute('x1', '0');
    grad.setAttribute('x2', '0');
    grad.setAttribute('y1', y1.toFixed(1));
    grad.setAttribute('y2', y2.toFixed(1));
    grad.innerHTML = '';
    stops.forEach(({ offset, color }) => {
      const stop = document.createElementNS(SVG_NS, 'stop');
      stop.setAttribute('offset', `${(clamp(offset) * 100).toFixed(2)}%`);
      stop.setAttribute('stop-color', color);
      grad.appendChild(stop);
    });
  }

  function measureArnavUnderline() {
    if (!arnavUnderlinePath || !headings.arnav) return;
    const svg = document.getElementById('arnav-underline-svg');
    const w = svg.getBoundingClientRect().width || 240;
    const h = 36;
    svg.setAttribute('viewBox', `0 0 ${w.toFixed(1)} ${h}`);
    const d = `M 4,14 C ${(w * 0.28).toFixed(1)},24 ${(w * 0.64).toFixed(1)},8 ${(w - 4).toFixed(1)},15`;
    arnavUnderlinePath.setAttribute('d', d);
    const len = arnavUnderlinePath.getTotalLength();
    arnavUnderlinePath.dataset.length = String(len);
    arnavUnderlinePath.style.strokeDasharray = `${len}`;
    arnavUnderlinePath.style.strokeDashoffset = `${len}`;
  }

  function docPointFromRect(rect, fx = 0, fy = 0.63) {
    return {
      x: rect.left + rect.width * fx + window.scrollX,
      y: rect.top + rect.height * fy + window.scrollY,
    };
  }

  function rebuildDocumentTraces() {
    const docH = document.documentElement.scrollHeight;
    const docW = document.documentElement.clientWidth;
    traceSvg.setAttribute('width', String(docW));
    traceSvg.setAttribute('height', String(docH));
    traceSvg.setAttribute('viewBox', `0 0 ${docW} ${docH}`);

    const aboutTop = sections.about.offsetTop;
    const skillsTop = sections.skills.offsetTop;
    const skillsBottom = skillsTop + sections.skills.offsetHeight;
    const contactTop = sections.contact.offsetTop;

    // 1. Landing -> About Me (Cream -> Ink Black)
    const arnavEnd = restAnchor
      ? docPointFromRect(restAnchor.getBoundingClientRect(), 0.5, 0.5)
      : docPointFromRect(headings.arnav.getBoundingClientRect(), 1.0, 0.65);
    const aboutLine = getLines(headings.about)[0];
    const aboutStart = docPointFromRect(aboutLine.getBoundingClientRect(), 0, 0.63);
    const c1 = buildCurveControls(arnavEnd, aboutStart, 1);
    traceCurves.landingToAbout = c1;
    const split1 = clamp((aboutTop - arnavEnd.y) / Math.max(1, aboutStart.y - arnavEnd.y));
    ensureGradient('grad-l-a', arnavEnd.y, aboutStart.y, [
      { offset: 0, color: 'rgba(217, 84, 30, 0.85)' },
      { offset: Math.max(0, split1 - 0.01), color: 'rgba(17, 17, 17, 0.34)' },
      { offset: Math.min(1, split1 + 0.01), color: 'rgba(243, 238, 227, 0.42)' },
      { offset: 1, color: 'rgba(217, 84, 30, 0.82)' },
    ]);
    if (!tracePaths.landingToAbout) {
      tracePaths.landingToAbout = createTracePath('trace-l-a', 'grad-l-a', 1.85);
    }
    tracePaths.landingToAbout.setAttribute('d', c1.d);

    // 2. About Me -> Academics (inside Page 2 Ink Black spread into Burnt Orange card)
    const aboutEnd = docPointFromRect(aboutLine.getBoundingClientRect(), 1.0, 0.63);
    const acadLine = getLines(headings.academics)[0];
    const acadStart = docPointFromRect(acadLine.getBoundingClientRect(), 0, 0.63);
    const c2 = buildCurveControls(aboutEnd, acadStart, -0.7);
    traceCurves.aboutToAcademics = c2;
    ensureGradient('grad-a-ac', aboutEnd.y, acadStart.y, [
      { offset: 0, color: 'rgba(243, 238, 227, 0.48)' },
      { offset: 0.65, color: 'rgba(217, 84, 30, 0.85)' },
      { offset: 1, color: 'rgba(17, 17, 17, 0.55)' },
    ]);
    if (!tracePaths.aboutToAcademics) {
      tracePaths.aboutToAcademics = createTracePath('trace-a-ac', 'grad-a-ac', 1.8);
    }
    tracePaths.aboutToAcademics.setAttribute('d', c2.d);

    // 3. Academics -> My Skills (Ink Black -> Cream boundary)
    const acadEnd = docPointFromRect(acadLine.getBoundingClientRect(), 1.0, 0.63);
    const skillsLine = getLines(headings.skills)[0];
    const skillsStart = {
      x: skillsLine.getBoundingClientRect().left + window.scrollX,
      y: skillsTop + window.innerHeight * 0.42,
    };
    const c3 = buildCurveControls(acadEnd, skillsStart, 1);
    traceCurves.academicsToSkills = c3;
    const split3 = clamp((skillsTop - acadEnd.y) / Math.max(1, skillsStart.y - acadEnd.y));
    ensureGradient('grad-ac-s', acadEnd.y, skillsStart.y, [
      { offset: 0, color: 'rgba(243, 238, 227, 0.45)' },
      { offset: Math.max(0, split3 - 0.01), color: 'rgba(243, 238, 227, 0.34)' },
      { offset: Math.min(1, split3 + 0.01), color: 'rgba(17, 17, 17, 0.32)' },
      { offset: 1, color: 'rgba(217, 84, 30, 0.72)' },
    ]);
    if (!tracePaths.academicsToSkills) {
      tracePaths.academicsToSkills = createTracePath('trace-ac-s', 'grad-ac-s', 1.85);
    }
    tracePaths.academicsToSkills.setAttribute('d', c3.d);

    // 4. My Skills exit -> Contact (Cream -> Burnt Orange boundary)
    const skillsExit = {
      x: docW * 0.72,
      y: skillsBottom - window.innerHeight * 0.28,
    };
    const contactLine0 = getLines(headings.contact)[0];
    const contactStart = docPointFromRect(contactLine0.getBoundingClientRect(), 0, 0.63);
    const c4 = buildCurveControls(skillsExit, contactStart, -1);
    traceCurves.skillsToContact = c4;
    const split4 = clamp((contactTop - skillsExit.y) / Math.max(1, contactStart.y - skillsExit.y));
    ensureGradient('grad-s-c', skillsExit.y, contactStart.y, [
      { offset: 0, color: 'rgba(17, 17, 17, 0.32)' },
      { offset: Math.max(0, split4 - 0.01), color: 'rgba(17, 17, 17, 0.34)' },
      { offset: Math.min(1, split4 + 0.01), color: 'rgba(243, 238, 227, 0.52)' },
      { offset: 1, color: 'rgba(17, 17, 17, 0.52)' },
    ]);
    if (!tracePaths.skillsToContact) {
      tracePaths.skillsToContact = createTracePath('trace-s-c', 'grad-s-c', 1.85);
    }
    tracePaths.skillsToContact.setAttribute('d', c4.d);

    Object.values(tracePaths).forEach((path) => {
      if (!path) return;
      const len = path.getTotalLength();
      path.dataset.length = String(len);
      path.style.strokeDasharray = `${len}`;
    });

    measureArnavUnderline();
  }

  function setTraceProgress(path, progress) {
    if (!path) return;
    const len = Number(path.dataset.length || 0);
    if (!len) return;
    const p = reducedMotion ? 1 : clamp(progress);
    path.style.strokeDashoffset = `${(len * (1 - p)).toFixed(1)}`;
  }

  // ---- Landing Intro auto-write animation ----
  const INTRO_DURATION_MS = 1950;
  const introStart = performance.now();
  let introComplete = reducedMotion;
  let introProgress = reducedMotion ? 1 : 0;

  let smoothed = {
    x: window.innerWidth * 0.42,
    y: window.innerHeight * 0.5,
    scale: 0.9,
    angle: 36,
    lift: 0,
  };
  let target = { ...smoothed };
  let currentSurface = 'cream';
  let isResting = false;
  let initialized = false;
  let rafId = null;

  function detectPenSurface(x, y) {
    // Active skill card surface check
    const skillCards = document.querySelectorAll('.skill-card.is-active');
    const skillsRect = sections.skills.getBoundingClientRect();
    if (skillsRect.top <= y && skillsRect.bottom >= y) {
      if (skillCards.length) {
        const cardRect = skillCards[0].getBoundingClientRect();
        if (
          x >= cardRect.left - 8 &&
          x <= cardRect.right + 8 &&
          y >= cardRect.top - 8 &&
          y <= cardRect.bottom + 8
        ) {
          return skillCards[0].getAttribute('data-surface') || 'ink';
        }
      }
      return 'cream';
    }

    // Academics Burnt Orange panel inside Page 2
    if (sections.academicsCard) {
      const aRect = sections.academicsCard.getBoundingClientRect();
      if (
        x >= aRect.left - 6 &&
        x <= aRect.right + 6 &&
        y >= aRect.top - 6 &&
        y <= aRect.bottom + 6
      ) {
        return 'orange';
      }
    }

    const list = [sections.contact, sections.about, sections.landing];
    for (const sec of list) {
      const r = sec.getBoundingClientRect();
      if (y >= r.top && y <= r.bottom) {
        return sec.getAttribute('data-surface') || 'cream';
      }
    }
    return 'cream';
  }

  function responsivePenScale(baseScale) {
    const vw = window.innerWidth;
    if (vw < 480) return baseScale * 0.56;
    if (vw < 768) return baseScale * 0.68;
    if (vw < 1080) return baseScale * 0.84;
    return baseScale;
  }

  function computeStateForScroll(now) {
    const scrollY = window.scrollY;
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    if (!introComplete) {
      const elapsed = now - introStart;
      introProgress = clamp(elapsed / INTRO_DURATION_MS);
      if (introProgress >= 1 || scrollY > 18) {
        introProgress = 1;
        introComplete = true;
      }
    }

    const aboutRect = sections.about.getBoundingClientRect();
    const skillsRect = sections.skills.getBoundingClientRect();
    const contactRect = sections.contact.getBoundingClientRect();

    // Scroll progress phases matched to the 4 full-screen spreads:
    // Page 1 -> Page 2
    const tTravelLA = clamp((vh * 0.92 - aboutRect.top) / (vh * 0.52));
    // Write "About Me"
    const tWriteAbout = clamp((vh * 0.68 - aboutRect.top) / (vh * 0.24));
    // Short curve down from "About Me" -> "Academics" inside Page 2
    const tTravelAAc = clamp((vh * 0.42 - aboutRect.top) / (vh * 0.14));
    // Write "Academics" inside the orange card
    const tWriteAcad = clamp((vh * 0.28 - aboutRect.top) / (vh * 0.22));
    // Page 2 -> Page 3 (Skills)
    const tTravelAcS = clamp((vh * 0.92 - skillsRect.top) / (vh * 0.54));
    // Write "My Skills"
    const tWriteSkillsTitle = clamp((vh * 0.68 - skillsRect.top) / (vh * 0.28));
    // Skills sticky track (4 cards)
    const skillsInfo = skillsCtrl.update(scrollY);
    // Page 3 -> Page 4 (Contact)
    const tTravelSC = clamp((vh * 0.92 - contactRect.top) / (vh * 0.54));
    // Write Contact (2-line heading)
    const tWriteContact = clamp((vh * 0.72 - contactRect.top) / (vh * 0.42));

    // Apply document ink trace progress deterministically
    setTraceProgress(tracePaths.landingToAbout, tTravelLA);
    setTraceProgress(tracePaths.aboutToAcademics, tTravelAAc);
    setTraceProgress(tracePaths.academicsToSkills, tTravelAcS);
    setTraceProgress(tracePaths.skillsToContact, tTravelSC);

    // Arnav underline flourish
    if (arnavUnderlinePath) {
      const uLen = Number(arnavUnderlinePath.dataset.length || 0);
      const uProg = reducedMotion ? 1 : clamp((introProgress - 0.62) / 0.32);
      arnavUnderlinePath.style.strokeDashoffset = `${(uLen * (1 - easeOutCubic(uProg))).toFixed(1)}`;
    }

    // Internal dashed arc connecting "My Skills" to active card
    if (skillsTracePath) {
      const sAnchors = getHeadingAnchors(headings.skills);
      const activeTitleEl = headings[`skill${skillsInfo.activeIndex}`];
      if (activeTitleEl && skillsRect.top <= vh && skillsRect.bottom >= 0) {
        const cAnchors = getHeadingAnchors(activeTitleEl);
        const midX = (sAnchors.end.x + cAnchors.start.x) * 0.5;
        skillsTracePath.setAttribute(
          'd',
          `M ${(sAnchors.end.x + 8).toFixed(1)},${sAnchors.end.y.toFixed(1)} Q ${midX.toFixed(1)},${Math.min(sAnchors.end.y, cAnchors.start.y) - 18} ${(cAnchors.start.x - 8).toFixed(1)},${cAnchors.start.y.toFixed(1)}`
        );
      }
    }

    // Heading reveals
    const arnavWriteP = reducedMotion ? 1 : easeInOutCubic(clamp(introProgress / 0.74));
    const arnavPos = applyHeadingWrite(headings.arnav, arnavWriteP, 0.2);

    const aboutPos = applyHeadingWrite(headings.about, tWriteAbout, 1.4);
    const acadPos = applyHeadingWrite(headings.academics, tWriteAcad, 2.1);
    const skillsTitlePos = applyHeadingWrite(headings.skills, tWriteSkillsTitle, 2.9);
    const contactPos = applyHeadingWrite(headings.contact, tWriteContact, 5.5);

    let activeSkillPenPos = null;
    for (let i = 0; i < 4; i++) {
      const el = headings[`skill${i}`];
      if (!el) continue;
      if (reducedMotion) {
        applyHeadingWrite(el, 1, 10 + i);
      } else if (i < skillsInfo.activeIndex) {
        applyHeadingWrite(el, 1, 10 + i);
      } else if (i > skillsInfo.activeIndex) {
        applyHeadingWrite(el, 0, 10 + i);
      } else {
        const writeP = clamp((skillsInfo.slotProgress - 0.08) / 0.52);
        activeSkillPenPos = applyHeadingWrite(el, easeInOutCubic(writeP), 10 + i);
      }
    }

    // Choose fountain pen target
    let nextTarget = { x: vw * 0.5, y: vh * 0.5, scale: 0.62, angle: 44, lift: 0 };
    let restingNow = false;

    function docCurveViewport(curve, t) {
      const pt = cubicBezier(curve.p0, curve.p1, curve.p2, curve.p3, easeInOutCubic(clamp(t)));
      return { x: pt.x - window.scrollX, y: pt.y - scrollY };
    }

    if (tTravelSC > 0.01 && tWriteContact < 0.01) {
      const vp = docCurveViewport(traceCurves.skillsToContact, tTravelSC);
      nextTarget = {
        x: vp.x,
        y: vp.y,
        scale: lerp(0.58, 0.96, tTravelSC),
        angle: lerp(42, 34, tTravelSC),
        lift: 0.85,
      };
    } else if (tWriteContact >= 0.01) {
      if (tWriteContact < 0.995 && contactPos) {
        nextTarget = {
          x: contactPos.x,
          y: contactPos.y,
          scale: contactPos.traveling ? 0.84 : 1.0,
          angle: 36 + contactPos.wave * 0.45,
          lift: contactPos.traveling ? 0.6 : 0,
        };
      } else {
        const end = getHeadingAnchors(headings.contact).end;
        nextTarget = {
          x: Math.min(vw - 26, end.x + 22),
          y: end.y + 4,
          scale: 0.62,
          angle: 44,
          lift: 0.1,
        };
        restingNow = true;
      }
    } else if (skillsInfo.raw >= 0 && tTravelSC <= 0.01) {
      const writeP = clamp((skillsInfo.slotProgress - 0.08) / 0.52);
      const activeTitleEl = headings[`skill${skillsInfo.activeIndex}`];
      const anchors = getHeadingAnchors(activeTitleEl);

      if (writeP > 0.01 && writeP < 0.99 && activeSkillPenPos) {
        nextTarget = {
          x: activeSkillPenPos.x,
          y: activeSkillPenPos.y,
          scale: activeSkillPenPos.traveling ? 0.82 : 0.94,
          angle: 36 + activeSkillPenPos.wave * 0.45,
          lift: activeSkillPenPos.traveling ? 0.55 : 0,
        };
      } else if (writeP <= 0.01) {
        const from =
          skillsInfo.activeIndex === 0
            ? getHeadingAnchors(headings.skills).end
            : { x: anchors.start.x - 36, y: anchors.start.y - 26 };
        const ap = easeInOutCubic(clamp(skillsInfo.slotProgress / 0.08));
        nextTarget = {
          x: lerp(from.x, anchors.start.x, ap),
          y: lerp(from.y, anchors.start.y, ap),
          scale: lerp(0.64, 0.92, ap),
          angle: lerp(42, 36, ap),
          lift: 0.65,
        };
      } else {
        nextTarget = {
          x: Math.min(vw - 28, anchors.end.x + 18),
          y: anchors.end.y + 4,
          scale: 0.58,
          angle: 45,
          lift: 0.12,
        };
        restingNow = true;
      }
    } else if (tTravelAcS > 0.01 && tWriteSkillsTitle < 0.01) {
      const vp = docCurveViewport(traceCurves.academicsToSkills, tTravelAcS);
      nextTarget = {
        x: vp.x,
        y: vp.y,
        scale: lerp(0.6, 0.95, tTravelAcS),
        angle: lerp(44, 35, tTravelAcS),
        lift: 0.85,
      };
    } else if (tWriteSkillsTitle >= 0.01) {
      if (tWriteSkillsTitle < 0.99 && skillsTitlePos) {
        nextTarget = {
          x: skillsTitlePos.x,
          y: skillsTitlePos.y,
          scale: 1.0,
          angle: 36 + skillsTitlePos.wave * 0.45,
          lift: 0,
        };
      } else {
        const end = getHeadingAnchors(headings.skills).end;
        nextTarget = {
          x: Math.min(vw - 28, end.x + 18),
          y: end.y + 4,
          scale: 0.62,
          angle: 44,
          lift: 0.12,
        };
        restingNow = true;
      }
    } else if (tWriteAcad >= 0.01) {
      if (tWriteAcad < 0.99 && acadPos) {
        nextTarget = {
          x: acadPos.x,
          y: acadPos.y,
          scale: 0.92,
          angle: 36 + acadPos.wave * 0.45,
          lift: 0,
        };
      } else {
        const end = getHeadingAnchors(headings.academics).end;
        nextTarget = {
          x: Math.min(vw - 26, end.x + 18),
          y: end.y + 4,
          scale: 0.6,
          angle: 44,
          lift: 0.1,
        };
        restingNow = true;
      }
    } else if (tTravelAAc > 0.01 && tWriteAcad < 0.01) {
      const vp = docCurveViewport(traceCurves.aboutToAcademics, tTravelAAc);
      nextTarget = {
        x: vp.x,
        y: vp.y,
        scale: lerp(0.62, 0.9, tTravelAAc),
        angle: lerp(44, 36, tTravelAAc),
        lift: 0.72,
      };
    } else if (tWriteAbout >= 0.01) {
      if (tWriteAbout < 0.99 && aboutPos) {
        nextTarget = {
          x: aboutPos.x,
          y: aboutPos.y,
          scale: 1.0,
          angle: 36 + aboutPos.wave * 0.45,
          lift: 0,
        };
      } else {
        const end = getHeadingAnchors(headings.about).end;
        nextTarget = {
          x: Math.min(vw - 26, end.x + 22),
          y: end.y + 4,
          scale: 0.62,
          angle: 44,
          lift: 0.1,
        };
        restingNow = true;
      }
    } else if (tTravelLA > 0.01 && tWriteAbout < 0.01) {
      const vp = docCurveViewport(traceCurves.landingToAbout, tTravelLA);
      nextTarget = {
        x: vp.x,
        y: vp.y,
        scale: lerp(0.62, 0.98, tTravelLA),
        angle: lerp(44, 35, tTravelLA),
        lift: 0.85,
      };
    } else {
      const restRect = restAnchor
        ? restAnchor.getBoundingClientRect()
        : headings.arnav.getBoundingClientRect();
      const restPos = restAnchor
        ? { x: restRect.left, y: restRect.top }
        : { x: restRect.right + 18, y: restRect.top + restRect.height * 0.63 };

      if (introProgress < 0.74 && arnavPos) {
        nextTarget = {
          x: arnavPos.x,
          y: arnavPos.y,
          scale: 1.02,
          angle: 35 + arnavPos.wave * 0.45,
          lift: 0,
        };
      } else {
        const settleT = easeOutCubic(clamp((introProgress - 0.74) / 0.26));
        const end = getHeadingAnchors(headings.arnav).end;
        nextTarget = {
          x: lerp(end.x, Math.min(vw - 26, restPos.x + 8), settleT),
          y: lerp(end.y, restPos.y, settleT),
          scale: lerp(1.02, 0.62, settleT),
          angle: lerp(35, 43, settleT),
          lift: lerp(0, 0.12, settleT),
        };
        if (introProgress >= 0.99) restingNow = true;
      }
    }

    const marginX = vw < 580 ? 18 : 12;
    nextTarget.x = clamp(nextTarget.x, marginX, vw - marginX);
    nextTarget.scale = responsivePenScale(nextTarget.scale);

    target = nextTarget;
    isResting = restingNow;
  }

  function renderFrame(now) {
    computeStateForScroll(now);

    if (!initialized || reducedMotion) {
      smoothed = { ...target };
      initialized = true;
    } else {
      const factor = isResting ? 0.14 : 0.22;
      smoothed.x = lerp(smoothed.x, target.x, factor);
      smoothed.y = lerp(smoothed.y, target.y, factor);
      smoothed.scale = lerp(smoothed.scale, target.scale, factor * 0.85);
      smoothed.angle = lerp(smoothed.angle, target.angle, factor * 0.85);
      smoothed.lift = lerp(smoothed.lift, target.lift, 0.14);
    }

    let breathY = 0;
    if (isResting && !reducedMotion && window.scrollY < 40) {
      breathY = Math.sin(now * 0.0024) * 3;
    }

    const drawX = smoothed.x;
    const drawY = smoothed.y + breathY;

    penRig.style.transform = `translate3d(${drawX.toFixed(2)}px, ${drawY.toFixed(2)}px, 0) rotate(${smoothed.angle.toFixed(2)}deg) scale(${smoothed.scale.toFixed(3)})`;

    if (shadowGroup) {
      const shX = 1.5 + smoothed.lift * 10;
      const shY = 2 + smoothed.lift * 14;
      const shOp = Math.max(0.28, 1 - smoothed.lift * 0.48);
      shadowGroup.setAttribute('transform', `translate(${shX.toFixed(1)}, ${shY.toFixed(1)})`);
      shadowGroup.style.opacity = shOp.toFixed(2);
    }

    const surface = detectPenSurface(drawX, drawY);
    if (surface !== currentSurface) {
      currentSurface = surface;
      penRig.setAttribute('data-surface', surface);
    }

    penMenu.updatePosition(drawX, drawY, surface, isResting);

    rafId = requestAnimationFrame(renderFrame);
  }

  let resizeTimer = null;
  function handleResize() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      rebuildDocumentTraces();
    }, 120);
  }

  window.addEventListener('resize', handleResize, { passive: true });
  window.addEventListener('load', rebuildDocumentTraces);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      rebuildDocumentTraces();
    });
  }

  rebuildDocumentTraces();
  rafId = requestAnimationFrame(renderFrame);

  return {
    destroy() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    },
    remeasure: rebuildDocumentTraces,
  };
}
