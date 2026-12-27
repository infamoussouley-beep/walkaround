/* WALKAROUND find.js - browse/search cars (samples + local) */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const qa = (s, root) => Array.from((root || document).querySelectorAll(s));
  const esc = (s) => (window.App && window.App.esc ? window.App.esc(s) : String(s == null ? '' : s));

  let activeFilter = 'all';
  let compareIds = [];
  let activeDetailCar = null;
  let activeDetailView = 0;

  function getAllListings() {
    const samples = window.SampleCars ? window.SampleCars.getAll() : [];
    // local cars are loaded async; caller should use render() which merges. But provide sync samples.
    return samples;
  }

  async function getMergedListings() {
    const samples = window.SampleCars ? window.SampleCars.getAll() : [];
    let locals = [];
    try { locals = await DB.getAllCars(); } catch (e) { console.error(e); }
    // decorate locals
    locals = locals.map(c => ({ ...c, isSample: false }));
    return { samples, locals, all: [...locals.map(c => ({...c, _sort: c.updatedAt || 0})), ...samples.map((c,i)=>({...c,_sort: 1000000 - i}))] };
  }

  function matchesFilter(car, filter) {
    const d = car.details || {};
    const price = Number(d.price);
    const body = String(d.body || '').toLowerCase();
    if (filter === 'all') return true;
    if (filter === 'under10k') return isFinite(price) && price > 0 && price <= 10000;
    if (filter === 'suv') return body.includes('suv');
    if (filter === 'sedan') return body.includes('sedan');
    if (filter === 'truck') return body.includes('truck');
    if (filter === 'clean') return d.titleStatus === 'clean';
    if (filter === 'saved') return isSaved(car.id);
    return true;
  }

  function isSaved(id) {
    try { const raw = localStorage.getItem('wa_saved'); const arr = raw ? JSON.parse(raw) : []; return arr.includes(id); } catch (e) { return false; }
  }
  function toggleSaved(id) {
    try {
      const raw = localStorage.getItem('wa_saved');
      let arr = raw ? JSON.parse(raw) : [];
      if (arr.includes(id)) arr = arr.filter(x => x !== id); else arr.push(id);
      localStorage.setItem('wa_saved', JSON.stringify(arr));
    } catch (e) {}
  }

  function readFilters() {
    return {
      q: ($('findSearch').value || '').trim().toLowerCase(),
      sort: $('findSort').value || 'newest',
      minPrice: $('findMinPrice').value,
      maxPrice: $('findMaxPrice').value,
      make: ($('findMake').value || '').trim().toLowerCase(),
      maxMiles: $('findMaxMiles').value,
      minYear: $('findMinYear').value,
      city: ($('findCity').value || '').trim().toLowerCase()
    };
  }

  function applySearch(cars) {
    const f = readFilters();
    let out = cars.filter(car => matchesFilter(car, activeFilter));
    if (f.q) {
      out = out.filter(car => {
        const d = car.details || {};
        const hay = [d.year,d.make,d.model,d.trim,d.body,d.city,car.name].join(' ').toLowerCase();
        return hay.includes(f.q);
      });
    }
    if (f.minPrice !== '') out = out.filter(c => Number((c.details||{}).price) >= Number(f.minPrice));
    if (f.maxPrice !== '') out = out.filter(c => Number((c.details||{}).price) <= Number(f.maxPrice));
    if (f.make) out = out.filter(c => String((c.details||{}).make||'').toLowerCase().includes(f.make));
    if (f.maxMiles !== '') out = out.filter(c => Number((c.details||{}).mileage) <= Number(f.maxMiles));
    if (f.minYear !== '') out = out.filter(c => Number((c.details||{}).year) >= Number(f.minYear));
    if (f.city) out = out.filter(c => String((c.details||{}).city||'').toLowerCase().includes(f.city));

    out.sort((a,b) => {
      const da=a.details||{}, db=b.details||{};
      if (f.sort === 'price-low') return (Number(da.price)||9999999) - (Number(db.price)||9999999);
      if (f.sort === 'price-high') return (Number(db.price)||0) - (Number(da.price)||0);
      if (f.sort === 'mileage-low') return (Number(da.mileage)||9999999) - (Number(db.mileage)||9999999);
      // newest
      return (b.updatedAt || (b.isSample?0:0)) - (a.updatedAt || (a.isSample?0:0));
    });
    return out;
  }

  function buildFindCard(car) {
    const d = car.details || {};
    const card = document.createElement('article');
    card.className = 'car-card';
    const hasPrice = d.price !== '' && d.price !== undefined && d.price !== null && Number(d.price) > 0 && !car.isSample;
    const price = hasPrice ? App.formatMoney(d.price) : (car.isSample ? 'Sample' : 'Price not set');
    const name = esc(App.carTitle(car));
    const metaParts = [];
    if (d.mileage) metaParts.push(esc(App.formatMiles(d.mileage, AppState.settings.units)));
    if (d.city) metaParts.push(esc(d.city));
    if (d.titleStatus) metaParts.push(esc(App.titleStatusLabel(d.titleStatus)));
    const meta = metaParts.join(' · ');
    const img = car.photo || car.poster || (car.outsideShots && car.outsideShots[0] && car.outsideShots[0].dataUrl) || '';
    const badge = car.isSample ? '<span class="card-badge card-badge-sample">Sample car</span>' : '<span class="card-badge card-badge-local">On this device</span>';
    const saved = isSaved(car.id);
    const credit = car.photoCredit ? '<p class="card-credit">Photo: ' + esc(car.photoCredit) + '</p>' : '';

    card.innerHTML =
      '<button class="car-card-hit" type="button" data-open-car="' + esc(car.id) + '" aria-label="Open ' + name + '">' +
        '<div class="car-card-media">' +
          (img ? '<img class="car-card-img" src="' + esc(img) + '" alt="' + name + '" loading="lazy" decoding="async">' : '<div class="car-card-placeholder"><svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M5 11l2-4h10l2 4M4 11h16v5h-2a2 2 0 0 1-4 0H10a2 2 0 0 1-4 0H4z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span>No photo yet</span></div>') +
          '<div class="car-card-badges">' + badge + '</div>' +
        '</div>' +
        '<div class="car-card-body">' +
          '<p class="car-card-price">' + esc(price) + '</p>' +
          '<h3 class="car-card-title">' + name + '</h3>' +
          '<p class="car-card-meta">' + (meta || 'Details not added yet') + '</p>' +
          credit +
        '</div>' +
      '</button>' +
      '<div class="car-card-actions">' +
        '<button class="chip-btn card-save-btn" type="button" data-save-car="' + esc(car.id) + '">' + (saved ? 'Saved' : 'Save') + '</button>' +
        '<button class="chip-btn card-compare-btn" type="button" data-compare-car="' + esc(car.id) + '">' + (compareIds.includes(car.id) ? 'Added' : 'Compare') + '</button>' +
      '</div>';
    return card;
  }

  function buildSamplePosterMarkup() {
    return '<div class="car-card-placeholder"><svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M5 11l2-4h10l2 4M4 11h16v5h-2a2 2 0 0 1-4 0H10a2 2 0 0 1-4 0H4z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span>No photo yet</span></div>';
  }

  async function render() {
    const grid = $('findGrid');
    const count = $('findCount');
    if (!grid) return;
    if (!grid.dataset.loaded) {
      grid.innerHTML = '<div class="skeleton-card" aria-hidden="true"></div><div class="skeleton-card" aria-hidden="true"></div><div class="skeleton-card" aria-hidden="true"></div>';
    }
    const { all } = await getMergedListings();
    const filtered = applySearch(all);
    grid.innerHTML = '';
    if (filtered.length === 0) {
      grid.innerHTML = '<div class="empty-state" style="display:block;grid-column:1/-1;"><div class="empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="36" height="36"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M16.2 16.2 21 21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div><h2 class="empty-title">No cars match</h2><p class="empty-text">Try clearing a filter or searching for something else.</p></div>';
    } else {
      filtered.forEach(car => grid.appendChild(buildFindCard(car)));
    }
    grid.dataset.loaded = '1';
    if (count) count.textContent = filtered.length + (filtered.length === 1 ? ' car' : ' cars');
    syncCompareBar();
  }

  function makeSamplePoster() { return ''; }

  function syncCompareBar() {
    const bar = $('compareBar');
    const count = $('compareCount');
    if (!bar) return;
    const n = compareIds.length;
    bar.hidden = n === 0;
    if (count) count.textContent = String(n);
  }

  function toggleCompare(id) {
    if (compareIds.includes(id)) compareIds = compareIds.filter(x => x !== id);
    else {
      if (compareIds.length >= 3) { App.toast('You can compare up to 3 cars.'); return; }
      compareIds.push(id);
    }
    syncCompareBar();
    render();
  }

  function openCompare() {
    if (compareIds.length < 2) { App.toast('Pick at least 2 cars to compare.'); return; }
    getMergedListings().then(({all}) => {
      const cars = compareIds.map(id => all.find(c => c.id === id)).filter(Boolean);
      if (cars.length < 2) { App.toast('Could not load those cars.'); return; }
      const rows = [
        ['Price', c => (c.details.price?App.formatMoney(c.details.price):'Not set')],
        ['Year', c => c.details.year || 'Not set'],
        ['Mileage', c => (c.details.mileage?App.formatMiles(c.details.mileage, AppState.settings.units):'Not set')],
        ['Body', c => c.details.body || 'Not set'],
        ['Title', c => App.titleStatusLabel(c.details.titleStatus) || 'Not set'],
        ['Accidents', c => c.details.accidents || 'Not set'],
        ['Fuel', c => c.details.fuel || 'Not set'],
        ['Drive', c => c.details.drive || 'Not set'],
        ['City', c => c.details.city || 'Not set']
      ];
      let html = '<div class="compare-table-wrap"><table class="compare-table"><thead><tr><th>Feature</th>';
      cars.forEach(c => { html += '<th>' + esc(App.carTitle(c)) + (c.isSample ? ' <span class="muted">(Sample)</span>' : '') + '</th>'; });
      html += '</tr></thead><tbody>';
      rows.forEach(r => {
        html += '<tr><td class="compare-label">' + esc(r[0]) + '</td>';
        cars.forEach(c => { html += '<td>' + esc(String(r[1](c))) + '</td>'; });
        html += '</tr>';
      });
      html += '</tbody></table></div>';
      App.openModal({ title: 'Compare cars', bodyHTML: html, actions: [{ label: 'Close', className: 'btn-primary', onClick: App.closeModal }] });
    });
  }

  async function openCar(id) {
    const { all } = await getMergedListings();
    const car = all.find(c => c.id === id);
    if (!car) { App.toast('Car not found.'); return; }
    activeDetailCar = car;
    activeDetailView = 0;
    // Fill detail screen
    $('carDetailTitle').textContent = App.carTitle(car);
    const d = car.details || {};
    const meta = [d.year, d.make, d.model, d.trim].filter(Boolean).join(' ');
    $('carDetailLead').textContent = (car.isSample ? 'Sample car. Real photo. ' : '') + (meta || 'Details not added yet.');
    $('carDetailSampleBadge').hidden = !car.isSample;
    const hasPrice = d.price !== '' && d.price != null && Number(d.price) > 0 && !car.isSample;
    $('carDetailPrice').textContent = hasPrice ? App.formatMoney(d.price) : (car.isSample ? 'Sample' : 'Price not set');
    $('carDetailMeta').textContent = [d.mileage ? App.formatMiles(d.mileage, AppState.settings.units) : '', d.city || '', App.titleStatusLabel(d.titleStatus) || ''].filter(Boolean).join(' · ');
    // specs
    const specs = $('carDetailSpecs');
    const specItems = [
      ['Year', d.year], ['Make', d.make], ['Model', d.model], ['Trim', d.trim],
      ['Body', d.body], ['Engine', d.engine], ['Mileage', d.mileage ? App.formatMiles(d.mileage, AppState.settings.units) : ''],
      ['Title', App.titleStatusLabel(d.titleStatus)], ['Owners', d.owners], ['Accidents', d.accidents],
      ['Fuel', d.fuel || ''], ['Drive', d.drive || ''], ['City', d.city]
    ].filter(x => x[1]);
    specs.innerHTML = specItems.map(s => '<div class="spec-row"><span class="spec-label">' + esc(s[0]) + '</span><span class="spec-value">' + esc(String(s[1])) + '</span></div>').join('');
    // save btn
    $('carDetailSaveText').textContent = isSaved(car.id) ? 'Saved' : 'Save';
    // report card
    renderReportCard(car);
    renderTestDriveList(car);
    // offer
    $('offerNote').textContent = car.isSample ? 'Sample cars have no real seller contact. This shows how the message would look.' : (d.contact ? 'This will open a message to the seller contact.' : 'No contact info was added for this car.');
    const sms = $('offerSms');
    const msg = buildOfferMessage(car);
    sms.href = d.contact ? ('sms:' + encodeURIComponent(d.contact) + '?&body=' + encodeURIComponent(msg)) : '#';
    $('offerCopy').onclick = async () => { try { await navigator.clipboard.writeText(buildOfferMessage(car)); App.toast('Offer message copied.'); } catch(e){ App.toast('Could not copy.', {type:'error'}); } };
    $('carDetailSave').onclick = () => { toggleSaved(car.id); $('carDetailSaveText').textContent = isSaved(car.id) ? 'Saved' : 'Save'; render(); App.toast(isSaved(car.id)?'Saved.':'Removed from saved.'); };

    const open3d = $('carDetailOpen3d');
    const note3d = $('carDetail3dNote');
    const showroomMap = { sample_porsche: 0, sample_urus: 1, sample_ferrari: 2 };
    const has3d = Object.prototype.hasOwnProperty.call(showroomMap, car.id);
    if (note3d) note3d.textContent = has3d ? 'This sample car has a 3D showroom view.' : 'No 3D for this car. Real photos below show the actual car.';
    if (open3d) open3d.onclick = () => {
      if (!has3d) { App.toast('No 3D for this car yet. Photos are below.'); return; }
      Router.show('home');
      setTimeout(() => {
        if (window.Stage && typeof Stage.select === 'function') Stage.select(showroomMap[car.id]);
        const shell = document.getElementById('s3dShell');
        if (shell) shell.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    };

    renderCarDetailPhoto(car);
    Router.show('car');
  }

  function buildOfferMessage(car) {
    const d = car.details || {};
    const amount = $('offerAmount').value ? '$' + Number($('offerAmount').value).toLocaleString('en-US') : '[your offer]';
    const time = $('offerTime').value || '[pickup time]';
    const name = App.carTitle(car);
    return 'Hi, I am interested in your ' + name + (d.price ? ' listed for ' + App.formatMoney(d.price) : '') + '. I can offer ' + amount + ' and pick up around ' + time + '. Is it still available?';
  }

  function renderReportCard(car) {
    const d = car.details || {};
    const flags = [];
    // title
    if (d.titleStatus === 'clean') flags.push({level:'good', text:'Title: clean (seller says).'});
    else if (d.titleStatus === 'rebuilt') flags.push({level:'warn', text:'Title: rebuilt (seller says). Check repairs and inspection records.'});
    else if (d.titleStatus === 'salvage') flags.push({level:'bad', text:'Title: salvage (seller says). This can be hard to insure and register.'});
    else if (d.titleStatus === 'lien') flags.push({level:'warn', text:'Lien reported (seller says). Make sure the loan is paid off before you buy.'});
    else flags.push({level:'warn', text:'Title status not provided.'});

    // accidents
    if (d.accidents === 'none') flags.push({level:'good', text:'Accidents: none reported (seller says).'});
    else if (d.accidents === 'minor') flags.push({level:'warn', text:'Accidents: minor, repaired (seller says). Ask for photos and receipts.'});
    else if (d.accidents === 'major') flags.push({level:'bad', text:'Accidents: major, repaired (seller says). Get a mechanic inspection.'});
    else flags.push({level:'warn', text:'Accident history not answered.'});

    // service
    if (d.service && d.service.trim()) flags.push({level:'good', text:'Service records: seller provided notes.'});
    else flags.push({level:'warn', text:'No service records provided.'});

    // problems
    if (d.problemNone) flags.push({level:'good', text:'Known problems: seller says none they know of.'});
    else if (d.problems && d.problems.trim()) flags.push({level:'warn', text:'Known problems (seller says): ' + d.problems.trim()});
    else flags.push({level:'warn', text:'Known problems not answered.'});

    // VIN
    if (d.vin && String(d.vin).length === 17) flags.push({level:'good', text:'VIN provided (17 characters).'});
    else flags.push({level:'warn', text:'VIN not provided.'});

    const host = $('reportCard');
    host.innerHTML = flags.map(f => {
      const cls = f.level === 'good' ? 'flag-good' : (f.level === 'bad' ? 'flag-bad' : 'flag-warn');
      const label = f.level === 'good' ? 'Good' : (f.level === 'bad' ? 'Red flag' : 'Check');
      return '<div class="flag ' + cls + '"><span class="flag-dot" aria-hidden="true"></span><span class="flag-label">' + label + '</span><span class="flag-text">' + esc(f.text) + '</span></div>';
    }).join('') + '<p class="report-foot">This report is built from the seller\'s answers and public lookups. It is not a guarantee. Always inspect the car yourself.</p>';
  }

  function renderTestDriveList(car) {
    const d = car.details || {};
    const items = [
      'Check that the VIN on the car matches the title and the listing.',
      'Start the car cold and listen for strange sounds.',
      'Test brakes, steering, lights, and air conditioning.'
    ];
    if (d.accidents && d.accidents !== 'none') items.push('Look closely at the repair area and ask for receipts.');
    if (d.titleStatus && d.titleStatus !== 'clean') items.push('Ask about the title status and get the paperwork in writing.');
    if (d.problems && d.problems.trim()) items.push('Check the problem the seller mentioned: ' + d.problems.trim());
    if (!d.service) items.push('Ask for service records or receipts.');
    items.push('Take it for a drive on slow and fast roads.');
    const host = $('testDriveList');
    host.innerHTML = items.map((t, i) => '<label class="check-row"><input type="checkbox" class="check-input" data-td="' + i + '"><span class="check-box" aria-hidden="true"></span><span class="check-text">' + esc(t) + '</span></label>').join('');
  }

  function renderCarDetailPhoto(car) {
    const img = $('carDetailPhoto');
    const fallback = $('carDetailPhotoFallback');
    const creditEl = $('carDetailCredit');
    const flipBtn = $('carDetailFlip');
    if (!img) return;
    const views = getCarViews(car);
    const view = views[activeDetailView] || views[0] || null;
    if (!view) {
      img.hidden = true;
      img.removeAttribute('src');
      if (fallback) fallback.hidden = false;
      if (creditEl) { creditEl.hidden = true; creditEl.innerHTML = ''; }
      if (flipBtn) flipBtn.hidden = true;
      return;
    }
    img.hidden = false;
    if (fallback) fallback.hidden = true;
    img.onerror = () => { img.hidden = true; if (fallback) fallback.hidden = false; };
    img.onload = () => { img.hidden = false; if (fallback) fallback.hidden = true; };
    img.src = view.src;
    img.alt = view.alt || App.carTitle(car);
    if (creditEl) {
      if (view.creditName) {
        creditEl.hidden = false;
        creditEl.innerHTML = 'Photo: <a href="' + esc(view.creditFile || '#') + '" target="_blank" rel="noopener noreferrer">' + esc(view.creditName) + '</a>, ' +
          '<a href="' + esc(view.licenseUrl || 'https://creativecommons.org/licenses/by-sa/4.0/') + '" target="_blank" rel="noopener noreferrer">' + esc(view.license || 'CC BY-SA 4.0') + '</a>, via Wikimedia Commons';
      } else {
        creditEl.hidden = true;
        creditEl.innerHTML = '';
      }
    }
    if (flipBtn) {
      flipBtn.hidden = views.length < 2;
      flipBtn.onclick = () => {
        activeDetailView = activeDetailView === 0 ? 1 : 0;
        renderCarDetailPhoto(car);
        flipBtn.querySelector('.btn-text').textContent = activeDetailView === 0 ? 'Show rear view' : 'Show front view';
      };
      const txt = flipBtn.querySelector('.btn-text');
      if (txt) txt.textContent = activeDetailView === 0 ? 'Show rear view' : 'Show front view';
    }
  }

  function getCarViews(car) {
    if (car && car.photo) {
      const views = [{ src: car.photo, alt: car.photoAlt || App.carTitle(car), creditName: (car.photoCredit || '').split(',')[0] || '', creditFile: car.photoCreditUrl || '', license: 'CC BY-SA 4.0', licenseUrl: car.licenseUrl || 'https://creativecommons.org/licenses/by-sa/4.0/' }];
      // add rear view for known sample cars
      const rear = getSampleRear(car.id);
      if (rear) views.push(rear);
      return views;
    }
    const src = (car && car.poster) || (car && car.outsideShots && car.outsideShots[0] && car.outsideShots[0].dataUrl) || '';
    if (src) return [{ src, alt: App.carTitle(car), creditName: '', creditFile: '', license: '', licenseUrl: '' }];
    return [];
  }

  function getSampleRear(id) {
    const map = {
      sample_porsche: { src:'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Porsche_992_Turbo_S_1X7A0413.jpg/960px-Porsche_992_Turbo_S_1X7A0413.jpg', alt:'Porsche 911 Turbo S rear side view', creditName:'Alexander Migl', creditFile:'https://commons.wikimedia.org/wiki/File:Porsche_992_Turbo_S_1X7A0413.jpg', license:'CC BY-SA 4.0', licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/' },
      sample_urus: { src:'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/2019_Lamborghini_Urus%2C_rear_7.20.19.jpg/960px-2019_Lamborghini_Urus%2C_rear_7.20.19.jpg', alt:'Lamborghini Urus rear view', creditName:'Kevauto', creditFile:'https://commons.wikimedia.org/wiki/File:2019_Lamborghini_Urus,_rear_7.20.19.jpg', license:'CC BY-SA 4.0', licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/' },
      sample_ferrari: { src:'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cc/Ferrari_296_GTS_DSC_7001.jpg/960px-Ferrari_296_GTS_DSC_7001.jpg', alt:'Ferrari 296 GTS rear view', creditName:'Alexander Migl', creditFile:'https://commons.wikimedia.org/wiki/File:Ferrari_296_GTS_DSC_7001.jpg', license:'CC BY-SA 4.0', licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/' }
    };
    return map[id] || null;
  }

  function bind() {
    $('findSearch').addEventListener('input', render);
    $('findSort').addEventListener('change', render);
    ['findMinPrice','findMaxPrice','findMake','findMaxMiles','findMinYear','findCity'].forEach(id => {
      const el = $(id); if (el) { el.addEventListener('input', render); el.addEventListener('change', render); }
    });
    $('findClearFilters').addEventListener('click', () => {
      ['findSearch','findMinPrice','findMaxPrice','findMake','findMaxMiles','findMinYear','findCity'].forEach(id => { const el=$(id); if(el) el.value=''; });
      $('findSort').value='newest'; activeFilter='all';
      qa('#findFilterChips .chip').forEach(ch => ch.classList.toggle('is-active', ch.getAttribute('data-filter')==='all'));
      render();
    });
    qa('#findFilterChips .chip').forEach(ch => {
      ch.addEventListener('click', () => {
        activeFilter = ch.getAttribute('data-filter') || 'all';
        qa('#findFilterChips .chip').forEach(x => x.classList.toggle('is-active', x === ch));
        render();
      });
    });

    // compare
    $('compareOpen').addEventListener('click', openCompare);
    $('compareClear').addEventListener('click', () => { compareIds = []; syncCompareBar(); render(); });

    // help me choose
    $('helpChooseToggle').addEventListener('click', () => {
      const body = $('helpChooseBody');
      const open = body.hidden;
      body.hidden = !open;
      $('helpChooseToggle').querySelector('.btn-text').textContent = open ? 'Close' : 'Start';
    });
    $('helpChooseRun').addEventListener('click', runHelpChoose);
    $('helpChooseReset').addEventListener('click', () => {
      ['hqBudget','hqUse','hqPeople','hqFuel','hqDriving'].forEach(id=>{const el=$(id); if(el) el.value='';});
      $('helpResults').innerHTML = '';
    });

    // card actions
    document.addEventListener('click', (e) => {
      const saveBtn = e.target.closest('[data-save-car]');
      if (saveBtn) { e.preventDefault(); toggleSaved(saveBtn.getAttribute('data-save-car')); render(); App.renderHome(); return; }
      const cmpBtn = e.target.closest('[data-compare-car]');
      if (cmpBtn) { e.preventDefault(); toggleCompare(cmpBtn.getAttribute('data-compare-car')); return; }
    });

    $('carDetailBack').addEventListener('click', () => Router.back());
  }

  async function runHelpChoose() {
    const budget = Number($('hqBudget').value) || Infinity;
    const use = $('hqUse').value;
    const people = $('hqPeople').value;
    const fuel = $('hqFuel').value;
    const driving = $('hqDriving').value;
    const { all } = await getMergedListings();
    const scored = all.map(car => {
      const d = car.details || {};
      let score = 0; const reasons = [];
      const price = Number(d.price) || 0;
      if (price > 0 && price <= budget) { score += 3; reasons.push('Fits your budget.'); }
      else if (price > budget) { score -= 2; reasons.push('Over your budget.'); }
      const body = String(d.body||'').toLowerCase();
      const seats = Number(d.seats) || (body.includes('suv')||body.includes('truck')||body.includes('wagon')?5:5);
      if (use === 'family' && (body.includes('suv')||body.includes('wagon')||body.includes('van'))) { score+=2; reasons.push('Good for family space.'); }
      if (use === 'commute' && (body.includes('sedan')||body.includes('hatchback'))) { score+=2; reasons.push('Easy for daily driving.'); }
      if (use === 'hauling' && body.includes('truck')) { score+=3; reasons.push('Built for hauling.'); }
      if (use === 'first' && price > 0 && price <= 12000) { score+=2; reasons.push('Lower price for a first car.'); }
      if (people === '6+' && (body.includes('suv')||body.includes('van')||body.includes('truck'))) { score+=2; reasons.push('More room for people.'); }
      if (people === '1-2' && (body.includes('sedan')||body.includes('hatchback')||body.includes('coupe'))) { score+=1; reasons.push('Good size for 1-2 people.'); }
      const carFuel = String(d.fuel||'gas').toLowerCase();
      if (fuel !== 'any' && carFuel === fuel) { score+=2; reasons.push('Matches fuel choice.'); }
      if (driving === 'lot' && (carFuel === 'hybrid' || carFuel === 'electric' || (Number(d.mileage)||0) < 80000)) { score+=1; reasons.push('Good for lots of driving.'); }
      if ((Number(d.mileage)||0) < 60000) { score+=1; reasons.push('Lower mileage.'); }
      if (d.titleStatus === 'clean') { score+=1; reasons.push('Clean title (seller says).'); }
      return { car, score, reasons };
    }).filter(x => x.score > -1).sort((a,b)=>b.score-a.score).slice(0,4);

    const host = $('helpResults');
    if (scored.length === 0) { host.innerHTML = '<p class="muted">No matches. Try a bigger budget or fewer filters.</p>'; return; }
    host.innerHTML = '<p class="help-results-title">Good matches</p>' + scored.map(s => {
      const c = s.car; const d = c.details||{};
      return '<button class="help-result" type="button" data-open-car="' + esc(c.id) + '">' +
        '<span class="help-result-name">' + esc(App.carTitle(c)) + '</span>' +
        '<span class="help-result-price">' + esc(d.price?App.formatMoney(d.price):'Price not set') + '</span>' +
        '<span class="help-result-reason">' + esc(s.reasons.slice(0,2).join(' ')) + '</span>' +
      '</button>';
    }).join('');
  }

  function openSample() {
    // open first sample car
    const samples = window.SampleCars ? window.SampleCars.getAll() : [];
    if (samples[0]) openCar(samples[0].id);
    else Router.show('find');
  }

  async function init() { bind(); await render(); }

  window.Find = { init, render, openCar, getAllListings: async () => { const m = await getMergedListings(); return m.all; }, openSample, makeSamplePoster };
})();