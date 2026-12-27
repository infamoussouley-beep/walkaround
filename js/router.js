/* WALKAROUND router.js - simple screen router */
(function () {
  'use strict';

  const screens = () => Array.from(document.querySelectorAll('.screen[data-screen]'));
  const tabs = () => Array.from(document.querySelectorAll('.nav-tab[data-screen]'));

  let current = 'home';
  let historyStack = [];
  let onShowHandlers = [];

  function getScreen(name) {
    return document.querySelector('.screen[data-screen="' + CSS.escape(name) + '"]');
  }

  function titleFor(name) {
    const map = {
      home: 'Home',
      find: 'Find a car',
      capture: 'Sell',
      cars: 'My cars',
      swipe: 'Swipe',
      spin: '360 spin',
      details: 'Details',
      listing: 'Listing',
      guides: 'Guides',
      settings: 'Settings',
      video: 'Tour video',
      car: 'Car',
      chooser: 'Welcome'
    };
    return map[name] || 'Walkaround';
  }

  function show(name, opts) {
    const options = opts || {};
    const target = getScreen(name);
    if (!target) {
      console.warn('Unknown screen:', name);
      return;
    }
    const prev = current;
    if (!options.fromBack && prev && prev !== name && prev !== 'chooser') {
      historyStack.push(prev);
      if (historyStack.length > 30) historyStack.shift();
    }
    current = name;
    screens().forEach((s) => {
      const active = s.getAttribute('data-screen') === name;
      s.classList.toggle('is-active', active);
      s.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    tabs().forEach((tab) => {
      const tabScreen = tab.getAttribute('data-screen');
      // Map capture to "Sell" tab
      const active = tabScreen === name || (tabScreen === 'capture' && name === 'capture');
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    // Top bar
    const title = document.getElementById('topbarTitle');
    if (title) title.textContent = titleFor(name);
    const backBtn = document.getElementById('topBackBtn');
    if (backBtn) {
      const showBack = historyStack.length > 0 && name !== 'home' && name !== 'chooser';
      backBtn.hidden = !showBack;
    }
    // Scroll main to top
    const main = document.getElementById('main');
    if (main) {
      main.scrollTop = 0;
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    onShowHandlers.forEach((fn) => {
      try { fn(name, prev, options); } catch (e) { console.error('onShow handler error', e); }
    });
    // Fire screen change event for scroll-reveal
    try { document.dispatchEvent(new CustomEvent('app:screenchange', { detail: { screen: name } })); } catch(e) {}
  }

  function back() {
    if (historyStack.length > 0) {
      const prev = historyStack.pop();
      show(prev, { fromBack: true });
      return;
    }
    show('home', { fromBack: true });
  }

  function onShow(fn) { onShowHandlers.push(fn); }
  function getCurrent() { return current; }
  function resetHistory() { historyStack = []; }

  window.Router = { show, back, onShow, getCurrent, resetHistory, titleFor };
})();