/* WALKAROUND stage.js - real photo showroom (no 3D/drawn cars) */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));

  const CARS = [
    {
      name: 'Porsche 911 Turbo S',
      views: [
        {
          src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c7/Porsche_992_Turbo_S_1X7A0411.jpg/960px-Porsche_992_Turbo_S_1X7A0411.jpg',
          alt: 'Porsche 911 Turbo S front view',
          creditName: 'Alexander Migl',
          creditFile: 'https://commons.wikimedia.org/wiki/File:Porsche_992_Turbo_S_1X7A0411.jpg'
        },
        {
          src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Porsche_992_Turbo_S_1X7A0413.jpg/960px-Porsche_992_Turbo_S_1X7A0413.jpg',
          alt: 'Porsche 911 Turbo S rear side view',
          creditName: 'Alexander Migl',
          creditFile: 'https://commons.wikimedia.org/wiki/File:Porsche_992_Turbo_S_1X7A0413.jpg'
        }
      ],
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
    },
    {
      name: 'Lamborghini Urus',
      views: [
        {
          src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/98/2019_Lamborghini_Urus%2C_front_7.20.19.jpg/960px-2019_Lamborghini_Urus%2C_front_7.20.19.jpg',
          alt: 'Lamborghini Urus front view',
          creditName: 'Kevauto',
          creditFile: 'https://commons.wikimedia.org/wiki/File:2019_Lamborghini_Urus,_front_7.20.19.jpg'
        },
        {
          src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/2019_Lamborghini_Urus%2C_rear_7.20.19.jpg/960px-2019_Lamborghini_Urus%2C_rear_7.20.19.jpg',
          alt: 'Lamborghini Urus rear view',
          creditName: 'Kevauto',
          creditFile: 'https://commons.wikimedia.org/wiki/File:2019_Lamborghini_Urus,_rear_7.20.19.jpg'
        }
      ],
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
    },
    {
      name: 'Ferrari 296 GTS',
      views: [
        {
          src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Ferrari_296_GTS_DSC_6989.jpg/960px-Ferrari_296_GTS_DSC_6989.jpg',
          alt: 'Ferrari 296 GTS front view',
          creditName: 'Alexander Migl',
          creditFile: 'https://commons.wikimedia.org/wiki/File:Ferrari_296_GTS_DSC_6989.jpg'
        },
        {
          src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Ferrari_296_GTS_DSC_7001.jpg/960px-Ferrari_296_GTS_DSC_7001.jpg',
          alt: 'Ferrari 296 GTS rear view',
          creditName: 'Alexander Migl',
          creditFile: 'https://commons.wikimedia.org/wiki/File:Ferrari_296_GTS_DSC_7001.jpg'
        }
      ],
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
    }
  ];

  let activeIndex = 0;
  let viewIndex = 0; // 0 front, 1 rear

  // pointer/hold state
  let pointerDown = false;
  let pointerId = null;
  let downX = 0;
  let downY = 0;
  let moved = false;
  let holdTimer = null;
  let holdReady = false;
  let dragMode = null; // 'flip' | 'carousel'
  let holdRingAnim = null;

  function init() {
    bind();
    render();
    preload();
  }

  function preload() {
    CARS.forEach((car) => car.views.forEach((v) => { const img = new Image(); img.src = v.src; }));
  }

  function current() { return CARS[activeIndex]; }
  function currentView() { return current().views[viewIndex]; }

  function render(animate) {
    const car = current();
    const view = currentView();
    const photo = $('stagePhoto');
    const alt = $('stagePhotoAlt');
    const name = $('stageCarName');
    const credit = $('stageCredit');
    const err = $('stagePhotoError');
    if (!photo || !car) return;

    name.textContent = car.name;
    err.hidden = true;

    // update image
    if (photo.getAttribute('src') !== view.src) {
      photo.src = view.src;
    }
    photo.alt = view.alt;
    photo.width = 960;
    photo.height = 640;

    // keep alt image as the other view for quick flip
    const other = car.views[viewIndex === 0 ? 1 : 0];
    if (alt) {
      alt.src = other.src;
      alt.alt = '';
    }

    // credit
    credit.innerHTML = 'Photo: <a href="' + escapeHtml(view.creditFile) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(view.creditName) + '</a>, ' +
      '<a href="' + escapeHtml(car.licenseUrl) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(car.license) + '</a>, via Wikimedia Commons. <span class="photo-credit-note">Real photo.</span>';

    // cards / dots
    qa('[data-stage-car]').forEach((btn, i) => {
      const on = i === activeIndex;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    qa('[data-stage-dot]').forEach((dot, i) => {
      const on = i === activeIndex;
      dot.classList.toggle('is-active', on);
      dot.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    // view label + chips
    const label = $('stageViewLabel');
    if (label) label.textContent = viewIndex === 0 ? 'Front' : 'Rear';
    qa('[data-stage-view]').forEach((btn) => {
      const on = Number(btn.getAttribute('data-stage-view')) === viewIndex;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    if (animate) {
      const frame = $('stagePhotoFrame');
      frame.classList.remove('is-turning');
      // force reflow
      void frame.offsetWidth;
      frame.classList.add('is-turning');
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  function goToCar(idx) {
    if (idx < 0 || idx >= CARS.length) return;
    if (idx === activeIndex) { viewIndex = 0; render(true); return; }
    activeIndex = idx;
    viewIndex = 0;
    render(true);
  }

  function setView(nextView, animateFlip) {
    viewIndex = nextView === 1 ? 1 : 0;
    if (animateFlip) {
      const frame = $('stagePhotoFrame');
      frame.classList.remove('is-turning', 'is-flipping', 'is-flipping-back');
      void frame.offsetWidth;
      frame.classList.add('is-flipping');
      setTimeout(() => frame.classList.remove('is-flipping', 'is-flipping-back'), 340);
    }
    render(false);
  }

  function flipView() {
    setView(viewIndex === 0 ? 1 : 0, true);
  }

  function bind() {
    qa('[data-stage-car]').forEach((btn) => {
      btn.addEventListener('click', () => goToCar(Number(btn.getAttribute('data-stage-car'))));
    });
    qa('[data-stage-dot]').forEach((btn) => {
      btn.addEventListener('click', () => goToCar(Number(btn.getAttribute('data-stage-dot'))));
    });
    qa('[data-stage-view]').forEach((btn) => {
      btn.addEventListener('click', () => setView(Number(btn.getAttribute('data-stage-view')), true));
    });

    const shell = $('stageShell');
    if (!shell) return;
    shell.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    shell.addEventListener('contextmenu', (e) => e.preventDefault());

    // image error
    const photo = $('stagePhoto');
    if (photo) {
      photo.addEventListener('error', () => { const e = $('stagePhotoError'); if (e) e.hidden = false; });
      photo.addEventListener('load', () => { const e = $('stagePhotoError'); if (e) e.hidden = true; });
    }

    // keyboard
    document.addEventListener('keydown', (e) => {
      if (window.Router && Router.getCurrent && Router.getCurrent() !== 'home') return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { flipView(); e.preventDefault(); }
    });
  }

  function onPointerDown(e) {
    if (e.button !== 0) return;
    pointerDown = true;
    pointerId = e.pointerId;
    downX = e.clientX;
    downY = e.clientY;
    moved = false;
    holdReady = false;
    dragMode = null;
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      if (!pointerDown || moved) return;
      enterHoldMode();
    }, 500);
    startHoldRing();
  }

  function enterHoldMode() {
    holdReady = true;
    const shell = $('stageShell');
    shell.classList.add('is-holding');
    $('stageHint').textContent = 'Now drag to change car.';
    if (navigator.vibrate) try { navigator.vibrate(18); } catch (err) {}
    try { shell.setPointerCapture(pointerId); } catch (err) {}
  }

  function startHoldRing() {
    const ring = $('stageHoldRing');
    const shell = $('stageShell');
    if (!ring || !shell) return;
    const r = shell.getBoundingClientRect();
    ring.style.display = 'block';
    ring.style.left = (downX - r.left) + 'px';
    ring.style.top = (downY - r.top) + 'px';
    const start = performance.now();
    const step = () => {
      if (!pointerDown || moved || holdReady) { if (!holdReady) hideHoldRing(); return; }
      const p = Math.min(1, (performance.now() - start) / 500);
      ring.style.setProperty('--p', String(p));
      if (p < 1) holdRingAnim = requestAnimationFrame(step);
    };
    if (holdRingAnim) cancelAnimationFrame(holdRingAnim);
    holdRingAnim = requestAnimationFrame(step);
  }
  function hideHoldRing() {
    const ring = $('stageHoldRing');
    if (ring) { ring.style.display = 'none'; ring.style.setProperty('--p', '0'); }
    if (holdRingAnim) { cancelAnimationFrame(holdRingAnim); holdRingAnim = null; }
  }

  function onPointerMove(e) {
    if (!pointerDown) return;
    if (pointerId != null && e.pointerId !== pointerId) return;
    const dx = e.clientX - downX;
    const dy = e.clientY - downY;
    const dist = Math.sqrt(dx*dx + dy*dy);

    if (!holdReady && !moved) {
      if (dist > 8) {
        moved = true;
        clearTimeout(holdTimer);
        hideHoldRing();
        dragMode = 'flip';
        try { $('stageShell').setPointerCapture(pointerId); } catch (err) {}
      } else {
        return;
      }
    }

    if (holdReady) {
      dragMode = 'carousel';
      hideHoldRing();
      // visual hint via transform
      const shell = $('stageShell');
      const w = shell.clientWidth || 400;
      const shift = Math.max(-120, Math.min(120, dx * 0.25));
      shell.style.setProperty('--drag-x', shift + 'px');
    }
  }

  function onPointerUp(e) {
    if (!pointerDown) return;
    if (pointerId != null && e.pointerId !== pointerId) return;
    clearTimeout(holdTimer);
    hideHoldRing();
    const shell = $('stageShell');
    shell.classList.remove('is-holding');
    shell.style.removeProperty('--drag-x');
    $('stageHint').textContent = 'Drag to turn. Hold, then drag, to change car.';

    const dx = e.clientX - downX;
    const w = shell.clientWidth || 400;

    if (holdReady && dragMode === 'carousel') {
      const threshold = w * 0.25;
      if (Math.abs(dx) > threshold) {
        const next = dx < 0 ? (activeIndex + 1) % CARS.length : (activeIndex - 1 + CARS.length) % CARS.length;
        goToCar(next);
      } else {
        render(true); // snap back feel
      }
    } else if (dragMode === 'flip') {
      // every half screen width flips view
      if (Math.abs(dx) > w * 0.15) {
        flipView();
      }
    }

    pointerDown = false;
    pointerId = null;
    holdReady = false;
    dragMode = null;
    moved = false;
  }

  window.Stage = { init, goToCar };
})();