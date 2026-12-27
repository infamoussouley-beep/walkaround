/* WALKAROUND details.js */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const qa = (s,r) => Array.from((r||document).querySelectorAll(s));
  const esc = (s) => App.esc(s);

  const FIELDS = [
    'vin','year','make','model','trim','engine','body',
    'price','mileage','titleStatus','owners','accidents','lien','city','contactName','contact',
    'condExterior','condInterior','condMechanical','condTyres',
    'service','problems','reason'
  ];
  const FEATURES = ['Backup camera','Bluetooth','Apple CarPlay','Android Auto','Heated seats','Sunroof','AWD/4WD','Leather seats','Cruise control','Lane assist','Blind spot monitor','Tow package','Remote start','Third row'];

  let car = null;
  let saveTimer = null;

  async function loadActive() {
    const id = App.getActiveCarId();
    if (!id) { car = null; renderEmpty(); return null; }
    car = await DB.getCar(id);
    if (!car) { renderEmpty(); return null; }
    render();
    return car;
  }

  function renderEmpty() {
    $('detailsCarName').textContent = 'No car selected';
    $('detailsCarSub').textContent = 'Pick a car from My Cars, or add one.';
  }

  function render() {
    if (!car) return renderEmpty();
    $('detailsCarName').textContent = App.carTitle(car);
    $('detailsCarSub').textContent = 'Saved on this device. Changes save automatically.';
    const d = car.details || {};
    FIELDS.forEach(f => {
      const el = $('field' + cap(f));
      if (!el) return;
      if (el.type === 'checkbox') el.checked = !!d[f];
      else el.value = d[f] == null ? '' : d[f];
    });
    renderFeatures();
    renderReadiness();
  }

  function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }

  function renderFeatures() {
    const host = $('featuresGrid'); if (!host) return;
    const selected = new Set((car && car.details && car.details.features) || []);
    host.innerHTML = FEATURES.map(f => {
      const on = selected.has(f);
      return '<label class="feature-chip"><input type="checkbox" class="feature-input" value="' + esc(f) + '" ' + (on?'checked':'') + '><span class="feature-label">' + esc(f) + '</span></label>';
    }).join('');
    host.querySelectorAll('.feature-input').forEach(inp => {
      inp.addEventListener('change', () => {
        if (!car) return;
        const vals = Array.from(host.querySelectorAll('.feature-input:checked')).map(i=>i.value);
        car.details.features = vals;
        scheduleSave();
      });
    });
  }

  function readForm() {
    if (!car) return;
    FIELDS.forEach(f => {
      const el = $('field' + cap(f));
      if (!el) return;
      car.details[f] = el.value;
    });
  }

  function scheduleSave() {
    if (!car) return;
    readForm();
    $('detailsSaveIndicator').textContent = 'Saving...';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try { await DB.saveCar(car); $('detailsSaveIndicator').textContent = 'Saved on this device.'; renderReadiness(); }
      catch(e){ console.error(e); $('detailsSaveIndicator').textContent = 'Could not save.'; }
    }, 350);
  }

  function bind() {
    FIELDS.forEach(f => {
      const el = $('field' + cap(f));
      if (!el) return;
      el.addEventListener('input', scheduleSave);
      el.addEventListener('change', scheduleSave);
    });
    $('btnVinLookup').addEventListener('click', lookupVin);
    $('detailsBackBtn').addEventListener('click', () => Router.show('cars'));
    $('detailsToListing').addEventListener('click', async () => { await flushSave(); if(window.Listing) window.Listing.refresh(); Router.show('listing'); });
  }

  async function flushSave() {
    if (!car) return;
    readForm();
    clearTimeout(saveTimer);
    await DB.saveCar(car);
    $('detailsSaveIndicator').textContent = 'Saved on this device.';
  }

  async function lookupVin() {
    if (!car) { App.toast('Add a car first.'); return; }
    const vin = ($('fieldVin').value || '').trim().toUpperCase();
    $('fieldVin').value = vin;
    const valid = /^[A-HJ-NPR-Z0-9]{17}$/.test(vin);
    const result = $('vinResult');
    if (!valid) {
      result.innerHTML = '<div class="vin-msg vin-msg-error">VIN must be 17 characters and cannot use I, O, or Q.</div>';
      return;
    }
    result.innerHTML = '<div class="vin-msg">Looking up specs...</div>';
    try {
      const url = 'https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/' + encodeURIComponent(vin) + '?format=json';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Network error');
      const data = await res.json();
      const row = data && data.Results && data.Results[0];
      if (!row) throw new Error('No results');
      const picked = {
        year: row.ModelYear || '',
        make: row.Make || '',
        model: row.Model || '',
        trim: row.Trim || '',
        engine: [row.DisplacementL ? (Number(row.DisplacementL).toFixed(1) + 'L') : '', row.EngineCylinders ? (row.EngineCylinders + '-cyl') : '', row.FuelTypePrimary || ''].filter(Boolean).join(' '),
        body: row.BodyClass || ''
      };
      // fill form but ask user to confirm (we just fill and show message)
      Object.keys(picked).forEach(k => {
        if (picked[k]) { const el = $('field' + cap(k)); if (el) el.value = picked[k]; }
      });
      readForm();
      await DB.saveCar(car);
      renderReadiness();
      result.innerHTML = '<div class="vin-msg vin-msg-ok"><strong>Specs found.</strong> Please confirm they are right for this car. This lookup gives specs only, not history, accidents, or title records.</div>';
    } catch (e) {
      console.error(e);
      result.innerHTML = '<div class="vin-msg vin-msg-error">Could not look up that VIN right now. You can type the details by hand.</div>';
    }
  }

  function renderReadiness() {
    const host = $('readinessList');
    const fill = $('readinessFill');
    const pct = $('readinessPct');
    if (!host) return;
    const d = (car && car.details) || {};
    const items = [
      {label:'VIN', ok: String(d.vin||'').trim().length === 17},
      {label:'Year, make, model', ok: !!(d.year && d.make && d.model)},
      {label:'Price', ok: d.price !== '' && d.price != null},
      {label:'Mileage', ok: d.mileage !== '' && d.mileage != null},
      {label:'Title status', ok: !!d.titleStatus},
      {label:'Accidents answered', ok: !!d.accidents},
      {label:'City and contact', ok: !!(d.city && d.contact)},
      {label:'Outside photos (12+)', ok: ((car && car.outsideShots)||[]).filter(Boolean).length >= 12}
    ];
    const done = items.filter(i=>i.ok).length;
    host.innerHTML = items.map(i => '<div class="readiness-item ' + (i.ok?'is-ok':'') + '"><span class="readiness-dot" aria-hidden="true"></span><span>' + esc(i.label) + '</span></div>').join('');
    const p = Math.round((done/items.length)*100);
    if (fill) fill.style.width = p + '%';
    if (pct) pct.textContent = p + '% ready';
  }

  async function init() { bind(); await loadActive(); }
  async function refresh() { await loadActive(); }

  window.Details = { init, refresh, loadActive, flushSave };
})();