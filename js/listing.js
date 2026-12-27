/* WALKAROUND listing.js */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => App.esc(s);

  let car = null;
  let blurImg = null;
  let blurRect = null;
  let blurDragging = false;
  let blurStart = null;

  async function loadActive() {
    const id = App.getActiveCarId();
    if (!id) { car = null; return null; }
    car = await DB.getCar(id);
    return car;
  }

  function buildTitle(d) {
    const parts = [d.year, d.make, d.model, d.trim].map(x => String(x||'').trim()).filter(Boolean);
    return parts.join(' ') || 'Car for sale';
  }

  function buildBody(carObj) {
    const d = carObj.details || {};
    const lines = [];
    const name = buildTitle(d);
    const head = [name, d.price!==''&&d.price!=null ? App.formatMoney(d.price) : ''].filter(Boolean).join(' - ');
    lines.push(head);
    lines.push('');
    const facts = [];
    if (d.mileage !== '' && d.mileage != null) facts.push('Mileage: ' + Number(d.mileage).toLocaleString('en-US') + ' ' + (AppState.settings.units === 'km' ? 'km' : 'miles'));
    if (d.titleStatus) facts.push('Title: ' + App.titleStatusLabel(d.titleStatus));
    if (d.owners) facts.push('Owners: ' + d.owners);
    if (d.accidents) facts.push('Accidents: ' + accidentLabel(d.accidents));
    if (d.lien) facts.push('Lien: ' + d.lien);
    if (d.engine) facts.push('Engine: ' + d.engine);
    if (d.body) facts.push('Body: ' + d.body);
    if (d.city) facts.push('Location: ' + d.city);
    if (facts.length) { lines.push('Details:'); facts.forEach(f=>lines.push('- ' + f)); lines.push(''); }

    const cond = [];
    if (d.condExterior) cond.push('Exterior: ' + d.condExterior);
    if (d.condInterior) cond.push('Interior: ' + d.condInterior);
    if (d.condMechanical) cond.push('Mechanical: ' + d.condMechanical);
    if (d.condTyres) cond.push('Tyres: ' + d.condTyres);
    if (cond.length) { lines.push('Condition:'); cond.forEach(c=>lines.push('- ' + c)); lines.push(''); }

    if (d.features && d.features.length) { lines.push('Features: ' + d.features.join(', ')); lines.push(''); }
    if (d.service && d.service.trim()) { lines.push('Service records (seller says): ' + d.service.trim()); lines.push(''); }
    if (d.problemNone) { lines.push('Known problems: none that I know of (seller says).'); lines.push(''); }
    else if (d.problems && d.problems.trim()) { lines.push('Known problems (seller says): ' + d.problems.trim()); lines.push(''); }
    if (d.reason && d.reason.trim()) { lines.push('Reason for selling: ' + d.reason.trim()); lines.push(''); }
    if (d.showVin && d.vin) { lines.push('VIN: ' + d.vin); lines.push(''); }
    if (d.contact) { lines.push('Contact: ' + (d.contactName ? (d.contactName + ' - ') : '') + d.contact); lines.push(''); }
    lines.push('Shown with a 360 spin and photos. Serious buyers only, please.');
    return lines.join('\n').trim();
  }

  function accidentLabel(v) {
    const m = { none:'None known', minor:'Minor (repaired)', major:'Major (repaired)', unknown:'Not sure' };
    return m[v] || v;
  }

  function missingItems(carObj) {
    const d = (carObj && carObj.details) || {};
    const shots = ((carObj && carObj.outsideShots) || []).filter(Boolean);
    const inside = (carObj && carObj.insideShots) || [];
    const hasInside = (key) => inside.some(s => s.key === key);
    const missing = [];
    if (!String(d.vin||'').trim() || String(d.vin).trim().length !== 17) missing.push({label:'VIN (17 characters)', action:'details'});
    if (!d.year) missing.push({label:'Year', action:'details'});
    if (!d.make) missing.push({label:'Make', action:'details'});
    if (!d.model) missing.push({label:'Model', action:'details'});
    if (!String(d.trim||'').trim()) missing.push({label:'Trim (or write "not listed")', action:'details'});
    if (d.mileage === '' || d.mileage == null) missing.push({label:'Mileage', action:'details'});
    if (d.price === '' || d.price == null) missing.push({label:'Asking price', action:'details'});
    if (!d.titleStatus) missing.push({label:'Title status', action:'details'});
    if (!String(d.owners||'').trim()) missing.push({label:'Number of owners', action:'details'});
    if (!d.accidents) missing.push({label:'Accident answer', action:'details'});
    if (d.accidents && d.accidents !== 'none' && d.accidents !== 'unknown' && !String(d.problems||'').trim() && !d.problemNone) {
      // accident details not strictly separate field, but we require problems answer below
    }
    if (!d.lien) missing.push({label:'Lien answer (yes/no)', action:'details'});
    if (!String(d.problems||'').trim() && !d.problemNone) missing.push({label:'Known problems (or tick "none that I know of")', action:'details'});
    if (!String(d.city||'').trim()) missing.push({label:'City', action:'details'});
    if (!String(d.contact||'').trim()) missing.push({label:'Contact', action:'details'});
    if (shots.length < 12) missing.push({label:'At least 12 outside photos (' + shots.length + '/12)', action:'capture'});
    if (!hasInside('dashboard')) missing.push({label:'Inside photo: dashboard', action:'capture'});
    if (!hasInside('odometer')) missing.push({label:'Inside photo: odometer', action:'capture'});
    if (!hasInside('front-seats')) missing.push({label:'Inside photo: front seats', action:'capture'});
    if (!hasInside('rear-seats')) missing.push({label:'Inside photo: rear seats', action:'capture'});
    if (!hasInside('trunk')) missing.push({label:'Inside photo: trunk', action:'capture'});
    if (!hasInside('engine-bay')) missing.push({label:'Inside photo: engine bay', action:'capture'});
    ['wheel-fl','wheel-fr','wheel-rl','wheel-rr'].forEach((k,i) => { if (!hasInside(k)) missing.push({label:'Photo: ' + ['front left','front right','rear left','rear right'][i] + ' tyre', action:'capture'}); });
    return missing;
  }

  function render() {
    if (!car) {
      $('listingTitle').value = '';
      $('listingBody').value = '';
      $('postChecklist').innerHTML = '<p class="muted">Select a car first.</p>';
      return;
    }
    const d = car.details || {};
    if (!$('listingTitle').value.trim()) $('listingTitle').value = buildTitle(d);
    if (!$('listingBody').value.trim()) $('listingBody').value = buildBody(car);
    renderChecklist();
    renderBlurSelect();
  }

  function refresh() {
    loadActive().then(() => {
      if (!car) { render(); return; }
      $('listingTitle').value = buildTitle(car.details || {});
      $('listingBody').value = buildBody(car);
      render();
    });
  }

  function renderChecklist() {
    const host = $('postChecklist'); if (!host) return;
    const missing = missingItems(car);
    if (missing.length === 0) {
      host.innerHTML = '<div class="post-ok">All required items are here.</div>';
    } else {
      host.innerHTML = missing.map(m => '<button class="post-missing" type="button" data-fix="' + esc(m.action) + '"><span class="post-missing-dot" aria-hidden="true"></span><span>' + esc(m.label) + '</span><span class="post-missing-go">Fix</span></button>').join('');
      host.querySelectorAll('[data-fix]').forEach(btn => btn.addEventListener('click', () => {
        const a = btn.getAttribute('data-fix');
        if (a === 'capture') Router.show('capture');
        else if (a === 'details') Router.show('details');
      }));
    }
    const truth = $('listingTruth');
    const readyBtn = $('listingMarkReady');
    const note = $('listingReadyNote');
    const ok = missing.length === 0 && truth && truth.checked;
    if (readyBtn) {
      readyBtn.disabled = !ok;
    }
    if (note) {
      if (missing.length === 0 && (!truth || !truth.checked)) note.textContent = 'Tick "This information is true" to unlock.';
      else if (missing.length === 0) note.textContent = 'Ready to copy and post.';
      else note.textContent = missing.length + ' thing(s) still needed before posting.';
    }
  }

  function bind() {
    $('listingRefresh').addEventListener('click', refresh);
    $('listingBackBtn').addEventListener('click', () => Router.show('details'));
    $('listingCopy').addEventListener('click', copyListing);
    $('listingShare').addEventListener('click', shareListing);
    $('listingPrint').addEventListener('click', printSheet);
    $('listingTruth').addEventListener('change', renderChecklist);
    $('listingMarkReady').addEventListener('click', markReady);
    $('listingToVideo').addEventListener('click', () => { if(window.Video) window.Video.prepare(); Router.show('video'); });

    // blur
    $('blurStart').addEventListener('click', openBlur);
    $('blurApply').addEventListener('click', applyBlur);
    $('blurClear').addEventListener('click', () => { blurRect = null; drawBlur(); });
    $('blurClose').addEventListener('click', () => { $('blurWorkspace').hidden = true; });
    bindBlurCanvas();
  }

  async function markReady() {
    if (!car) return;
    const missing = missingItems(car);
    if (missing.length) { App.toast('Finish the checklist first.'); renderChecklist(); return; }
    if (!$('listingTruth').checked) { App.toast('Tick "This information is true" first.'); return; }
    car.posted = true;
    car.truthConfirmed = true;
    await DB.saveCar(car);
    App.toast('Listing marked ready. You can copy and post it yourself.', {type:'success'});
    renderChecklist();
  }

  function fullListingText() {
    const t = $('listingTitle').value.trim();
    const b = $('listingBody').value.trim();
    return (t ? t + '\n\n' : '') + b;
  }

  function postingBlocked() {
    const carObj = car;
    if (!carObj) { App.toast('Select a car first.'); return true; }
    const missing = missingItems(carObj);
    if (missing.length) {
      App.toast('Finish the checklist first. ' + missing.length + ' thing(s) still needed.');
      renderChecklist();
      return true;
    }
    const truth = carObj.truth || {};
    if (!truth.checked) {
      App.toast('Tick "This information is true" before posting.');
      renderChecklist();
      return true;
    }
    return false;
  }

  async function copyListing() {
    if (postingBlocked()) return;
    try { await navigator.clipboard.writeText(fullListingText()); App.toast('Listing copied.'); }
    catch (e) { App.toast('Could not copy. You can select the text manually.', {type:'error'}); }
  }

  async function shareListing() {
    if (postingBlocked()) return;
    const text = fullListingText();
    if (navigator.share) {
      try { await navigator.share({ title: $('listingTitle').value.trim() || 'Car listing', text }); }
      catch (e) { /* user cancelled */ }
    } else {
      try { await navigator.clipboard.writeText(text); App.toast('Sharing is not available here. The listing was copied instead.'); }
      catch (e) { App.toast('Could not copy. You can select the text manually.', {type:'error'}); }
    }
  }

  function printSheet() {
    if (postingBlocked()) return;
    const title = esc($('listingTitle').value.trim());
    const body = esc($('listingBody').value.trim()).replace(/\n/g, '<br>');
    const w = window.open('', '_blank');
    if (!w) { App.toast('Pop-up blocked. Allow pop-ups to print.'); return; }
    const photo = (car && car.outsideShots && car.outsideShots.find(Boolean) && car.outsideShots.find(Boolean).dataUrl) || '';
    w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>' + title + '</title>' +
      '<style>body{font-family:Arial,sans-serif;margin:28px;color:#111;line-height:1.5}h1{font-size:24px;margin:0 0 10px}.price{font-size:22px;font-weight:700;margin:8px 0}.meta{color:#444;margin-bottom:16px}img{max-width:100%;max-height:320px;display:block;margin:12px 0;border:1px solid #ccc}.note{margin-top:24px;font-size:12px;color:#555}</style></head><body>' +
      '<h1>' + title + '</h1>' +
      (photo ? '<img src="' + photo + '" alt="Car photo">' : '') +
      '<div class="meta">' + body + '</div>' +
      '<p class="note">Made with Walkaround. Details provided by seller.</p><script>window.print();<\/script></body></html>');
    w.document.close();
  }

  function renderBlurSelect() {
    const sel = $('blurPhotoSelect'); if (!sel) return;
    const shots = ((car && car.outsideShots) || []).filter(Boolean);
    sel.innerHTML = shots.length ? shots.map((s,i)=>'<option value="' + i + '">Outside shot ' + (i+1) + '</option>').join('') : '<option value="">No outside photos yet</option>';
  }

  function openBlur() {
    if (!car) return;
    const shots = (car.outsideShots || []).filter(Boolean);
    if (!shots.length) { App.toast('No outside photos to blur.'); return; }
    const idx = Number($('blurPhotoSelect').value) || 0;
    const shot = shots[idx];
    if (!shot) { App.toast('Pick a photo.'); return; }
    const img = new Image();
    img.onload = () => { blurImg = img; blurRect = null; $('blurWorkspace').hidden = false; drawBlur(); };
    img.src = shot.dataUrl;
    $('blurWorkspace').dataset.shotIndex = String(idx);
  }

  function drawBlur() {
    const canvas = $('blurCanvas'); if (!canvas || !blurImg) return;
    const maxW = Math.min(900, (canvas.parentElement.clientWidth || 900));
    const scale = Math.min(1, maxW / blurImg.width);
    canvas.width = Math.round(blurImg.width * scale);
    canvas.height = Math.round(blurImg.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(blurImg, 0, 0, canvas.width, canvas.height);
    if (blurRect) {
      ctx.strokeStyle = '#C8102E';
      ctx.lineWidth = 2;
      ctx.fillStyle = 'rgba(200,16,46,0.12)';
      ctx.fillRect(blurRect.x, blurRect.y, blurRect.w, blurRect.h);
      ctx.strokeRect(blurRect.x, blurRect.y, blurRect.w, blurRect.h);
    }
  }

  function bindBlurCanvas() {
    const canvas = $('blurCanvas');
    if (!canvas) return;
    function pos(e) {
      const r = canvas.getBoundingClientRect();
      const p = e.touches ? e.touches[0] : e;
      return { x: (p.clientX - r.left) * (canvas.width / r.width), y: (p.clientY - r.top) * (canvas.height / r.height) };
    }
    function down(e) { blurDragging = true; blurStart = pos(e); blurRect = { x: blurStart.x, y: blurStart.y, w: 0, h: 0 }; e.preventDefault(); }
    function move(e) { if (!blurDragging) return; const p = pos(e); blurRect = { x: Math.min(blurStart.x,p.x), y: Math.min(blurStart.y,p.y), w: Math.abs(p.x-blurStart.x), h: Math.abs(p.y-blurStart.y) }; drawBlur(); e.preventDefault(); }
    function up() { blurDragging = false; }
    canvas.addEventListener('mousedown', down); canvas.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
    canvas.addEventListener('touchstart', down, {passive:false}); canvas.addEventListener('touchmove', move, {passive:false}); window.addEventListener('touchend', up);
  }

  async function applyBlur() {
    if (!car || !blurImg) return;
    if (!blurRect || blurRect.w < 5 || blurRect.h < 5) { App.toast('Drag a box over the area to blur.'); return; }
    const canvas = $('blurCanvas');
    const ctx = canvas.getContext('2d');
    // pixelate the region
    const r = blurRect;
    const size = 12;
    for (let y = r.y; y < r.y + r.h; y += size) {
      for (let x = r.x; x < r.x + r.w; x += size) {
        const sample = ctx.getImageData(Math.min(canvas.width-1, Math.max(0,x)), Math.min(canvas.height-1, Math.max(0,y)), 1, 1).data;
        ctx.fillStyle = 'rgb(' + sample[0] + ',' + sample[1] + ',' + sample[2] + ')';
        ctx.fillRect(x, y, size, size);
      }
    }
    // save as a new photo copy (don't overwrite original index blindly; append copy)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    car.outsideShots = car.outsideShots || [];
    car.outsideShots.push({ id: DB.uid(), dataUrl, name: 'blurred-copy', order: car.outsideShots.length, ts: Date.now() });
    await DB.saveCar(car);
    App.toast('Blurred copy saved to this car.');
    renderBlurSelect();
  }

  async function init() { bind(); await loadActive(); render(); }
  window.Listing = { init, refresh, render, loadActive, missingItems };
})();