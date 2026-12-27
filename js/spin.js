/* WALKAROUND spin.js - 360 spin viewer (photo frames) */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => App.esc(s);

  let car = null;
  let frames = [];
  let frameIndex = 0;
  let playing = false;
  let playTimer = null;
  let dragging = false;
  let dragStartX = 0;
  let dragStartIndex = 0;
  let velocity = 0;
  let lastX = 0;
  let lastT = 0;
  let inertiaId = null;
  let zoom = 1;
  let addHotspotMode = false;

  function getCanvas() { return $('spinCanvas'); }
  function getStage() { return $('spinStage'); }

  async function openForCar(id) {
    car = await DB.getCar(id);
    if (!car) { App.toast('Car not found.'); return; }
    App.setActiveCarId(car.id);
    frames = (car.outsideShots || []).filter(Boolean);
    frameIndex = 0;
    zoom = 1;
    $('spinZoom').value = 100;
    $('spinSampleBadge').hidden = !car.isSample;
    $('spinTitle').textContent = App.carTitle(car) + ' - 360 spin';
    renderHotspots();
    renderInsideTour();
    draw();
    Router.show('spin');
  }

  function draw() {
    const canvas = getCanvas();
    const stage = getStage();
    if (!canvas || !stage) return;
    const w = stage.clientWidth || 800;
    const h = Math.max(320, Math.round(w * 0.62));
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
    // bg
    const g = ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#1a1d24'); g.addColorStop(1,'#090a0d');
    ctx.fillStyle = g; ctx.fillRect(0,0,w,h);

    if (!frames.length) {
      $('spinEmpty').style.display = 'flex';
      ctx.fillStyle = '#a7adba';
      ctx.font = '16px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Add at least 6 outside photos to see the 360 spin.', w/2, h/2);
      return;
    }
    $('spinEmpty').style.display = 'none';
    const frame = frames[((frameIndex % frames.length) + frames.length) % frames.length];
    if (!frame._img) {
      const img = new Image();
      img.onload = () => { frame._img = img; draw(); };
      img.src = frame.dataUrl;
      // draw placeholder
      ctx.fillStyle = '#8a909a'; ctx.textAlign='center'; ctx.font='14px Segoe UI'; ctx.fillText('Loading...', w/2, h/2);
      return;
    }
    const img = frame._img;
    // cover fit with zoom
    const iw = img.width, ih = img.height;
    const scale = Math.max(w/iw, h/ih) * zoom;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(0,0,w,h); ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    // subtle vignette
    const vg = ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*0.2, w/2,h/2, Math.max(w,h)*0.7);
    vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,0.45)');
    ctx.fillStyle = vg; ctx.fillRect(0,0,w,h);
    // frame label
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, 14, h-44, 110, 30, 8); ctx.fill();
    ctx.fillStyle = '#C8102E';
    ctx.font = '700 13px Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Frame ' + (((frameIndex%frames.length)+frames.length)%frames.length + 1) + ' / ' + frames.length, 24, h-24);

    positionHotspotLayer();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
  }

  function setFrame(i) {
    if (!frames.length) return;
    frameIndex = ((i % frames.length) + frames.length) % frames.length;
    draw();
  }

  function startPlay() {
    if (!frames.length) return;
    playing = true;
    $('spinPlayPauseText').textContent = 'Pause';
    stopInertia();
    clearInterval(playTimer);
    playTimer = setInterval(() => { setFrame(frameIndex + 1); }, 120);
  }
  function stopPlay() {
    playing = false;
    $('spinPlayPauseText').textContent = 'Play spin';
    clearInterval(playTimer); playTimer = null;
  }
  function togglePlay() { playing ? stopPlay() : startPlay(); }

  function stopInertia() { if (inertiaId) { cancelAnimationFrame(inertiaId); inertiaId = null; } }

  function onPointerDown(e) {
    if (!frames.length) return;
    if (addHotspotMode) { placeHotspot(e); return; }
    dragging = true;
    dragStartX = e.clientX;
    lastX = e.clientX;
    lastT = performance.now();
    dragStartIndex = frameIndex;
    velocity = 0;
    stopPlay();
    stopInertia();
    getStage().setPointerCapture && getStage().setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    const w = getStage().clientWidth || 600;
    const framesMoved = (dx / w) * frames.length;
    const newIndex = Math.round(dragStartIndex - framesMoved);
    const now = performance.now();
    const dt = now - lastT;
    if (dt > 0) velocity = (e.clientX - lastX) / dt;
    lastX = e.clientX; lastT = now;
    setFrame(newIndex);
  }
  function onPointerUp() {
    if (!dragging) return;
    dragging = false;
    // inertia
    let v = velocity * 16; // px per frame-ish
    const w = getStage().clientWidth || 600;
    function step() {
      if (Math.abs(v) < 0.3) return;
      const framesDelta = (v / w) * frames.length * 0.15;
      frameIndex = frameIndex - framesDelta;
      draw();
      v *= 0.94;
      inertiaId = requestAnimationFrame(step);
    }
    if (Math.abs(v) > 1) step();
  }

  function placeHotspot(e) {
    if (!car || !frames.length) return;
    const rect = getCanvas().getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const note = window.prompt('Note for this spot (for example: "New tyres" or "Small scratch"):', 'New tyres');
    if (!note) { addHotspotMode = false; $('spinAddHotspot').classList.remove('is-active'); return; }
    car.hotspots = car.hotspots || [];
    car.hotspots.push({ id: DB.uid(), frameIndex: ((frameIndex%frames.length)+frames.length)%frames.length, x, y, note: note.slice(0, 60) });
    DB.saveCar(car).then(() => { renderHotspots(); draw(); App.toast('Note added.'); });
    addHotspotMode = false;
    $('spinAddHotspot').classList.remove('is-active');
  }

  function renderHotspots() {
    const host = $('hotspotList');
    const empty = $('hotspotEmpty');
    const list = (car && car.hotspots) || [];
    if (!host) return;
    host.innerHTML = list.map(h => '<div class="hotspot-item"><button class="hotspot-jump" type="button" data-hotspot-jump="' + esc(h.id) + '"><span class="hotspot-note">' + esc(h.note) + '</span><span class="hotspot-meta">Frame ' + (h.frameIndex+1) + '</span></button><button class="chip-btn" type="button" data-hotspot-del="' + esc(h.id) + '">Remove</button></div>').join('');
    empty.style.display = list.length ? 'none' : 'block';
    host.querySelectorAll('[data-hotspot-jump]').forEach(btn => btn.addEventListener('click', () => {
      const h = list.find(x => x.id === btn.getAttribute('data-hotspot-jump'));
      if (h) { setFrame(h.frameIndex); }
    }));
    host.querySelectorAll('[data-hotspot-del]').forEach(btn => btn.addEventListener('click', async () => {
      car.hotspots = (car.hotspots||[]).filter(x => x.id !== btn.getAttribute('data-hotspot-del'));
      await DB.saveCar(car); renderHotspots(); draw();
    }));
    positionHotspotLayer();
  }

  function positionHotspotLayer() {
    const layer = $('spinHotspotLayer');
    if (!layer || !frames.length) { if(layer) layer.innerHTML=''; return; }
    const list = (car && car.hotspots) || [];
    const cur = ((frameIndex%frames.length)+frames.length)%frames.length;
    const visible = list.filter(h => h.frameIndex === cur);
    layer.innerHTML = visible.map(h => '<button class="hotspot-pin" style="left:' + (h.x*100) + '%;top:' + (h.y*100) + '%" data-hotspot-jump="' + esc(h.id) + '" aria-label="' + esc(h.note) + '"><span></span></button>').join('');
    layer.querySelectorAll('[data-hotspot-jump]').forEach(btn => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const h = list.find(x => x.id === btn.getAttribute('data-hotspot-jump'));
      if (h) App.toast(h.note);
    }));
  }

  function renderInsideTour() {
    const img = $('insideTourImg');
    const empty = $('insideTourEmpty');
    const cap = $('insideTourCaption');
    const dots = $('insideTourDots');
    if (!img) return;
    const shots = (car && car.insideShots) || [];
    if (!shots.length) {
      img.style.display = 'none';
      empty.style.display = 'flex';
      cap.textContent = '';
      dots.innerHTML = '';
      return;
    }
    let idx = Number(img.dataset.idx || 0);
    if (idx >= shots.length) idx = 0;
    img.dataset.idx = String(idx);
    img.style.display = 'block';
    img.src = shots[idx].dataUrl;
    img.alt = shots[idx].label || 'Inside photo';
    empty.style.display = 'none';
    cap.textContent = (shots[idx].label || 'Inside') + (shots[idx].note ? ' - ' + shots[idx].note : '');
    dots.innerHTML = shots.map((_,i)=>'<button class="tour-dot' + (i===idx?' is-active':'') + '" data-tour-dot="' + i + '" aria-label="Photo ' + (i+1) + '"></button>').join('');
    dots.querySelectorAll('[data-tour-dot]').forEach(b => b.addEventListener('click', () => { img.dataset.idx = b.getAttribute('data-tour-dot'); renderInsideTour(); }));
  }

  function bind() {
    const stage = $('spinStage');
    if (stage) {
      stage.addEventListener('pointerdown', onPointerDown);
      stage.addEventListener('pointermove', onPointerMove);
      stage.addEventListener('pointerup', onPointerUp);
      stage.addEventListener('pointerleave', onPointerUp);
      stage.addEventListener('wheel', (e) => {
        if (!frames.length) return;
        e.preventDefault();
        stopPlay();
        setFrame(frameIndex + (e.deltaY > 0 ? 1 : -1));
      }, { passive: false });
    }
    $('spinPlayPause').addEventListener('click', togglePlay);
    $('spinZoom').addEventListener('input', (e) => { zoom = Number(e.target.value)/100; draw(); });
    $('spinAddHotspot').addEventListener('click', () => {
      addHotspotMode = !addHotspotMode;
      $('spinAddHotspot').classList.toggle('is-active', addHotspotMode);
      App.toast(addHotspotMode ? 'Tap the car to place a note.' : 'Note mode off.');
    });
    $('spinBackBtn').addEventListener('click', () => Router.show('capture'));
    $('spinEmptyGoCapture').addEventListener('click', () => Router.show('capture'));
    $('spinToDetails').addEventListener('click', () => { if(window.Details) window.Details.refresh(); Router.show('details'); });
    $('spinToListing').addEventListener('click', () => { if(window.Listing) window.Listing.refresh(); Router.show('listing'); });
    $('spinToVideo').addEventListener('click', () => { if(window.Video) window.Video.prepare(); Router.show('video'); });
    $('insidePrev').addEventListener('click', () => { const img=$('insideTourImg'); img.dataset.idx = String(Number(img.dataset.idx||0)-1); renderInsideTour(); });
    $('insideNext').addEventListener('click', () => { const img=$('insideTourImg'); img.dataset.idx = String(Number(img.dataset.idx||0)+1); renderInsideTour(); });
    window.addEventListener('resize', () => { if (Router.getCurrent() === 'spin') draw(); });
  }

  function init() { bind(); }
  window.Spin = { init, openForCar, draw };
})();