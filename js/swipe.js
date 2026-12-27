/* Swipe screen: one car card at a time. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => (window.App && App.esc ? App.esc(String(s == null ? '' : s)) : String(s == null ? '' : s));

  const CARS = [
    {
      id: 'sample_porsche',
      name: 'Porsche 911 Turbo S',
      year: 2021, miles: 12500, price: '', sample: true,
      front: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Porsche_992_Turbo_S_1X7A0411.jpg/960px-Porsche_992_Turbo_S_1X7A0411.jpg',
      rear:  'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/Porsche_992_Turbo_S_1X7A0413.jpg/960px-Porsche_992_Turbo_S_1X7A0413.jpg',
      creditName: 'Alexander Migl',
      creditFile: 'https://commons.wikimedia.org/wiki/File:Porsche_992_Turbo_S_1X7A0411.jpg',
      creditRear: 'https://commons.wikimedia.org/wiki/File:Porsche_992_Turbo_S_1X7A0413.jpg',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
    },
    {
      id: 'sample_urus',
      name: 'Lamborghini Urus',
      year: 2019, miles: 24000, price: '', sample: true,
      front: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/2019_Lamborghini_Urus%2C_front_7.20.19.jpg/960px-2019_Lamborghini_Urus%2C_front_7.20.19.jpg',
      rear:  'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6c/2019_Lamborghini_Urus%2C_rear_7.20.19.jpg/960px-2019_Lamborghini_Urus%2C_rear_7.20.19.jpg',
      creditName: 'Kevauto',
      creditFile: 'https://commons.wikimedia.org/wiki/File:2019_Lamborghini_Urus,_front_7.20.19.jpg',
      creditRear: 'https://commons.wikimedia.org/wiki/File:2019_Lamborghini_Urus,_rear_7.20.19.jpg',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
    },
    {
      id: 'sample_ferrari',
      name: 'Ferrari 296 GTS',
      year: 2023, miles: 3200, price: '', sample: true,
      front: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/Ferrari_296_GTS_DSC_6989.jpg/960px-Ferrari_296_GTS_DSC_6989.jpg',
      rear:  'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/Ferrari_296_GTS_DSC_7001.jpg/960px-Ferrari_296_GTS_DSC_7001.jpg',
      creditName: 'Alexander Migl',
      creditFile: 'https://commons.wikimedia.org/wiki/File:Ferrari_296_GTS_DSC_6989.jpg',
      creditRear: 'https://commons.wikimedia.org/wiki/File:Ferrari_296_GTS_DSC_7001.jpg',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
    }
  ].filter(c => c.front && c.rear);

  let deck = [];
  let maybe = loadList('wa_maybe');
  let favs = loadList('wa_favs');
  let leftGone = loadList('wa_swipe_left'); // permanently removed unless restored
  let history = []; // {id, dir}
  let topCard = null;
  let busy = false;
  let actionQueue = Promise.resolve();

  function loadList(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; } }
  function saveList(key, arr) { try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {} }
  function has(list, id) { return list.indexOf(id) !== -1; }
  function addUnique(list, id) { if (!has(list, id)) list.push(id); }
  function removeId(list, id) { const i = list.indexOf(id); if (i >= 0) list.splice(i, 1); }
  function byId(id) { return CARS.find(c => c.id === id); }
  function money(n) { return n ? '$' + Number(n).toLocaleString('en-US') : ''; }
  function miles(n) { return (n || n === 0) ? Number(n).toLocaleString('en-US') + ' miles' : ''; }
  function reduceMotion() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  function buildDeck() {
    deck = CARS.filter(c => !has(leftGone, c.id));
    render();
  }

  function resetDeck() {
    deck = CARS.filter(c => !has(leftGone, c.id));
    render();
    App.toast('Back to the start.');
  }

  function render() {
    const stack = $('swipeStack');
    if (!stack) return;
    Array.from(stack.querySelectorAll('.swipe-card')).forEach(n => n.remove());
    const empty = $('swipeEmpty');
    if (!deck.length) {
      if (empty) empty.hidden = false;
      topCard = null;
      renderLists();
      syncBack();
      return;
    }
    if (empty) empty.hidden = true;
    // under card
    if (deck[1]) {
      const under = makeCard(deck[1], true);
      under.style.transform = 'scale(0.94) translateY(14px)';
      under.style.opacity = '0.72';
      stack.appendChild(under);
    }
    const card = makeCard(deck[0], false);
    stack.appendChild(card);
    topCard = card;
    attachDrag(card, deck[0]);
    renderLists();
    syncBack();
  }

  function makeCard(car, isUnder) {
    const el = document.createElement('article');
    el.className = 'swipe-card' + (isUnder ? ' swipe-card-under' : '');
    el.dataset.id = car.id;
    el.dataset.view = 'front';
    const price = car.sample ? 'Sample' : (money(car.price) || 'Price not set');
    const sub = [car.year, miles(car.miles)].filter(Boolean).join(' · ');
    const creditLink = '<a href="' + esc(car.creditFile) + '" target="_blank" rel="noopener noreferrer">' + esc(car.creditName) + '</a>';
    el.innerHTML =
      '<div class="swipe-photo-wrap">' +
        '<img class="swipe-photo" src="' + esc(car.front) + '" alt="' + esc(car.name) + ' front view" loading="eager" decoding="async" draggable="false">' +
        '<div class="swipe-redwash" aria-hidden="true"></div>' +
        '<div class="swipe-stamp swipe-stamp-heart" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" width="132" height="132"><path d="M12 21s-7-4.4-9.3-8.1C.8 10 .9 6.9 3.2 4.7 5.4 2.6 8.9 2.8 11 4.9l1 1 1-1c2.1-2.1 5.6-2.3 7.8-.2 2.3 2.2 2.4 5.3.5 8.2C19 16.6 12 21 12 21z" fill="#ff2f55" stroke="#fff" stroke-width="0.8"/></svg>' +
        '</div>' +
        '<div class="swipe-heart-burst" aria-hidden="true"></div>' +
        '<div class="swipe-stamp swipe-stamp-x" aria-hidden="true"><span>X</span></div>' +
        '<canvas class="swipe-burn" width="600" height="800" aria-hidden="true"></canvas>' +
      '</div>' +
      '<div class="swipe-meta">' +
        '<div class="swipe-meta-top"><span class="swipe-photo-label" data-swipe-label>Front</span><span class="swipe-tap-hint">Tap photo to see rear</span></div>' +
        '<p class="swipe-name">' + esc(car.name) + '</p>' +
        '<p class="swipe-sub">' + esc(sub) + '</p>' +
        '<p class="swipe-price">' + esc(price) + '</p>' +
        '<button class="btn btn-compact swipe-full-btn" type="button" data-full-desc="' + esc(car.id) + '">Full description</button>' +
      '</div>' +
      '<p class="swipe-credit">Photo: ' + creditLink + ', <a href="' + esc(car.licenseUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(car.license) + '</a>, Wikimedia Commons</p>';
    const full = el.querySelector('[data-full-desc]');
    if (full) full.addEventListener('click', (e) => { e.stopPropagation(); openFull(car.id); });
    return el;
  }

  function setView(card, car, view) {
    card.dataset.view = view;
    const img = card.querySelector('.swipe-photo');
    const label = card.querySelector('[data-swipe-label]');
    const credit = card.querySelector('.swipe-credit');
    const rear = view === 'rear';
    if (img) { img.src = rear ? car.rear : car.front; img.alt = car.name + (rear ? ' rear view' : ' front view'); }
    if (label) label.textContent = rear ? 'Rear' : 'Front';
    if (credit) {
      const file = rear ? car.creditRear : car.creditFile;
      credit.innerHTML = 'Photo: <a href="' + esc(file) + '" target="_blank" rel="noopener noreferrer">' + esc(car.creditName) + '</a>, <a href="' + esc(car.licenseUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(car.license) + '</a>, Wikimedia Commons';
    }
  }

  function attachDrag(card, car) {
    let startX = 0, startY = 0, dx = 0, dy = 0, active = false;
    let lastX = 0, lastT = 0, vx = 0;
    let rafId = 0;
    const heart = card.querySelector('.swipe-stamp-heart');
    const xstamp = card.querySelector('.swipe-stamp-x');

    function underCard() { return card.parentElement ? card.parentElement.querySelector('.swipe-card-under') : null; }
    function applyFrame() {
      rafId = 0;
      if (!active || busy) return;
      const rot = clamp(dx * 0.045, -16, 16);
      const lift = clamp(Math.abs(dx) / 600, 0, 1);
      const ty = dy * 0.22 - lift * 8;
      card.style.transform = 'translate3d(' + dx + 'px,' + ty + 'px,0) rotate(' + rot + 'deg)';
      card.style.boxShadow = '0 ' + (10 + lift * 28) + 'px ' + (28 + lift * 40) + 'px rgba(0,0,0,' + (0.18 + lift * 0.18) + ')';
      const p = Math.min(1, Math.abs(dx) / 110);
      if (heart) { heart.style.opacity = dx > 0 ? String(p) : '0'; heart.style.transform = 'translate(-50%,-50%) scale(' + (0.65 + p * 0.45) + ')'; }
      if (xstamp) { xstamp.style.opacity = dx < 0 ? String(p) : '0'; xstamp.style.transform = 'translate(-50%,-50%) scale(' + (0.75 + p * 0.25) + ') rotate(' + clamp(dx * -0.02, -6, 6) + 'deg)'; }
      const under = underCard();
      if (under) {
        const up = 0.94 + p * 0.06;
        const uy = 14 - p * 14;
        under.style.transform = 'scale(' + up + ') translateY(' + uy + 'px)';
        under.style.opacity = String(0.72 + p * 0.28);
      }
    }
    function schedule() { if (!rafId) rafId = requestAnimationFrame(applyFrame); }

    function onDown(e) {
      if (busy) return;
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest('[data-full-desc]') || e.target.closest('a')) return;
      active = true;
      startX = e.clientX; startY = e.clientY; dx = 0; dy = 0;
      lastX = e.clientX; lastT = performance.now(); vx = 0;
      card.setPointerCapture(e.pointerId);
      card.classList.add('is-dragging');
      card.classList.remove('is-anim');
      card.style.transition = 'none';
    }
    function onMove(e) {
      if (!active || busy) return;
      const now = performance.now();
      const dt = Math.max(1, now - lastT);
      vx = (e.clientX - lastX) / dt * 16; // px per ~frame
      lastX = e.clientX; lastT = now;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      schedule();
    }
    function onUp() {
      if (!active || busy) return;
      active = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      card.classList.remove('is-dragging');
      const moved = Math.abs(dx) > 8 || Math.abs(dy) > 8;
      if (!moved) {
        springBack(card, heart, xstamp);
        setView(card, car, card.dataset.view === 'rear' ? 'front' : 'rear');
        return;
      }
      const threshold = card.offsetWidth * 0.33;
      if (dx > threshold || (dx > 40 && vx > 8)) queueAction(() => commitRight(card, car));
      else if (dx < -threshold || (dx < -40 && vx < -8)) queueAction(() => commitLeft(card, car));
      else springBack(card, heart, xstamp);
    }
    card.addEventListener('pointerdown', onDown);
    card.addEventListener('pointermove', onMove);
    card.addEventListener('pointerup', onUp);
    card.addEventListener('pointercancel', onUp);
  }

  function springBack(card, heart, xstamp) {
    const under = card.parentElement ? card.parentElement.querySelector('.swipe-card-under') : null;
    if (reduceMotion()) {
      card.style.transition = 'transform 160ms ease, opacity 160ms ease';
      card.style.transform = '';
      card.style.boxShadow = '';
      if (heart) heart.style.opacity = '0';
      if (xstamp) xstamp.style.opacity = '0';
      if (under) { under.style.transform = 'scale(0.94) translateY(14px)'; under.style.opacity = '0.72'; }
      return;
    }
    // small overshoot settle
    card.style.transition = 'transform 420ms cubic-bezier(.22,1.28,.36,1), box-shadow 320ms ease';
    card.style.transform = 'translate3d(0,0,0) rotate(0deg)';
    card.style.boxShadow = '';
    if (heart) { heart.style.transition = 'opacity 180ms ease, transform 220ms ease'; heart.style.opacity = '0'; heart.style.transform = 'translate(-50%,-50%) scale(0.7)'; }
    if (xstamp) { xstamp.style.transition = 'opacity 180ms ease, transform 220ms ease'; xstamp.style.opacity = '0'; xstamp.style.transform = 'translate(-50%,-50%) scale(0.8)'; }
    if (under) { under.style.transition = 'transform 320ms cubic-bezier(.2,.8,.2,1), opacity 320ms ease'; under.style.transform = 'scale(0.94) translateY(14px)'; under.style.opacity = '0.72'; }
    setTimeout(() => {
      card.style.transition = '';
      if (heart) heart.style.transition = '';
      if (xstamp) xstamp.style.transition = '';
      if (under) under.style.transition = '';
    }, 450);
  }

  function queueAction(fn) {
    actionQueue = actionQueue.then(fn).catch(() => {});
    return actionQueue;
  }

  function popHeart(card) {
    const heart = card.querySelector('.swipe-stamp-heart');
    const wash = card.querySelector('.swipe-redwash');
    const burst = card.querySelector('.swipe-heart-burst');
    if (!heart) return Promise.resolve();
    if (reduceMotion()) {
      heart.style.opacity = '1';
      heart.style.transform = 'translate(-50%,-50%) scale(1)';
      if (wash) wash.style.opacity = '0.18';
      return wait(220);
    }
    heart.style.transition = 'none';
    heart.style.opacity = '1';
    heart.style.transform = 'translate(-50%,-50%) scale(0)';
    if (wash) { wash.style.transition = 'opacity 260ms ease'; wash.style.opacity = '0.22'; }
    // burst small hearts
    if (burst) {
      burst.innerHTML = '';
      for (let i = 0; i < 10; i++) {
        const s = document.createElement('span');
        s.className = 'swipe-mini-heart';
        const angle = (Math.PI * 2 * i) / 10;
        const dist = 50 + Math.random() * 45;
        s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
        s.style.setProperty('--dy', (-Math.sin(angle) * dist - 30 - Math.random() * 30) + 'px');
        s.style.setProperty('--rot', (Math.random() * 60 - 30) + 'deg');
        s.style.animationDelay = (Math.random() * 60) + 'ms';
        burst.appendChild(s);
      }
    }
    return new Promise(resolve => {
      requestAnimationFrame(() => {
        heart.style.transition = 'transform 260ms cubic-bezier(.2,1.4,.4,1), opacity 120ms ease';
        heart.style.transform = 'translate(-50%,-50%) scale(1.25)';
      });
      setTimeout(() => { heart.style.transition = 'transform 160ms cubic-bezier(.3,.8,.3,1)'; heart.style.transform = 'translate(-50%,-50%) scale(1)'; }, 260);
      // beat once
      setTimeout(() => { heart.style.transition = 'transform 120ms ease'; heart.style.transform = 'translate(-50%,-50%) scale(1.12)'; }, 460);
      setTimeout(() => { heart.style.transition = 'transform 140ms ease'; heart.style.transform = 'translate(-50%,-50%) scale(1)'; }, 580);
      setTimeout(() => { if (wash) wash.style.opacity = '0'; resolve(); }, 700);
    });
  }

  function showX(card) {
    const xstamp = card.querySelector('.swipe-stamp-x');
    if (!xstamp) return Promise.resolve();
    xstamp.style.transition = 'none';
    xstamp.style.opacity = '1';
    xstamp.style.transform = 'translate(-50%,-50%) scale(1.35) rotate(-6deg)';
    if (reduceMotion()) { xstamp.style.transform = 'translate(-50%,-50%) scale(1)'; return wait(150); }
    return new Promise(resolve => {
      requestAnimationFrame(() => {
        xstamp.style.transition = 'transform 140ms cubic-bezier(.2,1.3,.4,1)';
        xstamp.style.transform = 'translate(-50%,-50%) scale(1) rotate(0deg)';
      });
      // tiny shake
      setTimeout(() => { xstamp.style.transition = 'transform 50ms linear'; xstamp.style.transform = 'translate(-52%,-50%) scale(1) rotate(-2deg)'; }, 140);
      setTimeout(() => { xstamp.style.transform = 'translate(-48%,-49%) scale(1) rotate(2deg)'; }, 190);
      setTimeout(() => { xstamp.style.transform = 'translate(-50%,-50%) scale(1) rotate(0deg)'; resolve(); }, 240);
    });
  }

  function burnCard(card, reverse) {
    if (reduceMotion()) {
      const wrap = card.querySelector('.swipe-photo-wrap');
      if (wrap) { wrap.style.transition = 'opacity 180ms ease'; wrap.style.opacity = reverse ? '1' : '0.2'; }
      return wait(220);
    }
    const canvas = card.querySelector('.swipe-burn');
    const wrap = card.querySelector('.swipe-photo-wrap');
    if (!canvas || !wrap) return Promise.resolve();
    const w = canvas.width = 600;
    const h = canvas.height = 800;
    const ctx = canvas.getContext('2d');
    canvas.style.opacity = '1';
    const particles = [];
    const smoke = [];
    const start = performance.now();
    const dur = 1200;
    // precompute noise for jagged edge
    const noise = [];
    for (let i = 0; i <= 60; i++) noise.push(Math.random());
    function edgeY(base, x) {
      const i = x / w * 60;
      const i0 = Math.floor(i), i1 = Math.min(60, i0 + 1);
      const f = i - i0;
      const n = noise[i0] * (1 - f) + noise[i1] * f;
      const jag = Math.sin(x * 0.08 + base * 0.02) * 22 + Math.sin(x * 0.23 + base * 0.05) * 12 + (n - 0.5) * 34;
      return base + jag;
    }
    return new Promise(resolve => {
      function frame(now) {
        const raw = Math.min(1, (now - start) / dur);
        const t = reverse ? (1 - raw) : raw;
        const ease = t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2) / 2;
        ctx.clearRect(0,0,w,h);
        // burn starts from a bottom corner (left) and eats upward/diagonally
        const burnLine = h + 40 - ease * (h + 160);
        const cornerBias = (x) => (1 - x / w) * 80 * (1 - ease * 0.5);

        // char/ash region (fully burnt)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, h); ctx.lineTo(0, edgeY(burnLine + 20, 0) - cornerBias(0));
        for (let x = 0; x <= w; x += 10) ctx.lineTo(x, edgeY(burnLine + 18, x) - cornerBias(x));
        ctx.lineTo(w, h); ctx.closePath();
        ctx.fillStyle = 'rgba(10,8,8,0.96)';
        ctx.fill();
        ctx.restore();

        // hot edge gradient
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, h); ctx.lineTo(0, edgeY(burnLine, 0) - cornerBias(0));
        for (let x = 0; x <= w; x += 10) ctx.lineTo(x, edgeY(burnLine, x) - cornerBias(x));
        ctx.lineTo(w, h); ctx.closePath();
        ctx.clip();
        const grad = ctx.createLinearGradient(0, burnLine - 90, 0, burnLine + 80);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.25, 'rgba(255,255,210,0.95)'); // white-yellow line
        grad.addColorStop(0.42, 'rgba(255,150,30,0.9)');   // orange
        grad.addColorStop(0.6, 'rgba(200,30,0,0.85)');     // red
        grad.addColorStop(0.82, 'rgba(35,12,8,0.95)');     // black char
        grad.addColorStop(1, 'rgba(10,6,5,0.98)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, burnLine - 120, w, h - (burnLine - 120));
        ctx.restore();

        // flames flicker above the edge
        for (let i = 0; i < 10; i++) {
          const fx = (i / 10) * w + Math.random() * 40;
          const fy = edgeY(burnLine, fx) - cornerBias(fx);
          const fh = 18 + Math.random() * 40 * (1 - Math.abs(t - 0.5) * 0.8);
          const fw = 6 + Math.random() * 10;
          const flick = Math.sin(now * 0.02 + i) * 6;
          const fg = ctx.createLinearGradient(fx, fy - fh, fx, fy + 6);
          fg.addColorStop(0, 'rgba(255,255,180,0)');
          fg.addColorStop(0.3, 'rgba(255,220,80,0.85)');
          fg.addColorStop(0.7, 'rgba(255,100,20,0.75)');
          fg.addColorStop(1, 'rgba(120,20,0,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.ellipse(fx + flick, fy - fh * 0.4, fw, fh * 0.6, flick * 0.02, 0, Math.PI * 2);
          ctx.fill();
        }

        // embers
        for (let i = 0; i < 3; i++) {
          const ex = Math.random() * w;
          particles.push({ x: ex, y: edgeY(burnLine, ex) - cornerBias(ex) + Math.random() * 10, vx: (Math.random()-0.5)*1.6, vy: -1.2 - Math.random()*2.4, life: 1, r: 1.5 + Math.random()*2.5 });
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx + Math.sin(now * 0.01 + i) * 0.3; p.y += p.vy; p.life -= 0.018;
          if (p.life <= 0) { particles.splice(i,1); continue; }
          ctx.fillStyle = 'rgba(255,' + Math.floor(120 + p.life*120) + ',40,' + (p.life*0.9) + ')';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill();
        }

        // smoke
        if (Math.random() < 0.4) {
          const sx = Math.random() * w;
          smoke.push({ x: sx, y: edgeY(burnLine, sx) - 20, vx: (Math.random()-0.5)*0.6, vy: -0.8 - Math.random()*1.2, life: 1, r: 8 + Math.random()*14 });
        }
        for (let i = smoke.length - 1; i >= 0; i--) {
          const s = smoke[i];
          s.x += s.vx; s.y += s.vy; s.life -= 0.008; s.r += 0.25;
          if (s.life <= 0) { smoke.splice(i,1); continue; }
          ctx.fillStyle = 'rgba(90,85,80,' + (s.life * 0.18) + ')';
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI*2); ctx.fill();
        }

        // reveal next card through burnt holes by making the wrap transparent where burnt
        // We approximate by fading/curling the wrap and letting the canvas dark area cover it.
        // To make "burnt part really gone, see next card through holes", punch holes using destination-out on the image area.
        // Since the photo is a DOM <img> (not on canvas), we simulate by clipping the wrap with a CSS mask-like gradient via clip-path steps is hard.
        // Practical approach: progressively clip the image from bottom up with an uneven edge.
        const clipY = Math.max(0, burnLine - 10);
        // Build an uneven clip polygon
        const points = ['0% 0%', '100% 0%', '100% ' + ((clipY / h) * 100) + '%'];
        for (let x = w; x >= 0; x -= 30) {
          const y = edgeY(burnLine - 10, x) - cornerBias(x);
          points.push(((x / w) * 100).toFixed(2) + '% ' + (Math.max(0, y) / h * 100).toFixed(2) + '%');
        }
        points.push('0% ' + ((edgeY(burnLine - 10, 0) - cornerBias(0)) / h * 100).toFixed(2) + '%');
        wrap.style.clipPath = 'polygon(' + points.join(',') + ')';
        wrap.style.webkitClipPath = wrap.style.clipPath;
        wrap.style.transformOrigin = 'bottom center';
        wrap.style.transform = 'perspective(700px) rotateX(' + (ease * 5) + 'deg)';
        wrap.style.filter = 'brightness(' + (1 - ease * 0.45) + ') sepia(' + (ease * 0.35) + ')';

        if (raw < 1) requestAnimationFrame(frame);
        else {
          if (!reverse) { wrap.style.opacity = '0'; wrap.style.clipPath = 'none'; }
          else { wrap.style.opacity = '1'; wrap.style.clipPath = 'none'; wrap.style.transform = ''; wrap.style.filter = ''; }
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });
  }

  async function commitRight(card, car) {
    if (busy) return; busy = true; syncBack();
    await popHeart(card);
    addUnique(maybe, car.id); saveList('wa_maybe', maybe);
    history.push({ id: car.id, dir: 'right' });
    deck = deck.filter(c => c.id !== car.id);
    const under = card.parentElement ? card.parentElement.querySelector('.swipe-card-under') : null;
    if (under) { under.style.transition = 'transform 260ms cubic-bezier(.2,.8,.2,1), opacity 260ms ease'; under.style.transform = 'scale(1) translateY(0)'; under.style.opacity = '1'; }
    if (!reduceMotion()) {
      card.style.transition = 'transform 420ms cubic-bezier(.2,.8,.2,1), opacity 320ms ease';
      // curve away to the right
      card.style.transform = 'translate3d(' + (window.innerWidth + card.offsetWidth) + 'px,' + (-40 + Math.random()*30) + 'px,0) rotate(22deg)';
      card.style.opacity = '0';
      await wait(420);
    } else {
      card.style.transition = 'opacity 180ms ease'; card.style.opacity = '0'; await wait(180);
    }
    busy = false;
    render();
  }

  async function commitLeft(card, car) {
    if (busy) return; busy = true; syncBack();
    await showX(card);
    await burnCard(card, false);
    addUnique(leftGone, car.id); saveList('wa_swipe_left', leftGone);
    removeId(maybe, car.id); saveList('wa_maybe', maybe);
    removeId(favs, car.id); saveList('wa_favs', favs);
    history.push({ id: car.id, dir: 'left' });
    deck = deck.filter(c => c.id !== car.id);
    busy = false;
    render();
  }

  function act(dir) {
    if (busy || !deck.length) return;
    const car = deck[0];
    const card = topCard;
    if (!card) return;
    if (dir > 0) queueAction(() => commitRight(card, car));
    else queueAction(() => commitLeft(card, car));
  }

  async function goBack() {
    if (busy || !history.length) return;
    const last = history.pop();
    if (!last) return;
    busy = true; syncBack();
    const car = byId(last.id);
    if (last.dir === 'left') {
      // undo burn: bring the card back and rebuild (reverse burn)
      removeId(leftGone, last.id); saveList('wa_swipe_left', leftGone);
      if (car && !has(leftGone, car.id)) {
        deck = deck.filter(c => c.id !== car.id);
        deck.unshift(car);
        render();
        const card = topCard;
        if (card && !reduceMotion()) {
          // show as "rebuilding": start charred then reverse
          const wrap = card.querySelector('.swipe-photo-wrap');
          const xstamp = card.querySelector('.swipe-stamp-x');
          if (xstamp) { xstamp.style.opacity = '1'; }
          if (wrap) { wrap.style.opacity = '0.15'; }
          await burnCard(card, true);
          if (xstamp) { xstamp.style.transition = 'opacity 200ms ease'; xstamp.style.opacity = '0'; }
          if (wrap) { wrap.style.transition = 'opacity 200ms ease'; wrap.style.opacity = '1'; wrap.style.clipPath='none'; wrap.style.transform=''; wrap.style.filter=''; }
          await wait(220);
        } else if (card) {
          const wrap = card.querySelector('.swipe-photo-wrap');
          const xstamp = card.querySelector('.swipe-stamp-x');
          if (xstamp) xstamp.style.opacity = '0';
          if (wrap) { wrap.style.opacity = '1'; wrap.style.clipPath='none'; }
        }
      }
    } else {
      // undo like: fly card back in from right
      removeId(maybe, last.id); saveList('wa_maybe', maybe);
      if (car) {
        deck = deck.filter(c => c.id !== car.id);
        deck.unshift(car);
        render();
        const card = topCard;
        if (card && !reduceMotion()) {
          card.style.transition = 'none';
          card.style.transform = 'translate3d(' + (window.innerWidth + 100) + 'px,-30px,0) rotate(18deg)';
          card.style.opacity = '0.4';
          // force reflow
          card.offsetHeight; // eslint-disable-line no-unused-expressions
          card.style.transition = 'transform 420ms cubic-bezier(.2,.9,.2,1), opacity 300ms ease';
          card.style.transform = 'translate3d(0,0,0) rotate(0deg)';
          card.style.opacity = '1';
          await wait(440);
          card.style.transition = '';
        }
      }
    }
    busy = false;
    render();
  }

  function favoriteTop() {
    if (!deck.length) return;
    const car = deck[0];
    if (has(favs, car.id)) { removeId(favs, car.id); saveList('wa_favs', favs); App.toast('Removed from favorites.'); }
    else { addUnique(favs, car.id); saveList('wa_favs', favs); App.toast('Saved to favorites.'); }
    renderLists();
  }

  function openFull(id) { openInfo(id); }
  function openInfo(id) {
    const cid = id || (deck[0] && deck[0].id);
    if (!cid) return;
    if (window.Find && typeof Find.openCar === 'function') Find.openCar(cid);
  }

  function renderLists() {
    renderList('swipeMaybeList', maybe, (id) => { removeId(maybe, id); saveList('wa_maybe', maybe); renderLists(); });
    renderList('swipeFavList', favs, (id) => { removeId(favs, id); saveList('wa_favs', favs); renderLists(); });
    syncBack();
  }

  function renderList(hostId, list, onRemove) {
    const host = $(hostId);
    if (!host) return;
    const items = list.map(byId).filter(Boolean);
    if (!items.length) { host.innerHTML = '<p class="swipe-list-empty">No cars yet.</p>'; return; }
    host.innerHTML = items.map(c => '<div class="swipe-list-item"><span class="swipe-list-name">' + esc(c.name) + '</span><button class="swipe-list-remove" type="button" data-remove-id="' + esc(c.id) + '">Remove</button></div>').join('');
    host.querySelectorAll('[data-remove-id]').forEach(btn => {
      btn.addEventListener('click', () => onRemove(btn.getAttribute('data-remove-id')));
    });
  }

  function syncBack() {
    const b = $('swipeBack');
    if (b) b.disabled = history.length === 0 || busy;
  }

  function restoreRemoved() {
    leftGone = [];
    saveList('wa_swipe_left', leftGone);
    buildDeck();
    App.toast('Removed cars are back.');
  }

  function bind() {
    const no = $('swipeNo');
    const yes = $('swipeMaybe');
    const info = $('swipeInfo');
    const fav = $('swipeFav');
    const restart = $('swipeRestart');
    const restartEmpty = $('swipeRestartEmpty');
    const showListEmpty = $('swipeShowListEmpty');
    const back = $('swipeBack');
    if (no) no.addEventListener('click', () => act(-1));
    if (yes) yes.addEventListener('click', () => act(1));
    if (info) info.addEventListener('click', () => openInfo());
    if (fav) fav.addEventListener('click', favoriteTop);
    if (restart) restart.addEventListener('click', resetDeck);
    if (restartEmpty) restartEmpty.addEventListener('click', resetDeck);
    if (showListEmpty) showListEmpty.addEventListener('click', () => { const el = $('swipeMaybeList'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    if (back) back.addEventListener('click', () => queueAction(goBack));

    document.addEventListener('keydown', (e) => {
      const route = window.Router && Router.getCurrent ? Router.getCurrent() : '';
      if (route !== 'swipe') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); act(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); act(1); }
    });
  }

  function init() {
    bind();
    buildDeck();
    // settings hook for restoring removed cars
    const restoreBtn = document.getElementById('btnRestoreRemoved');
    if (restoreBtn) restoreBtn.addEventListener('click', restoreRemoved);
  }

  window.Swipe = { init, render, resetDeck, restoreRemoved };
})();