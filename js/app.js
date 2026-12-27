/* WALKAROUND app.js - app glue */
(function () {
  'use strict';

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(msg, opts) {
    const wrap = $('toastWrap');
    if (!wrap) return;
    const t = document.createElement('div');
    t.className = 'toast' + (opts && opts.type === 'error' ? ' toast-error' : '') + (opts && opts.type === 'success' ? ' toast-success' : '');
    t.textContent = msg;
    wrap.appendChild(t);
    requestAnimationFrame(() => t.classList.add('is-show'));
    const ms = (opts && opts.duration) || 2600;
    setTimeout(() => {
      t.classList.remove('is-show');
      setTimeout(() => t.remove(), 220);
    }, ms);
  }

  function confirmDialog({ title, message, okText, cancelText, danger }) {
    return new Promise((resolve) => {
      const modal = $('modal');
      const mTitle = $('modalTitle');
      const mBody = $('modalBody');
      const mActions = $('modalActions');
      if (!modal) { resolve(window.confirm(message || title || 'Are you sure?')); return; }
      mTitle.textContent = title || 'Confirm';
      mBody.innerHTML = '<p class="modal-message">' + esc(message || '') + '</p>';
      mActions.innerHTML = '';
      const cancel = document.createElement('button');
      cancel.className = 'btn btn-ghost btn-compact';
      cancel.type = 'button';
      cancel.textContent = cancelText || 'Cancel';
      const ok = document.createElement('button');
      ok.className = 'btn btn-compact ' + (danger ? 'btn-danger' : 'btn-primary');
      ok.type = 'button';
      ok.innerHTML = danger ? '<span class="btn-text">' + esc(okText || 'Delete') + '</span>' : '<span class="btn-glow" aria-hidden="true"></span><span class="btn-text">' + esc(okText || 'OK') + '</span>';
      mActions.appendChild(cancel);
      mActions.appendChild(ok);

      function close(val) {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        cancel.removeEventListener('click', onCancel);
        ok.removeEventListener('click', onOk);
        $('modalBackdrop').removeEventListener('click', onCancel);
        resolve(val);
      }
      function onCancel() { close(false); }
      function onOk() { close(true); }
      cancel.addEventListener('click', onCancel);
      ok.addEventListener('click', onOk);
      $('modalBackdrop').addEventListener('click', onCancel);
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      ok.focus();
    });
  }

  function openModal({ title, bodyHTML, actions }) {
    const modal = $('modal');
    $('modalTitle').textContent = title || '';
    $('modalBody').innerHTML = bodyHTML || '';
    const mActions = $('modalActions');
    mActions.innerHTML = '';
    (actions || []).forEach((a) => {
      const b = document.createElement('button');
      b.className = 'btn btn-compact ' + (a.className || 'btn-ghost');
      b.type = 'button';
      b.textContent = a.label;
      b.addEventListener('click', () => { if (a.onClick) a.onClick(); });
      mActions.appendChild(b);
    });
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    const modal = $('modal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function formatMoney(n) {
    const num = Number(n);
    if (!isFinite(num) || n === '' || n === null || n === undefined) return '';
    return '$' + num.toLocaleString('en-US');
  }

  function formatMiles(n, units) {
    const num = Number(n);
    if (!isFinite(num) || n === '' || n === null || n === undefined) return '';
    const u = units === 'km' ? 'km' : 'miles';
    return num.toLocaleString('en-US') + ' ' + u;
  }

  function carTitle(car) {
    const d = car.details || {};
    const parts = [d.year, d.make, d.model, d.trim].map(v => String(v || '').trim()).filter(Boolean);
    return parts.length ? parts.join(' ') : (car.name || 'Car');
  }

  function carPrice(car) {
    const p = (car.details || {}).price;
    if (p === '' || p === null || p === undefined) return 'Price not set';
    return formatMoney(p);
  }

  function getActiveCarId() { return window.AppState.activeCarId || null; }
  function setActiveCarId(id) { window.AppState.activeCarId = id; try { localStorage.setItem('wa_activeCar', id || ''); } catch (e) {} }

  const AppState = {
    activeCarId: null,
    settings: { units: 'miles', lang: 'en', textSize: 'normal' },
    deferredInstall: null
  };
  window.AppState = AppState;
  window.App = { $, q, qa, esc, toast, confirmDialog, openModal, closeModal, formatMoney, formatMiles, carTitle, carPrice, getActiveCarId, setActiveCarId };

  // ---------- navigation wiring ----------
  function bindNav() {
    qa('.nav-tab[data-screen]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const screen = btn.getAttribute('data-screen');
        if (screen === 'capture') {
          // Sell flow: go to capture (will show setup if no active car)
          Router.show('capture');
          if (window.Capture && typeof window.Capture.prepareNew === 'function') {
            // don't force new; capture decides based on active car
          }
        } else {
          Router.show(screen);
        }
        if (screen === 'settings') Router.show('settings');
      });
    });

    const brand = $('brandHome');
    if (brand) brand.addEventListener('click', () => { Router.resetHistory(); Router.show('home'); });

    const back = $('topBackBtn');
    if (back) back.addEventListener('click', () => Router.back());

    const topSettings = $('topSettingsBtn');
    if (topSettings) topSettings.addEventListener('click', () => Router.show('settings'));

    // Home button
    const heroAdd = $('heroAddCar');
    if (heroAdd) heroAdd.addEventListener('click', () => { Router.show('capture'); if (window.Capture) window.Capture.startNew(); });

    // data-goto buttons
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-goto]');
      if (!el) return;
      const target = el.getAttribute('data-goto');
      if (target) Router.show(target);
      if (target === 'settings') {
        const tab = el.getAttribute('data-settings-tab');
        if (tab === 'privacy') {
          const p = $('privacyPanel');
          if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (tab === 'about') {
          const a = $('aboutPanel');
          if (a) a.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });

    // modal close
    const modalClose = $('modalClose');
    if (modalClose) modalClose.addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
  }

  async function setSettingAndApply(key, value) {
    AppState.settings[key] = value;
    try { await DB.setSetting(key, value); } catch (e) { console.warn('setting save failed', e); }
  }

  async function markOnboarded() {
    await setSettingAndApply('onboarded', true);
  }

  // ---------- settings ----------
  async function loadSettings() {
    try {
      const units = await DB.getSetting('units', 'miles');
      const lang = await DB.getSetting('lang', 'en');
      const textSize = await DB.getSetting('textSize', 'normal');
      const onboarded = await DB.getSetting('onboarded', false);
      AppState.settings.units = units || 'miles';
      AppState.settings.lang = lang || 'en';
      AppState.settings.textSize = textSize || 'normal';
      AppState.settings.onboarded = !!onboarded;
    } catch (e) {
      console.warn('loadSettings failed', e);
    }
    applySettings();
  }

  function applySettings() {
    document.body.classList.toggle('text-large', AppState.settings.textSize === 'large');
    document.body.classList.toggle('text-xlarge', AppState.settings.textSize === 'xlarge');
    document.documentElement.lang = AppState.settings.lang === 'es' ? 'es' : 'en';

    const units = $('settingUnits');
    if (units) units.value = AppState.settings.units || 'miles';
    const lang = $('settingLang');
    if (lang) lang.value = AppState.settings.lang || 'en';
    const textSize = $('settingTextSize');
    if (textSize) textSize.value = AppState.settings.textSize || 'normal';
    const mu = $('mileageUnit');
    if (mu) mu.textContent = AppState.settings.units === 'km' ? 'km' : 'miles';

    // lang toggle label
    const langToggle = $('langToggle');
    if (langToggle) langToggle.textContent = AppState.settings.lang === 'es' ? 'ES / EN' : 'EN / ES';
    applyLanguage(AppState.settings.lang || 'en');
  }

  function bindSettings() {
    const units = $('settingUnits');
    if (units) units.addEventListener('change', async () => { await setSettingAndApply('units', units.value); applySettings(); if (window.Details) window.Details.refresh(); });
    const lang = $('settingLang');
    if (lang) lang.addEventListener('change', async () => { await setSettingAndApply('lang', lang.value); applySettings(); });
    const textSize = $('settingTextSize');
    if (textSize) textSize.addEventListener('change', async () => { await setSettingAndApply('textSize', textSize.value); applySettings(); });

    const langToggle = $('langToggle');
    if (langToggle) langToggle.addEventListener('click', async () => {
      const next = AppState.settings.lang === 'es' ? 'en' : 'es';
      await setSettingAndApply('lang', next);
      applySettings();
      toast(next === 'es' ? 'Idioma: Español' : 'Language: English');
    });

    const exportBtn = $('btnExportBackup');
    if (exportBtn) exportBtn.addEventListener('click', handleExport);
    const importInput = $('importBackupInput');
    if (importInput) importInput.addEventListener('change', handleImport);
    const deleteAll = $('btnDeleteAll');
    if (deleteAll) deleteAll.addEventListener('click', handleDeleteAll);

    // capture export button
    const capExport = $('captureExportBackup');
    if (capExport) capExport.addEventListener('click', handleExport);
  }

  async function handleExport() {
    try {
      const data = await DB.exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = 'walkaround-backup-' + stamp + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      const status = $('backupStatus');
      if (status) status.textContent = 'Backup downloaded. Keep it somewhere safe.';
      toast('Backup downloaded.');
    } catch (e) {
      console.error(e);
      toast('Could not export backup.', { type: 'error' });
    }
  }

  async function handleImport(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      await DB.importBackup(payload);
      toast('Backup imported.');
      const status = $('backupStatus');
      if (status) status.textContent = 'Backup imported.';
      if (window.Capture) await window.Capture.refreshCarsList();
      if (window.Find) await window.Find.render();
      Router.show('cars');
    } catch (err) {
      console.error(err);
      toast('Could not import that file.', { type: 'error' });
    } finally {
      e.target.value = '';
    }
  }

  async function handleDeleteAll() {
    const ok = await confirmDialog({
      title: 'Delete all my data?',
      message: 'This removes all cars, photos, and settings from this device. This cannot be undone. Export a backup first if you want to keep a copy.',
      okText: 'Delete everything',
      cancelText: 'Keep my data',
      danger: true
    });
    if (!ok) return;
    try {
      await DB.deleteAllData();
      setActiveCarId(null);
      AppState.settings = { units: 'miles', lang: 'en', textSize: 'normal' };
      applySettings();
      toast('All data deleted.');
      if (window.Capture) window.Capture.reset();
      if (window.Find) window.Find.render();
      Router.resetHistory();
      Router.show('home');
    } catch (e) {
      console.error(e);
      toast('Could not delete data.', { type: 'error' });
    }
  }

  // ---------- language (simple) ----------
  const I18N = {
    es: {
      'nav.home': 'Inicio',
      'nav.find': 'Buscar',
      'nav.sell': 'Vender',
      'nav.mycars': 'Mis autos',
      'nav.guides': 'Guías',
      'nav.swipe': 'Deslizar'
    },
    en: {
      'nav.home': 'Home',
      'nav.find': 'Find',
      'nav.sell': 'Sell',
      'nav.mycars': 'My Cars',
      'nav.guides': 'Guides',
      'nav.swipe': 'Swipe'
    }
  };

  function setText(parent, selector, text) {
    if (!parent) return;
    const el = parent.querySelector(selector);
    if (el) el.textContent = text;
  }

  function applyLanguage(lang) {
    const dict = I18N[lang] || I18N.en;
    qa('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    const heroAdd = $('heroAddCar');
    if (heroAdd) {
      setText(heroAdd, '.btn-home-big-label', lang === 'es' ? 'Poner mi auto en venta' : 'List my car');
      setText(heroAdd, '.btn-text', lang === 'es' ? 'Poner mi auto en venta' : 'List my car');
    }
    const headline = q('.story-headline');
    if (headline) headline.textContent = lang === 'es' ? 'Muestra tu auto desde todos los lados.' : 'Sell your car with every angle shown.';
    const lead = q('.story-lead');
    if (lead) lead.textContent = lang === 'es' ? 'Toma fotos con guía, escribe los detalles y deja que los compradores vean el auto por dentro y por fuera.' : 'Take guided photos, list every detail, and buyers see the car inside and out.';
    const ctaNote = q('.home-cta-note');
    if (ctaNote) ctaNote.textContent = lang === 'es' ? '¿Quieres comprar? Usa la pestaña Buscar abajo.' : 'Buying a car? Use the Find tab below.';
    const hHow = q('.how-it-works .story-kicker');
    if (hHow) hHow.textContent = lang === 'es' ? 'Cómo funciona' : 'How it works';
    const hTruth = q('.truth-line .story-kicker');
    if (hTruth) hTruth.textContent = lang === 'es' ? 'Los números reales' : 'The real numbers';
    const howTitles = qa('.how-title');
    const howTexts = qa('.how-text');
    const esT = ['Toma las fotos', 'Pon los detalles', 'Compártelo'];
    const enT = ['Take the photos', 'Add the details', 'Share it'];
    const esX = ['Sigue la guía alrededor de tu auto. Te dice dónde pararte.', 'Escribe los datos de tu auto. Hacemos el anuncio por ti.', 'Copia tu anuncio y publícalo donde quieras.'];
    const enX = ['Follow the guide around your car. It tells you where to stand.', 'Type the facts about your car. We build the listing for you.', 'Copy your listing and post it where you want.'];
    howTitles.forEach((el, i) => { el.textContent = (lang === 'es' ? esT : enT)[i] || el.textContent; });
    howTexts.forEach((el, i) => { el.textContent = (lang === 'es' ? esX : enX)[i] || el.textContent; });
    const tNums = qa('.truth-label');
    const esN = ['autos para ver en 3D', 'fotos de afuera', 'fotos de adentro', 'cuentas necesarias'];
    const enN = ['cars to spin in 3D', 'outside photos', 'inside photos', 'accounts needed'];
    tNums.forEach((el, i) => { el.textContent = (lang === 'es' ? esN : enN)[i] || el.textContent; });
  }

  // ---------- install prompt & SW ----------
  function bindInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      AppState.deferredInstall = e;
      const btn = $('installBtn');
      if (btn) btn.hidden = false;
    });
    const btn = $('installBtn');
    if (btn) btn.addEventListener('click', async () => {
      if (!AppState.deferredInstall) return;
      AppState.deferredInstall.prompt();
      try { await AppState.deferredInstall.userChoice; } catch (e) {}
      AppState.deferredInstall = null;
      btn.hidden = true;
    });
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      return; // avoid noisy errors on file://
    }
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('SW registration failed', err);
      });
    });
  }

  // ---------- home dynamic rows ----------
  async function renderHome() {
    // Render sample/featured rows on home
    const container = $('homeRows');
    if (!container) return;
    if (!window.Find || !window.Find.getAllListings) return;
    const cars = await window.Find.getAllListings();
    const featured = cars.slice(0, 6);
    const under10k = cars.filter(c => !c.isSample && Number((c.details||{}).price) > 0 && Number((c.details||{}).price) <= 10000).slice(0, 6);
    const suvs = cars.filter(c => /suv/i.test(String((c.details||{}).body||''))).slice(0, 6);
    container.innerHTML = '';
    container.appendChild(buildRow('New listings', featured));
    if (under10k.length) container.appendChild(buildRow('Under $10,000', under10k));
    if (suvs.length) container.appendChild(buildRow('SUVs', suvs));
  }

  function buildRow(title, cars) {
    const section = document.createElement('div');
    section.className = 'home-row';
    const head = document.createElement('div');
    head.className = 'home-row-head';
    head.innerHTML = '<h2 class="home-row-title">' + esc(title) + '</h2><button class="chip-btn" type="button" data-goto="find">See all</button>';
    section.appendChild(head);
    const scroller = document.createElement('div');
    scroller.className = 'home-row-scroll';
    cars.forEach((car) => { scroller.appendChild(buildCarCard(car, { compact: true })); });
    section.appendChild(scroller);
    return section;
  }

  function buildCarCard(car, opts) {
    const d = car.details || {};
    const card = document.createElement('article');
    card.className = 'car-card' + (opts && opts.compact ? ' car-card-compact' : '');
    const hasPrice = d.price !== '' && d.price !== undefined && d.price !== null && Number(d.price) > 0 && !car.isSample;
    const price = hasPrice ? formatMoney(d.price) : (car.isSample ? 'Sample' : 'Price not set');
    const name = esc(carTitle(car));
    const metaParts = [];
    if (d.mileage) metaParts.push(esc(formatMiles(d.mileage, AppState.settings.units)));
    if (d.city) metaParts.push(esc(d.city));
    if (d.titleStatus) metaParts.push(esc(titleStatusLabel(d.titleStatus)));
    const meta = metaParts.join(' · ');
    const img = car.photo || car.poster || (car.outsideShots && car.outsideShots[0] && car.outsideShots[0].dataUrl) || '';
    const badge = car.isSample ? '<span class="card-badge card-badge-sample">Sample car</span>' : '<span class="card-badge card-badge-local">On this device</span>';
    const credit = car.photoCredit ? '<p class="card-credit">Photo: ' + esc(car.photoCredit) + '</p>' : '';

    card.innerHTML = '' +
      '<button class="car-card-hit" type="button" data-open-car="' + esc(car.id) + '" aria-label="Open ' + name + '">' +
        '<div class="car-card-media">' +
          (img ? '<img class="car-card-img" src="' + esc(img) + '" alt="' + esc(car.photoAlt || name) + '" loading="lazy" decoding="async">' : '<div class="car-card-placeholder"><svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M5 11l2-4h10l2 4M4 11h16v5h-2a2 2 0 0 1-4 0H10a2 2 0 0 1-4 0H4z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span>No photo yet</span></div>') +
          '<div class="car-card-badges">' + badge + '</div>' +
        '</div>' +
        '<div class="car-card-body">' +
          '<p class="car-card-price">' + esc(price) + '</p>' +
          '<h3 class="car-card-title">' + name + '</h3>' +
          '<p class="car-card-meta">' + (meta || 'Details not added yet') + '</p>' +
          credit +
        '</div>' +
      '</button>';
    return card;
  }

  function titleStatusLabel(v) {
    const map = { clean: 'Clean title', rebuilt: 'Rebuilt', salvage: 'Salvage', lien: 'Lien' };
    return map[v] || v;
  }

  // Global click handler for open-car
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-car]');
    if (btn) {
      const id = btn.getAttribute('data-open-car');
      if (window.Find && typeof window.Find.openCar === 'function') window.Find.openCar(id);
      else if (window.Spin && typeof window.Spin.openForCar === 'function') window.Spin.openForCar(id);
    }
  });

  // ---------- init ----------
  function initReveal() {
    document.documentElement.classList.add('js');
    const items = qa('.reveal');
    if (!items.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach(el => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(el => io.observe(el));
  }

  function initNavAutoHide() {
    const nav = q('.nav');
    if (!nav) return;
    function scrollY() {
      return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
    }
    let lastY = scrollY();
    let ticking = false;
    function show() { nav.classList.remove('nav-hidden'); }
    function hide() { nav.classList.add('nav-hidden'); }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = scrollY();
        const delta = y - lastY;
        if (y <= 10) show();
        else if (delta > 10 && y > 80) hide();
        else if (delta < -10) show();
        if (Math.abs(delta) > 10 || y <= 10) lastY = y;
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    // show on screen change
    if (window.Router && typeof Router.onShow === 'function') Router.onShow(() => { show(); lastY = scrollY(); });
    // keyboard focus brings it back
    nav.addEventListener('focusin', show);
  }

  async function init() {
    bindNav();
    bindInstall();
    registerSW();
    await loadSettings();
    bindSettings();
    initReveal();
    initNavAutoHide();

    // restore active car
    try {
      const saved = localStorage.getItem('wa_activeCar');
      if (saved) AppState.activeCarId = saved;
    } catch (e) {}

    // Init modules
    if (window.SampleCars && typeof window.SampleCars.init === 'function') window.SampleCars.init();
    if (window.Stage && typeof window.Stage.init === 'function') window.Stage.init();
    if (window.Capture && typeof window.Capture.init === 'function') await window.Capture.init();
    if (window.Spin && typeof window.Spin.init === 'function') window.Spin.init();
    if (window.Details && typeof window.Details.init === 'function') window.Details.init();
    if (window.Listing && typeof window.Listing.init === 'function') window.Listing.init();
    if (window.Guides && typeof window.Guides.init === 'function') window.Guides.init();
    if (window.Video && typeof window.Video.init === 'function') window.Video.init();
    if (window.Find && typeof window.Find.init === 'function') await window.Find.init();
    if (window.Swipe && typeof window.Swipe.init === 'function') window.Swipe.init();

    // Offline message (3D needs internet)
    const offlineBanner = $('offlineBanner');
    const syncOffline = () => { if (offlineBanner) offlineBanner.hidden = navigator.onLine !== false; };
    window.addEventListener('online', syncOffline);
    window.addEventListener('offline', syncOffline);
    syncOffline();

    // Open on Home
    Router.show('home');

    // Render home rows after a tick (Find may be ready)
    setTimeout(() => { renderHome().catch(console.error); }, 50);
    Router.onShow((name) => {
      if (name === 'home') renderHome().catch(console.error);
      if (name === 'cars' && window.Capture) window.Capture.refreshCarsList();
      if (name === 'capture' && window.Capture) {
        const ws = document.getElementById('captureWorkspace');
        if (ws && ws.hidden) window.Capture.openActiveIfAny().catch(console.error);
      }
      if (name === 'details' && window.Details) window.Details.refresh();
      if (name === 'listing' && window.Listing) window.Listing.refresh();
      if (name === 'find' && window.Find) window.Find.render();
      if (name === 'guides' && window.Guides) window.Guides.render();
      if (name === 'swipe' && window.Swipe) window.Swipe.render();
    });

    // Ask for persistent storage
    try {
      if (navigator.storage && navigator.storage.persist) {
        const persisted = await navigator.storage.persisted();
        if (!persisted) {
          // don't nag immediately; ask once later when they create a car
        }
      }
    } catch (e) {}
  }

  window.App.renderHome = renderHome;
  window.App.buildCarCard = buildCarCard;
  window.App.titleStatusLabel = titleStatusLabel;
  window.App.applySettings = applySettings;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ---- Scroll-reveal: panels and sections rise in as you scroll ----
  (function initReveal() {
    if (!window.IntersectionObserver) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });

    function attachReveal(root) {
      (root || document).querySelectorAll('.reveal, .reveal-stagger').forEach(el => {
        // only attach if not already visible (prevents re-triggering on tab switch)
        if (!el.classList.contains('is-visible')) obs.observe(el);
      });
    }

    // Run on first load
    attachReveal();

    // Re-run whenever a new screen becomes active (tab switches)
    document.addEventListener('app:screenchange', (e) => {
      if (e.detail && e.detail.screen) {
        const scr = document.getElementById('screen-' + e.detail.screen);
        if (scr) setTimeout(() => attachReveal(scr), 50);
      }
    });

    window.App.attachReveal = attachReveal;
  })();

})();