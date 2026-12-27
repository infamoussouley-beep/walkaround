/* WALKAROUND capture.js - add car, capture outside/inside photos */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => App.esc(s);

  const OUTSIDE_COUNT = 12;
  const MIN_OUTSIDE = 6;
  const OUTSIDE_GUIDE = [
    'Front', 'Front right', 'Right side', 'Rear right',
    'Rear', 'Rear left', 'Left side', 'Front left',
    'Wheel or close-up', 'Roof or top', 'Damage or detail', 'Extra detail'
  ];
  const INSIDE_COUNT = 6;
  const MIN_INSIDE = 4;
  const INSIDE_ITEMS = [
    { key:'dashboard', label:'Dashboard from the driver seat', tip:'Sit in the driver seat and show the dashboard.' },
    { key:'front-seats', label:'Front seats', tip:'Show both front seats and the middle area.' },
    { key:'rear-seats', label:'Back seats', tip:'Show the back seat area.' },
    { key:'odometer', label:'Odometer screen', tip:'Show the mileage clearly. Do not show personal info.' },
    { key:'trunk', label:'Trunk', tip:'Open it and show the full space.' },
    { key:'damage', label:'Any damage (add a note)', tip:'Take a clear photo of any scratch, dent, or wear.' }
  ];

  let currentCar = null;
  let currentShotIndex = 0;
  let stream = null;
  let pendingInsideKey = null;

  function getActive() { return currentCar; }

  function syncCameraUi() {
    const overlay = $('cameraOverlay');
    const empty = $('cameraEmpty');
    const video = $('cameraVideo');
    const preview = $('cameraPreview');
    const hasPreview = !!(preview && !preview.hidden && preview.getAttribute('src'));
    const live = !!stream;
    if (overlay) overlay.hidden = !live; // show outline only when live camera is on
    if (empty) empty.style.display = (live || hasPreview) ? 'none' : 'flex';
    if (video) video.style.display = live ? 'block' : 'none';
  }

  function renderOverlayGuide(idx) {
    const g = $('overlayCarShape');
    if (!g) return;
    // 0 front, 6 rear, 3 right side, 9 left side (24-step circle)
    const pos = idx % OUTSIDE_COUNT;
    let kind = 'side';
    let flip = false;
    if (pos === 0 || pos === 12) kind = 'front';
    else if (pos === 6) kind = 'rear';
    else if (pos === 1 || pos === 2 || pos === 10 || pos === 11) kind = 'frontq';
    else if (pos === 4 || pos === 5 || pos === 7 || pos === 8) kind = 'rearq';
    else kind = 'side';
    if (pos >= 7 && pos <= 11) flip = true; // left side angles

    const shapes = {
      front: '<path d="M120 196 L120 150 L145 120 L255 120 L280 150 L280 196 Z" fill="none" stroke="url(#ovIce)" stroke-width="1.8"/><rect x="145" y="136" width="110" height="34" rx="8" fill="none" stroke="#C8102E" stroke-width="1" opacity="0.45"/><circle cx="150" cy="196" r="20" fill="none" stroke="#C8102E" stroke-width="1.2" opacity="0.5"/><circle cx="250" cy="196" r="20" fill="none" stroke="#C8102E" stroke-width="1.2" opacity="0.5"/><line x1="200" y1="120" x2="200" y2="170" stroke="#C8102E" stroke-width="1" opacity="0.35"/>',
      rear: '<path d="M120 196 L120 150 L145 122 L255 122 L280 150 L280 196 Z" fill="none" stroke="url(#ovIce)" stroke-width="1.8"/><rect x="150" y="138" width="100" height="30" rx="8" fill="none" stroke="#C8102E" stroke-width="1" opacity="0.45"/><circle cx="150" cy="196" r="20" fill="none" stroke="#C8102E" stroke-width="1.2" opacity="0.5"/><circle cx="250" cy="196" r="20" fill="none" stroke="#C8102E" stroke-width="1.2" opacity="0.5"/><line x1="160" y1="160" x2="240" y2="160" stroke="#C8102E" stroke-width="1" opacity="0.35"/>',
      side: '<path d="M70 188 L95 150 L145 132 L235 126 L305 140 L335 165 L335 196 L70 196 Z" fill="none" stroke="url(#ovIce)" stroke-width="1.8" stroke-linejoin="round"/><path d="M150 136 L228 130 L286 144 L286 170 L150 170 Z" fill="none" stroke="#C8102E" stroke-width="1" opacity="0.45"/><line x1="225" y1="132" x2="225" y2="170" stroke="#C8102E" stroke-width="1" opacity="0.4"/><circle cx="125" cy="196" r="24" fill="none" stroke="#C8102E" stroke-width="1.2" opacity="0.5"/><circle cx="285" cy="196" r="24" fill="none" stroke="#C8102E" stroke-width="1.2" opacity="0.5"/>',
      frontq: '<path d="M95 194 L112 152 L160 128 L255 124 L305 148 L322 176 L322 196 L95 196 Z" fill="none" stroke="url(#ovIce)" stroke-width="1.8" stroke-linejoin="round"/><path d="M165 134 L248 130 L286 150 L286 170 L165 170 Z" fill="none" stroke="#C8102E" stroke-width="1" opacity="0.45"/><line x1="236" y1="132" x2="236" y2="170" stroke="#C8102E" stroke-width="1" opacity="0.4"/><circle cx="145" cy="196" r="22" fill="none" stroke="#C8102E" stroke-width="1.2" opacity="0.5"/><circle cx="282" cy="196" r="22" fill="none" stroke="#C8102E" stroke-width="1.2" opacity="0.5"/>',
      rearq: '<path d="M78 176 L95 148 L145 124 L240 128 L288 152 L305 194 L305 196 L78 196 Z" fill="none" stroke="url(#ovIce)" stroke-width="1.8" stroke-linejoin="round"/><path d="M150 132 L235 130 L272 150 L272 170 L150 170 Z" fill="none" stroke="#C8102E" stroke-width="1" opacity="0.45"/><line x1="220" y1="130" x2="220" y2="170" stroke="#C8102E" stroke-width="1" opacity="0.4"/><circle cx="118" cy="196" r="22" fill="none" stroke="#C8102E" stroke-width="1.2" opacity="0.5"/><circle cx="255" cy="196" r="22" fill="none" stroke="#C8102E" stroke-width="1.2" opacity="0.5"/>'
    };
    g.innerHTML = shapes[kind] || shapes.side;
    g.setAttribute('transform', flip ? 'translate(400,0) scale(-1,1)' : '');
  }

  async function loadCar(id) {
    if (!id) return null;
    const car = await DB.getCar(id);
    if (car) { currentCar = car; App.setActiveCarId(car.id); }
    return car;
  }

  async function ensureActive() {
    const id = App.getActiveCarId();
    if (id) {
      const car = await loadCar(id);
      if (car) return car;
    }
    return null;
  }

  async function startNew() {
    // show setup panel for new car
    $('captureSetup').hidden = false;
    $('captureWorkspace').hidden = true;
    $('carNameInput').value = '';
    $('captureTitle').textContent = 'Add a car';
    $('captureLead').textContent = 'Start with a name, then we will guide you around the car. You can pause and come back any time.';
    Router.show('capture');
  }

  async function createAndOpen() {
    const name = ($('carNameInput').value || '').trim() || 'My car';
    const car = await DB.createCar(name);
    currentCar = car;
    App.setActiveCarId(car.id);
    await openWorkspace(car);
    try {
      if (navigator.storage && navigator.storage.persist) {
        const already = await navigator.storage.persisted();
        if (!already) {
          const granted = await navigator.storage.persist();
          if (granted) App.toast('Storage saved on this device.');
        }
      }
    } catch (e) {}
  }

  async function openWorkspace(car) {
    currentCar = car;
    App.setActiveCarId(car.id);
    $('captureSetup').hidden = true;
    $('captureWorkspace').hidden = false;
    $('captureTitle').textContent = 'Car photos';
    $('captureLead').textContent = 'Take your photos and clips. Everything saves automatically.';
    $('captureCarName').textContent = car.name || App.carTitle(car);
    renderOutside();
    renderInside();
    renderClips();
    syncCameraUi();
  }

  function slotCount() {
    return (currentCar && currentCar.outsideShots) ? currentCar.outsideShots.length : 0;
  }

  function renderOutside() {
    if (!currentCar) return;
    const shots = currentCar.outsideShots || [];
    const idx = Math.min(currentShotIndex, OUTSIDE_COUNT - 1);
    currentShotIndex = idx;
    const taken = shots.filter(Boolean).length;
    const remainingToMax = Math.max(0, OUTSIDE_COUNT - taken);
    const needed = Math.max(0, MIN_OUTSIDE - taken);
    $('outsideShotNum').textContent = 'Shot ' + (idx + 1);
    if (taken < MIN_OUTSIDE) {
      $('outsideCountPill').textContent = needed + ' more needed';
    } else if (remainingToMax === 0) {
      $('outsideCountPill').textContent = 'All 12 photos done';
    } else {
      $('outsideCountPill').textContent = remainingToMax + ' left';
    }
    const totalLabel = document.querySelector('.viewer-of');
    if (totalLabel) totalLabel.textContent = 'of ' + OUTSIDE_COUNT;
    $('overlayTip').textContent = OUTSIDE_GUIDE[idx] ? (OUTSIDE_GUIDE[idx] + '. Keep the car in the middle. Stand the same distance all the way around.') : 'Keep the car in the middle.';
    const posLabel = $('positionLabel');
    if (posLabel) posLabel.textContent = OUTSIDE_GUIDE[idx] || 'Around the car';
    renderOverlayGuide(idx);

    // preview current slot
    const existing = shots[idx];
    const preview = $('cameraPreview');
    const empty = $('cameraEmpty');
    if (existing && existing.dataUrl) {
      preview.src = existing.dataUrl;
      preview.hidden = !!stream; // when live camera is on, keep video visible
      if (empty) empty.style.display = 'none';
      $('btnRetake').hidden = false;
    } else {
      preview.hidden = true;
      preview.removeAttribute('src');
      if (!stream && empty) empty.style.display = 'flex';
      $('btnRetake').hidden = true;
    }

    renderPositionDots();
    renderShotStrip();
    syncCameraUi();
  }

  function renderPositionDots() {
    const g = $('positionDots');
    if (!g) return;
    const shots = (currentCar && currentCar.outsideShots) || [];
    const cx = 120, cy = 140, rx = 95, ry = 115;
    let dots = '';
    for (let i = 0; i < OUTSIDE_COUNT; i++) {
      const a = (-Math.PI / 2) + (i * (Math.PI * 2 / OUTSIDE_COUNT));
      const x = cx + rx * Math.cos(a);
      const y = cy + ry * Math.sin(a);
      const done = !!shots[i];
      const active = i === currentShotIndex;
      const fill = active ? '#C8102E' : (done ? '#8a8f99' : '#3a3f4a');
      const r = active ? 5.5 : 4;
      dots += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '" fill="' + fill + '" ' + (active ? 'stroke="#fff" stroke-width="1.5"' : '') + '/>';
    }
    g.innerHTML = dots;
    // you marker
    const you = $('positionYou');
    if (you) {
      const a = (-Math.PI / 2) + (currentShotIndex * (Math.PI * 2 / OUTSIDE_COUNT));
      const x = cx + (rx + 18) * Math.cos(a);
      const y = cy + (ry + 18) * Math.sin(a);
      you.innerHTML = '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7" fill="rgba(200,16,46,0.18)" stroke="#C8102E" stroke-width="1.5"/>' +
        '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.5" fill="#C8102E"/>';
    }
  }

  function renderShotStrip() {
    const strip = $('shotStrip');
    if (!strip) return;
    const shots = (currentCar && currentCar.outsideShots) || [];
    strip.innerHTML = '';
    for (let i = 0; i < OUTSIDE_COUNT; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'shot-thumb' + (i === currentShotIndex ? ' is-active' : '') + (shots[i] ? ' is-done' : '');
      b.setAttribute('data-shot-index', String(i));
      b.title = 'Shot ' + (i + 1) + ': ' + OUTSIDE_GUIDE[i];
      if (shots[i] && shots[i].dataUrl) {
        b.innerHTML = '<img src="' + shots[i].dataUrl + '" alt="Shot ' + (i+1) + '"><span class="shot-thumb-num">' + (i+1) + '</span>';
      } else {
        b.innerHTML = '<span class="shot-thumb-num">' + (i+1) + '</span><span class="shot-thumb-empty">+</span>';
      }
      b.addEventListener('click', () => { currentShotIndex = i; renderOutside(); });
      strip.appendChild(b);
    }
  }

  async function saveCurrentCar() {
    if (!currentCar) return;
    // poster
    const shots = currentCar.outsideShots || [];
    const first = shots.find(s => s && s.dataUrl);
    currentCar.poster = first ? first.dataUrl : null;
    await DB.saveCar(currentCar);
  }

  async function addOutsidePhoto(dataUrl, name) {
    if (!currentCar) return;
    if (!currentCar.outsideShots) currentCar.outsideShots = [];
    const taken = currentCar.outsideShots.filter(Boolean).length;
    let idx = currentShotIndex;
    if (currentCar.outsideShots[idx]) {
      // if current filled, find next empty
      let next = -1;
      for (let i = 0; i < OUTSIDE_COUNT; i++) { if (!currentCar.outsideShots[i]) { next = i; break; } }
      if (next === -1) {
        App.toast('You already have 12 outside photos.');
        return;
      }
      idx = next;
      currentShotIndex = idx;
    } else if (taken >= OUTSIDE_COUNT) {
      App.toast('You already have 12 outside photos.');
      return;
    }
    currentCar.outsideShots[idx] = { id: DB.uid(), dataUrl, name: name || ('shot-' + (idx+1)), order: idx, ts: Date.now() };
    // advance to next empty
    let nextEmpty = -1;
    for (let i = idx + 1; i < OUTSIDE_COUNT; i++) { if (!currentCar.outsideShots[i]) { nextEmpty = i; break; } }
    if (nextEmpty === -1) { for (let i = 0; i < idx; i++) { if (!currentCar.outsideShots[i]) { nextEmpty = i; break; } } }
    if (nextEmpty !== -1) currentShotIndex = nextEmpty;
    await saveCurrentCar();
    renderOutside();
    App.toast('Photo saved.');
  }

  function resizeImageFile(file, maxW) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read file'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Could not load image'));
        img.onload = () => {
          let w = img.width, h = img.height;
          const max = maxW || 1600;
          if (w > max || h > max) {
            if (w >= h) { h = Math.round(h * (max / w)); w = max; }
            else { w = Math.round(w * (max / h)); h = max; }
          }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#111';
          ctx.fillRect(0,0,w,h);
          ctx.drawImage(img, 0, 0, w, h);
          // basic quality: export jpeg
          const dataUrl = c.toDataURL('image/jpeg', 0.84);
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleFiles(fileList) {
    if (!currentCar) { App.toast('Add a car first.'); return; }
    const files = Array.from(fileList || []).filter(f => f && f.type && f.type.startsWith('image/'));
    if (!files.length) { App.toast('No image files found.'); return; }
    for (const file of files) {
      try {
        const dataUrl = await resizeImageFile(file, 1600);
        await addOutsidePhoto(dataUrl, file.name);
      } catch (e) {
        console.error(e);
        App.toast('Could not load one of the photos.', { type:'error' });
      }
    }
  }

  async function startCamera() {
    try {
      if (stream) { stopCamera(); }
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      const video = $('cameraVideo');
      video.srcObject = stream;
      $('btnCameraStart').hidden = true;
      $('btnTakePhoto').hidden = false;
      // hide still preview while live camera is on
      const preview = $('cameraPreview');
      if (preview) { preview.hidden = true; }
      syncCameraUi();
      App.toast('Camera ready.');
    } catch (e) {
      console.error(e);
      App.toast('Could not open camera. You can upload photos instead.', { type: 'error' });
    }
  }

  function stopCamera() {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
    const video = $('cameraVideo');
    if (video) { video.srcObject = null; video.style.display = 'none'; }
    $('btnCameraStart').hidden = false;
    $('btnTakePhoto').hidden = true;
    syncCameraUi();
  }

  async function takePhoto() {
    const video = $('cameraVideo');
    if (!video || !stream) { App.toast('Open the camera first.'); return; }
    const canvas = $('cameraCanvas');
    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 720;
    const max = 1600;
    let tw = w, th = h;
    if (tw > max || th > max) {
      if (tw >= th) { th = Math.round(th * (max/tw)); tw = max; }
      else { tw = Math.round(tw * (max/th)); th = max; }
    }
    canvas.width = tw; canvas.height = th;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, tw, th);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    await addOutsidePhoto(dataUrl, 'camera-' + (currentShotIndex+1) + '.jpg');
  }

  function renderInside() {
    const host = $('insideList');
    if (!host) return;
    const shots = (currentCar && currentCar.insideShots) || [];
    host.innerHTML = '';
    INSIDE_ITEMS.forEach((item) => {
      const found = shots.find(s => s.key === item.key);
      const row = document.createElement('div');
      row.className = 'inside-item' + (found ? ' is-done' : '');
      row.innerHTML =
        '<div class="inside-item-main">' +
          '<div class="inside-item-thumb">' + (found ? '<img src="' + found.dataUrl + '" alt="' + esc(item.label) + '">' : '<span class="inside-item-num">' + (found ? '' : '+') + '</span>') + '</div>' +
          '<div class="inside-item-body">' +
            '<p class="inside-item-label">' + esc(item.label) + '</p>' +
            '<p class="inside-item-tip">' + esc(item.tip) + '</p>' +
            (item.key === 'damage' ? '<input class="input input-small inside-note" data-inside-note="' + esc(item.key) + '" placeholder="Note about damage (optional)" value="' + esc((found && found.note) || '') + '">' : '') +
          '</div>' +
        '</div>' +
        '<div class="inside-item-actions">' +
          '<label class="btn btn-ghost btn-compact btn-upload"><span class="btn-text">' + (found ? 'Retake' : 'Add photo') + '</span><input type="file" accept="image/*" class="sr-only" data-inside-input="' + esc(item.key) + '"></label>' +
          '<label class="btn btn-ghost btn-compact btn-upload"><span class="btn-text">Camera</span><input type="file" accept="image/*" capture="environment" class="sr-only" data-inside-input="' + esc(item.key) + '"></label>' +
          (found ? '<button class="chip-btn" type="button" data-inside-remove="' + esc(item.key) + '">Remove</button>' : '') +
        '</div>';
      host.appendChild(row);
    });

    host.querySelectorAll('[data-inside-input]').forEach((inp) => {
      inp.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        const key = inp.getAttribute('data-inside-input');
        if (!file || !key) return;
        try {
          const dataUrl = await resizeImageFile(file, 1600);
          await saveInsideShot(key, dataUrl);
        } catch (err) { console.error(err); App.toast('Could not add that photo.', {type:'error'}); }
        e.target.value = '';
      });
    });
    host.querySelectorAll('[data-inside-remove]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.getAttribute('data-inside-remove');
        currentCar.insideShots = (currentCar.insideShots || []).filter(s => s.key !== key);
        await saveCurrentCar();
        renderInside();
      });
    });
    host.querySelectorAll('[data-inside-note]').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const key = inp.getAttribute('data-inside-note');
        const shot = (currentCar.insideShots || []).find(s => s.key === key);
        if (shot) { shot.note = inp.value; await saveCurrentCar(); }
      });
    });
  }

  async function saveInsideShot(key, dataUrl) {
    if (!currentCar) return;
    if (!currentCar.insideShots) currentCar.insideShots = [];
    const item = INSIDE_ITEMS.find(x => x.key === key);
    const existing = currentCar.insideShots.find(s => s.key === key);
    if (existing) { existing.dataUrl = dataUrl; existing.ts = Date.now(); }
    else currentCar.insideShots.push({ id: DB.uid(), key, label: item ? item.label : key, dataUrl, note: '', ts: Date.now() });
    await saveCurrentCar();
    renderInside();
    App.toast('Photo saved.');
  }

  function renderClips() {
    const host = $('clipList');
    if (!host) return;
    const clips = (currentCar && currentCar.clips) || [];
    if (clips.length === 0) { host.innerHTML = '<p class="muted" style="margin-top:10px;font-size:0.85rem;">No clips yet.</p>'; return; }
    host.innerHTML = clips.map(c => '<div class="clip-item"><span class="clip-item-name">' + esc(c.label || 'Clip') + '</span><button class="chip-btn" type="button" data-remove-clip="' + esc(c.id) + '">Remove</button></div>').join('');
    host.querySelectorAll('[data-remove-clip]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-remove-clip');
        currentCar.clips = (currentCar.clips || []).filter(x => x.id !== id);
        await saveCurrentCar(); renderClips();
      });
    });
  }

  async function handleClipFile(file) {
    if (!currentCar || !file) return;
    if (file.size > 25 * 1024 * 1024) { App.toast('That clip is too big. Try a shorter one (3-5 seconds).', {type:'error'}); return; }
    const label = ($('clipLabelInput').value || '').trim() || file.name.replace(/\.[^.]+$/, '');
    const reader = new FileReader();
    reader.onerror = () => App.toast('Could not read clip.', {type:'error'});
    reader.onload = async () => {
      currentCar.clips = currentCar.clips || [];
      currentCar.clips.push({ id: DB.uid(), label, dataUrl: reader.result, ts: Date.now(), type: file.type || 'video/mp4' });
      $('clipLabelInput').value = '';
      await saveCurrentCar();
      renderClips();
      App.toast('Clip saved.');
    };
    reader.readAsDataURL(file);
  }

  function bind() {
    const start = $('startCaptureBtn');
    if (start) start.addEventListener('click', createAndOpen);

    $('carsAddBtn').addEventListener('click', startNew);
    $('carsEmptyAdd').addEventListener('click', startNew);
    $('captureBackToCars').addEventListener('click', () => { Router.show('cars'); refreshCarsList(); });
    $('captureSwitchCar').addEventListener('click', () => { Router.show('cars'); refreshCarsList(); });

    $('btnCameraStart').addEventListener('click', startCamera);
    $('btnTakePhoto').addEventListener('click', takePhoto);
    $('btnRetake').addEventListener('click', () => {
      if (!currentCar) return;
      if (currentCar.outsideShots && currentCar.outsideShots[currentShotIndex]) {
        currentCar.outsideShots[currentShotIndex] = null;
        saveCurrentCar().then(renderOutside);
      }
    });
    $('btnSkipShot').addEventListener('click', () => {
      currentShotIndex = (currentShotIndex + 1) % OUTSIDE_COUNT;
      renderOutside();
    });

    $('outsideFileInput').addEventListener('change', (e) => { handleFiles(e.target.files); e.target.value=''; });
    $('outsideNativeCam').addEventListener('change', (e) => { handleFiles(e.target.files); e.target.value=''; });

    // drag and drop on stage
    const stage = $('cameraStage');
    if (stage) {
      stage.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('is-dragover'); });
      stage.addEventListener('dragleave', () => stage.classList.remove('is-dragover'));
      stage.addEventListener('drop', (e) => { e.preventDefault(); stage.classList.remove('is-dragover'); handleFiles(e.dataTransfer.files); });
    }

    $('btnClearOutside').addEventListener('click', async () => {
      if (!currentCar) return;
      const ok = await App.confirmDialog({ title:'Clear outside shots?', message:'This removes all outside photos for this car from this device.', okText:'Clear shots', cancelText:'Keep them', danger:true });
      if (!ok) return;
      currentCar.outsideShots = [];
      currentShotIndex = 0;
      await saveCurrentCar();
      renderOutside();
    });

    $('btnGoSpin').addEventListener('click', () => {
      if (!currentCar) { App.toast('Add a car first.'); return; }
      const count = (currentCar.outsideShots || []).filter(Boolean).length;
      if (count < MIN_OUTSIDE) { App.toast('Add at least ' + MIN_OUTSIDE + ' outside photos to continue.'); return; }
      if (window.Spin) window.Spin.openForCar(currentCar.id);
    });

    // inside/clip
    $('clipFileInput').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) handleClipFile(f); e.target.value=''; });

    // tab switching
    qa('.cap-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const name = tab.getAttribute('data-cap-tab');
        qa('.cap-tab').forEach(t => { t.classList.toggle('is-active', t===tab); t.setAttribute('aria-selected', t===tab?'true':'false'); });
        qa('.cap-panel').forEach(p => { const on = p.getAttribute('data-cap-panel') === name; p.classList.toggle('is-active', on); p.toggleAttribute('aria-hidden', !on); });
      });
    });

    // car hub
    const hubClose = $('carHubClose');
    if (hubClose) hubClose.addEventListener('click', closeCarHub);
    const hubPhotos = $('carHubPhotos');
    if (hubPhotos) hubPhotos.addEventListener('click', async () => { if (!currentCar) return; closeCarHub(); await openWorkspace(currentCar); Router.show('capture'); });
    const hubDetails = $('carHubDetails');
    if (hubDetails) hubDetails.addEventListener('click', async () => { if (!currentCar) return; closeCarHub(); App.setActiveCarId(currentCar.id); if (window.Details && Details.loadActive) await Details.loadActive(); Router.show('details'); });
    const hubListing = $('carHubListing');
    if (hubListing) hubListing.addEventListener('click', async () => { if (!currentCar) return; closeCarHub(); App.setActiveCarId(currentCar.id); if (window.Listing && Listing.loadActive) await Listing.loadActive(); Router.show('listing'); });
    const hubReport = $('carHubReport');
    if (hubReport) hubReport.addEventListener('click', async () => { if (!currentCar) return; closeCarHub(); if (window.Find && Find.openCar) await Find.openCar(currentCar.id); else { App.setActiveCarId(currentCar.id); Router.show('details'); } });
    const hubVideo = $('carHubVideo');
    if (hubVideo) hubVideo.addEventListener('click', async () => { if (!currentCar) return; closeCarHub(); App.setActiveCarId(currentCar.id); if (window.VideoMaker && VideoMaker.loadActive) await VideoMaker.loadActive(); Router.show('video'); });
  }

  async function refreshCarsList() {
    const grid = $('carsGrid');
    const empty = $('carsEmpty');
    if (!grid) return;
    grid.innerHTML = '<div class="skeleton-card" aria-hidden="true"></div><div class="skeleton-card" aria-hidden="true"></div>';
    let cars = [];
    try { cars = await DB.getAllCars(); } catch (e) { console.error(e); }
    grid.innerHTML = '';
    if (!cars.length) { empty.style.display = 'block'; return; }
    empty.style.display = 'none';
    cars.forEach(car => {
      const d = car.details || {};
      const shots = (car.outsideShots || []).filter(Boolean).length;
      const insideCount = (car.insideShots || []).length;
      const detailsPct = calcDetailsPct(car);
      const totalPct = Math.round((Math.min(shots,24)/24*40) + (Math.min(insideCount,8)/8*20) + (detailsPct*0.4));
      const img = car.poster || (car.outsideShots && car.outsideShots.find(Boolean) && car.outsideShots.find(Boolean).dataUrl) || '';
      const card = document.createElement('article');
      card.className = 'car-card';
      card.innerHTML =
        '<button class="car-card-hit" type="button" data-open-own-car="' + esc(car.id) + '">' +
          '<div class="car-card-media">' + (img ? '<img class="car-card-img" src="' + img + '" alt="' + esc(App.carTitle(car)) + '" loading="lazy">' : '<div class="car-card-placeholder"><svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M5 11l2-4h10l2 4M4 11h16v5h-2a2 2 0 0 1-4 0H10a2 2 0 0 1-4 0H4z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span>No photo yet</span></div>') +
          '<div class="car-card-badges"><span class="card-badge card-badge-local">On this device</span></div></div>' +
          '<div class="car-card-body">' +
            '<p class="car-card-price">' + esc((d.price!==''&&d.price!=null)?App.formatMoney(d.price):'Price not set') + '</p>' +
            '<h3 class="car-card-title">' + esc(App.carTitle(car)) + '</h3>' +
            '<p class="car-card-meta">' + shots + '/24 outside · ' + insideCount + ' inside</p>' +
            '<div class="progress-line"><div class="progress-line-fill" style="width:' + totalPct + '%"></div></div>' +
          '</div>' +
        '</button>' +
        '<div class="car-card-actions">' +
          '<button class="chip-btn" type="button" data-edit-car="' + esc(car.id) + '">Edit</button>' +
          '<button class="chip-btn chip-btn-danger" type="button" data-delete-car="' + esc(car.id) + '">Delete</button>' +
        '</div>';
      grid.appendChild(card);
    });

    grid.querySelectorAll('[data-open-own-car]').forEach(btn => btn.addEventListener('click', async () => { await openCarHub(btn.getAttribute('data-open-own-car')); }));
    grid.querySelectorAll('[data-edit-car]').forEach(btn => btn.addEventListener('click', async () => { await openCarHub(btn.getAttribute('data-edit-car')); }));
    grid.querySelectorAll('[data-delete-car]').forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-delete-car');
      const ok = await App.confirmDialog({ title:'Delete this car?', message:'This removes this car and its photos from this device.', okText:'Delete car', cancelText:'Keep it', danger:true });
      if (!ok) return;
      await DB.deleteCar(id);
      if (App.getActiveCarId() === id) { App.setActiveCarId(null); currentCar = null; }
      refreshCarsList();
      App.toast('Car deleted.');
    }));
  }

  function calcDetailsPct(car) {
    const d = car.details || {};
    const fields = ['vin','year','make','model','mileage','price','titleStatus','owners','accidents','city','contact'];
    let n = 0; fields.forEach(f => { if (d[f] !== '' && d[f] != null) n++; });
    return Math.round((n / fields.length) * 100);
  }

  async function openCarForEdit(id) {
    const car = await loadCar(id);
    if (!car) { App.toast('Car not found.'); return; }
    await openWorkspace(car);
    Router.show('capture');
  }

  async function openCarHub(id) {
    const car = await loadCar(id);
    if (!car) { App.toast('Car not found.'); return; }
    currentCar = car;
    App.setActiveCarId(car.id);
    const hub = $('carHub');
    if (!hub) { await openWorkspace(car); Router.show('capture'); return; }
    $('carHubTitle').textContent = App.carTitle(car);
    const shots = (car.outsideShots || []).filter(Boolean).length;
    const insideCount = (car.insideShots || []).length;
    $('carHubSub').textContent = shots + '/24 outside photos · ' + insideCount + ' inside photos. Choose what to work on.';
    hub.hidden = false;
    hub.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function closeCarHub() {
    const hub = $('carHub');
    if (hub) hub.hidden = true;
  }

  function reset() {
    currentCar = null;
    currentShotIndex = 0;
    stopCamera();
    $('captureSetup').hidden = false;
    $('captureWorkspace').hidden = true;
  }

  async function openActiveIfAny() {
    const car = await ensureActive();
    if (car) { await openWorkspace(car); return car; }
    return null;
  }

  async function init() {
    bind();
    const active = await ensureActive();
    if (active) {
      // keep ready but don't force screen
    }
    await refreshCarsList();
  }

  window.Capture = { init, startNew, refreshCarsList, openCarForEdit, openActiveIfAny, getActive, loadCar, ensureActive, reset, renderOutside, renderInside, saveCurrentCar, INSIDE_ITEMS, OUTSIDE_GUIDE, MIN_OUTSIDE };
})();