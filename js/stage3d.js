/* Showroom: real 3D car models through the Sketchfab viewer. The old photo stage is kept in js/stage.js. */
(function () {
  'use strict';
  const M = 'https://media.sketchfab.com/models/';
  const CARS = [
    { name: 'Porsche 911 Turbo S', uid: '877b1bc1739f4a2bb65d62fd7ffd9f75', by: 'n.brizitskaya', user: 'n.brizitskaya', lic: 'by', front: 0, seat: { side: -0.01, along: -0.05, up: 0.05 },
      pic: M + '877b1bc1739f4a2bb65d62fd7ffd9f75/thumbnails/c6ced0cd9a56494da43445a22a2d767d/723a774c036d48a0a4e3beb1645166a0.jpeg' },
    { name: 'Lamborghini Urus SE', uid: 'cc113385b7e34481af5e50a2fb8b6b2e', by: 'Ddiaz Design', user: 'ddiaz-design', lic: 'by', front: -90,
      pic: M + 'cc113385b7e34481af5e50a2fb8b6b2e/thumbnails/66a5ca7e747f497e8db3b039e93ef224/be92ba6735fa42aeb2dcddc8e5d02e64.jpeg' },
    { name: 'Ferrari F8 Spider', uid: 'e57f64cb32c54f7e8851ec23875bdff6', by: 'Ddiaz Design', user: 'ddiaz-design', lic: 'by-nc-sa', front: -90,
      pic: M + 'e57f64cb32c54f7e8851ec23875bdff6/thumbnails/482e5f2446ff46f6ab52a73d3d2236a8/59b59c5fb71f4da7b0092b57c56f71fe.jpeg' },
    { name: "BMW M4 Competition", uid: 'f8141ecd755547989c9209784b71ad43', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90,
      pic: "https://media.sketchfab.com/models/f8141ecd755547989c9209784b71ad43/thumbnails/ee40835361884cfbb150e56f5b06c790/4f6c9a70c918408c9a7ebda7276eb4f4.jpeg" },
    { name: "Mercedes-AMG G 63", uid: '64db1862be754722bbf4f23695bf06a5', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90,
      pic: "https://media.sketchfab.com/models/64db1862be754722bbf4f23695bf06a5/thumbnails/41c785da8e3c427a9765f00f8317641c/f09fe6f0e1a7409d868be7da25db6cce.jpeg" },
    { name: "Audi RS6 Avant", uid: '980dbda2cbbb4bae8decaed2fa80aa0c', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90,
      pic: "https://media.sketchfab.com/models/980dbda2cbbb4bae8decaed2fa80aa0c/thumbnails/35fd3e5e50444d72b4718a1964cdd832/c336367b4dab4c78a73bb22662219e78.jpeg" },
    { name: 'Land Rover Defender', uid: '0fbbc07768a5456c9f6f8c9c7e048d28', by: "Ddiaz Design", user: 'ddiaz-design', lic: 'by', front: -90,
      pic: "https://media.sketchfab.com/models/0fbbc07768a5456c9f6f8c9c7e048d28/thumbnails/479b6048507a46958f37f0343b4e2beb/7d711bcc304c4a979002dd41ac77ad79.jpeg" },
    { name: "Ford Mustang GT", uid: '16f0753d26a04a089223f2d9107a777f', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90, seat: { side: -0.006, along: -0.095, up: 0.031 },
      pic: "https://media.sketchfab.com/models/16f0753d26a04a089223f2d9107a777f/thumbnails/62f9ccf4718f4cb1acb869554ba2b7c3/a86ccd10f01d47b9ad9ecd0d072f7346.jpeg" },
    { name: "Corvette C8 Stingray", uid: '01d63aa7013347acbfa62bc00e0b2df6', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by', front: -90, seat: { side: 0.008, along: -0.065, up: 0.032 },
      pic: "https://media.sketchfab.com/models/01d63aa7013347acbfa62bc00e0b2df6/thumbnails/c008e1a7eb2849159ba66ae093547287/8bb8dafd384845b2ad7aae4101c5cb0b.jpeg" },
    { name: "Dodge Challenger Demon", uid: 'f18a616249004924889cdec54417d950', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90,
      pic: "https://media.sketchfab.com/models/f18a616249004924889cdec54417d950/thumbnails/ec2c76ed9c1f449b9440b47996d7a582/5382dc965c2d44dba77635cf54633a9e.jpeg" },
    { name: "Nissan GT-R", uid: 'a0a846f246634c7db3675c7570e83c94', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90,
      pic: "https://media.sketchfab.com/models/a0a846f246634c7db3675c7570e83c94/thumbnails/12a50ffa82e54e2f86ddb70ae85a77c4/b2acc3a177d945278678ffe92256dc42.jpeg" },
    { name: 'Bugatti Chiron', uid: '6a7520f6853f433eb200ed10fef96f94', by: "Ddiaz Design", user: 'ddiaz-design', lic: 'by-nc-sa', front: -90, seat: { side: 0.03, along: -0.012, up: 0.035 },
      pic: "https://media.sketchfab.com/models/6a7520f6853f433eb200ed10fef96f94/thumbnails/1a3703445ea54662b8edc7f4362be2e7/2c40b774d0704512ba2a82bc9358a230.jpeg" },
    { name: "McLaren 720S", uid: '97ea6542578c4ae1a0045c80551bd903', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by', front: -90,
      pic: "https://media.sketchfab.com/models/97ea6542578c4ae1a0045c80551bd903/thumbnails/8c185e5e7cdb41dfbd904a7c6202505c/8904e0e2de6a4ed0b8ee55670b702b04.jpeg" },
    { name: "Honda Civic Type R", uid: '8c9484184a2b4254aafd67418b8c18db', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90, seat: { up: 0.038 },
      pic: "https://media.sketchfab.com/models/8c9484184a2b4254aafd67418b8c18db/thumbnails/1f0e50e0182f4eec881025942d4e1fd6/4381419663ff4f07967903d8f8fc5a59.jpeg" },
    { name: "Toyota Camry", uid: '53f8cbf2483940fba956f4e740a3a4ae', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90,
      pic: "https://media.sketchfab.com/models/53f8cbf2483940fba956f4e740a3a4ae/thumbnails/108240674a06492db7d9a18edb931869/a88736f845bd40c18b45645a4421f3d0.jpeg" },
    { name: "Jeep Wrangler", uid: '7247a74596224c3dadc219836430279c', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90,
      pic: "https://media.sketchfab.com/models/7247a74596224c3dadc219836430279c/thumbnails/c3ad9cc3ecba45f5928d7d2086865f1e/75ac4c28c4354c1c8771b722cce1d74f.jpeg" },
    { name: "Ford F-150 Raptor R", uid: '91aedf1119724f3396dcfe87686545c1', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90, seat: { along: 0.012 },
      pic: "https://media.sketchfab.com/models/91aedf1119724f3396dcfe87686545c1/thumbnails/06ef813fc2b4424cbc89b041515d1ba3/b2d2848e90dc4ed5a2c789fa40cf4c51.jpeg" },
    { name: "Cadillac Escalade", uid: '54a2bdd83bb048fb8ef5b539c1b82346', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90,
      pic: "https://media.sketchfab.com/models/54a2bdd83bb048fb8ef5b539c1b82346/thumbnails/a7a785a749e8479285240ecfe3c5951d/2ae28c44a47d4357b60532c4b869c96b.jpeg" },
    { name: "Mercedes Maybach S-Class", uid: '53c739ff5512413e8d6c373c65b95047', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc', front: -90,
      pic: "https://media.sketchfab.com/models/53c739ff5512413e8d6c373c65b95047/thumbnails/13c3cf43dcc84d58839f3fda942d5262/27b8c7711fb34dd19667d483ec23a872.jpeg" },
    { name: "Toyota RAV4", uid: 'ed155ad0cb7d447085a519eaff9aa2df', by: "Ddiaz Design", user: "ddiaz-design", lic: 'by-nc-sa', front: -90,
      pic: "https://media.sketchfab.com/models/ed155ad0cb7d447085a519eaff9aa2df/thumbnails/d787c1600987484f84ed9e20676c4735/bf8fad133118413a86bdefc28e28ecaa.jpeg" },
    { name: 'Mercedes-Benz E-Class', uid: '119c5e10733142b197aa53b86f6aeb04', by: "Peter_D", user: 'better_peter', lic: 'by', front: 90, seat: { side: -0.03, along: -0.02, up: 0.045 },
      pic: "https://media.sketchfab.com/models/119c5e10733142b197aa53b86f6aeb04/thumbnails/d9de78b7990947ad889753f6c767beee/52c5fcc3448a4fdfa2446016c92c5bf7.jpeg" },
    { name: 'BMW 7 Series (i7)', uid: 'e5454f274c4f44fa84e274c2583d7f5c', by: "tonielpro520", user: 'tonielpro520', lic: 'by', front: -90, seat: { side: 0.03, along: -0.02, up: 0.05 },
      pic: "https://media.sketchfab.com/models/e5454f274c4f44fa84e274c2583d7f5c/thumbnails/dcbb3f6ce015483b8ae768f93237c24e/ceb349d89d0f4195925ddb00cb98afc6.jpeg" },
    { name: 'Lexus LS 500', uid: '457847960fd547f7b9e80d4ce6223283', by: "Ddiaz Design", user: 'ddiaz-design', lic: 'by-nc-sa', front: -90, seat: { side: 0.03, along: -0.015, up: 0.048 },
      pic: "https://media.sketchfab.com/models/457847960fd547f7b9e80d4ce6223283/thumbnails/0458b2ba26a5459484d2a2b354da7ffd/1a471a08dadb4dcfb872ca608cc3c8aa.jpeg" },
    { name: 'Hyundai Elantra', uid: '4ba1b1b0eb844e318cc708ada1f2f51f', by: "Ddiaz Design", user: 'ddiaz-design', lic: 'by-nc-sa', front: -90, seat: { side: 0.03, along: -0.02, up: 0.05 },
      pic: "https://media.sketchfab.com/models/4ba1b1b0eb844e318cc708ada1f2f51f/thumbnails/8a75e68518fb4b85842362c5a967b568/6c5bae81925c4c50ba7dcb65f3d95165.jpeg" },
    { name: 'Kia Forte', uid: 'af0249da2e374e059cae35f4f905c1ee', by: "Power Lice", user: 'power.lice', lic: 'by', front: -90, seat: { side: 0.03, along: -0.02, up: 0.05 },
      pic: "https://media.sketchfab.com/models/af0249da2e374e059cae35f4f905c1ee/thumbnails/3075141c42ca462e9a1654946b296c77/f478f7d329e24378b83acd94f152e81e.jpeg" },
    { name: 'Mazda CX-5', uid: 'ea176c6ebe814be3b06641bf038f8642', by: "ItsDiyor", user: 'ItsDiyor', lic: 'by', front: -90, seat: { side: 0.03, along: -0.01, up: 0.055 },
      pic: "https://media.sketchfab.com/models/ea176c6ebe814be3b06641bf038f8642/thumbnails/26fed72e05cf4e2a8ba2ac7799e3154d/2c0ece9634594889a26fd4273fd8a1cc.jpeg" },
    { name: 'Mercedes-Maybach GLS 600', uid: '34c4687ba8204efaa7551afea9f5689f', by: 'Black Snow', user: 'BlackSnow02', lic: 'by', front: -90, seat: { side: 0.035, along: -0.03, up: 0.048 },
      pic: 'img/cars/26.jpg' }
  ];
  // every picker picture is taken from the 3D car itself: front, nose to the right
  CARS.forEach((c, i) => { c.pic = 'img/cars/' + i + '.jpg'; });
  const $ = (id) => document.getElementById(id);
  const views = [];          // one loaded viewer per car
  let active = 0, raf = 0, started = false;
  let loadToken = 0;

  function showLoader(minMs) {
    loadToken += 1;
    const token = loadToken;
    const panel = $('s3dLoadPanel');
    const err = $('s3dLoadError');
    const loader = $('s3dLoader');
    const shell = $('s3dShell');
    if (err) err.hidden = true;
    if (loader) { loader.style.opacity = ''; loader.style.transform = ''; }
    if (shell) shell.classList.remove('is-ready');
    if (panel) {
      panel.classList.remove('is-gone', 'is-fading');
      panel.style.opacity = '';
      panel.classList.add('is-show');
    }
    // safety: never stuck
    setTimeout(() => {
      if (token !== loadToken) return;
      const sh = $('s3dShell');
      if (sh && !sh.classList.contains('is-ready')) {
        // if still not ready after 45s, show error
        showLoaderError('Could not load. Check your internet.');
      }
    }, 45000);
    return { token: token, startedAt: performance.now(), minMs: (typeof minMs === 'number' ? minMs : 800) };
  }

  function showLoaderError(message) {
    const err = $('s3dLoadError');
    const panel = $('s3dLoadPanel');
    const loader = $('s3dLoader');
    const msg = err ? err.querySelector('.s3d-load-error-text') : null;
    if (msg) msg.textContent = message || 'Could not load. Check your internet.';
    if (panel) { panel.classList.remove('is-gone', 'is-fading'); panel.classList.add('is-show'); panel.style.opacity = ''; }
    if (loader) { loader.style.opacity = '0'; loader.style.transform = 'scale(0.92)'; }
    if (err) err.hidden = false;
  }

  function hideLoaderNow(token, startedAt, minMs) {
    const panel = $('s3dLoadPanel');
    const shell = $('s3dShell');
    if (token !== loadToken) return;
    const wait = Math.max(0, (minMs || 0) - (performance.now() - (startedAt || 0)));
    setTimeout(() => {
      if (token !== loadToken) return;
      if (shell) shell.classList.add('is-ready');
      if (panel) {
        panel.classList.add('is-fading');
        panel.classList.remove('is-show');
        panel.classList.add('is-gone');
        panel.style.opacity = '0';
      }
      const loader = $('s3dLoader');
      if (loader) { loader.style.opacity = ''; loader.style.transform = ''; }
    }, wait);
  }

  const view = () => views[active];

  function updateStreet(v, yawOverride) {
    const street = $('s3dStreet');
    if (!street) return;
    const shell = $('s3dShell');
    const inside = shell && shell.classList.contains('is-inside');
    // Map camera angle to a horizontal shift. When inside, yawOverride gives look direction.
    const angle = inside ? ((CARS[active].front + (yawOverride || 0)) % 360) : (v ? v.angle : 0);
    const x = ((angle % 360) / 360) * -35; // subtle parallax
    const y = inside ? 2 : 0;
    const s = inside ? 1.18 : 1.08;
    street.style.transform = 'translate(' + x.toFixed(2) + '%, ' + y + '%) scale(' + s + ')';
  }

  function setCamera(v) {
    const a = v.angle * Math.PI / 180, t = v.target;
    // Keep car big and close on phone/tablet while still showing the whole car.
    const k = Math.max(0.78, 0.95 * v.frame.clientHeight / v.frame.clientWidth);
    const pos = [t[0] + k * v.dist * Math.cos(a), t[1] + k * v.dist * Math.sin(a), t[2] + k * v.height];
    v.api.setCameraLookAt(pos, t, 0);
    updateStreet(v);
    if (window.Street3D && Street3D.sync) Street3D.sync(pos, t, v.fov || 45);
  }

  function animate(step) {
    cancelAnimationFrame(raf);
    let last = performance.now();
    const tick = (now) => {
      const v = view();
      if (v && v.ready && step(v, now - last) === false) return;
      if (v && v.ready) setCamera(v);
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  // one full turn that settles facing you, then a slow idle turn until touched
  function showOff() {
    const v = view();
    v.fov = 45;
    v.api.setFov(45);
    let t = 0;
    const rest = (c) => c.front - 32;
    animate((v, dt) => {
      t += dt;
      const p = Math.min(t / 2600, 1);
      v.angle = rest(CARS[active]) - 360 * Math.pow(1 - p, 3) + (t > 4200 ? (t - 4200) * 0.006 : 0);
    });
  }

  function load(i, token, startedAt, minMs) {
    if (views[i]) return;
    const v = views[i] = { ready: false };
    const frame = document.createElement('iframe');
    frame.className = 's3d-frame';
    frame.title = CARS[i].name + ' in 3D';
    frame.allow = 'autoplay; fullscreen; xr-spatial-tracking';
    $('s3dFrames').appendChild(frame);
    v.frame = frame;
    const fail = () => {
      if (active !== i) return;
      showLoaderError('Could not load. Check your internet.');
      const btn = $('s3dRetry');
      if (btn) btn.onclick = () => { if (views[i]) { try { views[i].frame.remove(); } catch(e){} delete views[i]; } const l = showLoader(800); load(i, l.token, l.startedAt, l.minMs); };
    };
    const timeout = setTimeout(() => { if (!v.ready) fail(); }, 45000);
    if (!window.Sketchfab) { clearTimeout(timeout); return fail(); }
    new window.Sketchfab(frame).init(CARS[i].uid, {
      autostart: 1, preload: 1, dnt: 1, transparent: 1, camera: 0, animation_autoplay: 0,
      ui_controls: 0, ui_infos: 0, ui_stop: 0, ui_help: 0, ui_hint: 0, ui_watermark: 0, ui_watermark_link: 0,
      ui_annotations: 0, annotations_visible: 0, ui_settings: 0, ui_inspector: 0, ui_vr: 0, ui_ar: 0,
      ui_fullscreen: 0, ui_animations: 0, ui_loading: 0, ui_theatre: 0,
      error: () => { clearTimeout(timeout); fail(); },
      success: (api) => {
        v.api = api;
        api.start();
        api.addEventListener('viewerready', () => {
          try { api.setBackground({ transparent: true, color: [0, 0, 0, 0] }); } catch (e) {}
          setTimeout(function () { try { api.setBackground({ transparent: true, color: [0, 0, 0, 0] }); } catch (e) {} }, 300);
          api.setEnableCameraConstraints(false, { preventCameraConstraintsFocus: true }, () => {});
          api.getCameraLookAt((err, cam) => {
            if (err) { clearTimeout(timeout); return fail(); }
            const p = cam.position, t = cam.target;
            v.target = t;
            api.getEnvironment((e, env) => { if (!e) v.exposure = env.exposure ?? 1; });
            v.radius = Math.hypot(p[0] - t[0], p[1] - t[1]);
            v.dist = v.radius * 0.62;
            v.height = v.dist * 0.18;
            v.angle = CARS[i].front - 32;
            v.ready = true;
            clearTimeout(timeout);
            if (active === i) {
              // show as soon as ready (no extra 1s dark wait)
              autoFitCar(v, i, function () {
                if (active !== i) return;
                showOff();
                hideLoaderNow(token, startedAt, minMs);
              });
              // fallback: if autoFit never calls back, still reveal
              setTimeout(() => {
                if (active === i && !$('s3dShell').classList.contains('is-ready')) {
                  showOff();
                  hideLoaderNow(token, startedAt, minMs);
                }
              }, 2500);
            }
          });
        });
      }
    });
  }

  function select(i) {
    const previous = active;
    active = (i + CARS.length) % CARS.length;
    const c = CARS[active];
    cancelAnimationFrame(raf);
    $('s3dShell').classList.remove('is-inside');
    const insideBtn = $('s3dInside');
    if (insideBtn) {
      insideBtn.classList.remove('is-active');
      insideBtn.textContent = 'Sit inside';
      insideBtn.hidden = !!c.noInside;
      insideBtn.style.display = c.noInside ? 'none' : '';
    }
    setFree(false);
    $('stageHint').textContent = c.noInside ? 'No inside view for this car.' : 'Drag to turn. Hold, then drag to change car.';
    $('stageCarName').textContent = c.name;
    const loader = showLoader(view()?.ready ? 400 : 800);
    const token = loader.token;
    load(active, token, loader.startedAt, loader.minMs);
    views.forEach((v, n) => { if (v && n !== active && n !== previous) { v.frame.remove(); delete views[n]; } });
    views.forEach((v, n) => v && v.frame.classList.toggle('is-active', n === active));
    document.querySelectorAll('[data-stage-car]').forEach((b) => {
      const on = Number(b.dataset.stageCar) === active;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on);
      if (on && started) b.parentNode.scrollTo({ left: b.offsetLeft - b.parentNode.offsetLeft - b.parentNode.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' });
    });
    const link = (href, text) => '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + text + '</a>';
    $('stageCredit').innerHTML = '3D model: ' + link('https://sketchfab.com/3d-models/' + c.uid, c.name) + ' by ' + link('https://sketchfab.com/' + c.user, c.by) +
      ', ' + link('https://creativecommons.org/licenses/' + c.lic + '/4.0/', 'CC ' + c.lic.toUpperCase() + ' 4.0') + ', shown with Sketchfab';
    if (view()?.ready) {
      const v = view();
      const store = getFitStore();
      const key = fitKey(active);
      if (store[key]) { v.dist = clamp(store[key].dist, v.radius * 0.12, v.radius * 1.2); v.height = store[key].height || v.dist * 0.2; }
      showOff();
      hideLoaderNow(token, loader.startedAt, loader.minMs);
    }
  }

  // driver's seat: the eye stays put and dragging turns your head
  function lookFromSeat(v) {
    const t = v.target, r = v.radius, c = v.seat;
    const f = (CARS[active].front + v.yaw) * Math.PI / 180, fx = Math.cos(f), fy = Math.sin(f);
    const eye = [t[0] + r * (c.side * -Math.sin(c.a) + c.along * Math.cos(c.a)), t[1] + r * (c.side * Math.cos(c.a) + c.along * Math.sin(c.a)), t[2] + r * c.up];
    const look = [eye[0] + fx * r * 0.3, eye[1] + fy * r * 0.3, eye[2] + r * 0.3 * v.pitch];
    try { v.api.setEnableCameraConstraints(false, { preventCameraConstraintsFocus: true }, () => {}); } catch (e) {}
    v.api.setCameraLookAt(eye, look, 0);
    updateStreet(v, v.yaw);
    if (window.Street3D && Street3D.sync) Street3D.sync(eye, look, v.fov || 75);
  }

  function percentile(arr, p) {
    if (!arr.length) return 0;
    const s = arr.slice().sort((a,b)=>a-b);
    const i = Math.min(s.length - 1, Math.max(0, Math.floor((s.length - 1) * p)));
    return s[i];
  }

  // Best-effort seat measurement (owner method): sample visible 3D points and compute a driver-eye point.
  function measureSeat(v, cb) {
    if (!v || !v.api || typeof v.api.pickFromScreen !== 'function') return cb && cb(null);
    const W = 40, H = 24;
    const pts = [];
    let pending = 0, done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (pts.length < 20) return cb && cb(null);
      const xs = pts.map(p=>p[0]), ys = pts.map(p=>p[1]), zs = pts.map(p=>p[2]);
      const minX = percentile(xs,0.02), maxX = percentile(xs,0.98);
      const minY = percentile(ys,0.02), maxY = percentile(ys,0.98);
      const minZ = percentile(zs,0.02), maxZ = percentile(zs,0.98);
      const cx = (minX+maxX)/2, cy = (minY+maxY)/2;
      const width = Math.max(0.001, maxX-minX);
      const length = Math.max(0.001, maxY-minY);
      const height = Math.max(0.001, maxZ-minZ);
      // Driver side: use +x offset in model space as a guess; seat uses local side/along relative to front angle.
      // Convert to our seat offset system (relative to radius/target).
      const front = (CARS[active].front || 0) * Math.PI / 180;
      // driver side is to the right of forward vector (approx)
      const sideSign = 1;
      const eyeWorld = [cx + sideSign * 0.2 * width * -Math.sin(front), cy + sideSign * 0.2 * width * Math.cos(front), minZ + 0.75 * height];
      const t = v.target, r = v.radius || 1;
      // Project eyeWorld into side/along/up offsets relative to target/front.
      const dx = eyeWorld[0] - t[0];
      const dy = eyeWorld[1] - t[1];
      const along = (dx * Math.cos(front) + dy * Math.sin(front)) / r;
      const side = (-dx * Math.sin(front) + dy * Math.cos(front)) / r;
      const up = (eyeWorld[2] - t[2]) / r;
      // Clamp to sane interior range.
      const seat = { a: front, side: clamp(side, -0.15, 0.15), along: clamp(along, -0.25, 0.15), up: clamp(up, 0.02, 0.12) };
      cb && cb(seat);
    };
    for (let gy = 0; gy < H; gy++) {
      for (let gx = 0; gx < W; gx++) {
        pending++;
        const x = gx / (W - 1);
        const y = gy / (H - 1);
        try {
          v.api.pickFromScreen(x, y, (err, result) => {
            if (!err && result && result.worldPosition) {
              const p = result.worldPosition;
              if (Array.isArray(p) && p.length >= 3 && isFinite(p[0]) && isFinite(p[1]) && isFinite(p[2])) pts.push([p[0],p[1],p[2]]);
            }
            pending--;
            if (pending === 0) finish();
          });
        } catch (e) {
          pending--;
          if (pending === 0) finish();
        }
      }
    }
    setTimeout(finish, 1200);
  }

  function setInside(on) {
    const v = view();
    if (!v || !v.ready) return;
    cancelAnimationFrame(raf);
    setFree(false);
    const c = CARS[active];
    if (on && c && c.noInside) {
      $('stageHint').textContent = 'No inside view for this car.';
      return;
    }
    $('s3dShell').classList.toggle('is-inside', on);
    const insideBtn = $('s3dInside');
    if (insideBtn) { insideBtn.classList.toggle('is-active', on); insideBtn.textContent = on ? 'Step outside' : 'Sit inside'; }
    if (!on) { try { v.api.setEnvironment({ exposure: v.exposure || 1 }); } catch(e){} return showOff(); }
    $('stageHint').textContent = 'You are in the driver seat. Drag to look around.';
    v.seat = Object.assign({ a: c.front * Math.PI / 180, side: 0.03, along: -0.01, up: 0.05 }, c.seat);
    v.yaw = 0; v.pitch = -0.25;
    v.fov = 75;
    try { v.api.setEnableCameraConstraints(false, { preventCameraConstraintsFocus: true }, () => {}); } catch (e) {}
    v.api.setFov(75);
    try { v.api.setEnvironment({ exposure: (v.exposure || 1) * 2.2 }); } catch(e) {}
    lookFromSeat(v);
    // Best-effort measurement to place eye inside the cabin (owner method). Only if no hand-tuned seat.
    if (!c.seat) {
      const carIndex = active;
      measureSeat(v, (seat) => {
        const vv = view();
        if (!seat || !vv || !vv.ready || carIndex !== active) return;
        if (!$('s3dShell').classList.contains('is-inside')) return;
        vv.seat = Object.assign({}, vv.seat, seat);
        lookFromSeat(vv);
      });
    }
  }

  // free look hands the mouse to the 3D viewer so you can zoom all the way inside
  function setFree(on) {
    if (on) setInside(false), cancelAnimationFrame(raf);
    const shell = $('s3dShell');
    if (shell) shell.classList.toggle('is-free', on);
    const freeBtn = $('s3dFree');
    if (freeBtn) { freeBtn.classList.toggle('is-active', on); freeBtn.textContent = on ? 'Done looking' : 'Zoom in'; }
    const hint = $('stageHint');
    if (hint) hint.textContent = on ? 'Scroll or pinch to zoom. Drag to look around.' : 'Drag to spin it. Hold, then drag, to change car.';
    if (on) cancelAnimationFrame(raf);
  }

  function gestures() {
    const pad = $('s3dPad'), shell = $('s3dShell');
    let x0 = 0, y0 = 0, x = 0, y = 0, down = false, holding = false, moved = false, timer = 0;
    let lastTap = 0, lastTapX = 0, lastTapY = 0;
    const pointers = new Map();
    let pinchDist = 0, pinchStartDistCam = 0, pinchStartHeight = 0, pinching = false;
    const end = () => {
      clearTimeout(timer);
      down = false;
      holding = false;
      pinching = false;
      pointers.clear();
      shell.classList.remove('is-holding');
      shell.style.removeProperty('--slide');
    };
    const ptrDist = () => {
      const a = Array.from(pointers.values());
      if (a.length < 2) return 0;
      return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
    };
    pad.addEventListener('pointerdown', (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const v = view();
        pinching = true;
        moved = true;
        clearTimeout(timer);
        holding = false;
        shell.classList.remove('is-holding');
        shell.style.removeProperty('--slide');
        pinchDist = ptrDist();
        if (v && v.ready) { pinchStartDistCam = v.dist; pinchStartHeight = v.height; }
        pad.setPointerCapture(e.pointerId);
        return;
      }
      if (pinching) return;
      const now = Date.now();
      const dt = now - lastTap;
      const near = Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 30;
      const isDouble = dt > 0 && dt < 320 && near;
      lastTap = now; lastTapX = e.clientX; lastTapY = e.clientY;
      if (isDouble) {
        // double tap/click zooms in toward the tapped spot (or out if already zoomed)
        down = false; holding = false; moved = false;
        clearTimeout(timer);
        const v = view();
        if (v && v.ready && !shell.classList.contains('is-inside')) {
          if (v.zoomedIn) {
            v.zoomedIn = false;
            if (v.savedDist) { v.dist = v.savedDist; v.height = v.savedHeight || v.dist * 0.2; }
            setCamera(v);
          } else {
            const rect = pad.getBoundingClientRect();
            v.savedDist = v.dist; v.savedHeight = v.height; v.zoomedIn = true;
            // Try to pick the exact 3D point; fallback to center zoom.
            const doZoom = (target) => {
              const t = target || v.target;
              const startDist = v.dist;
              const endDist = clamp(v.dist * 0.55, v.radius * 0.12, v.radius * 1.2);
              const startH = v.height;
              const endH = clamp(endDist * 0.2, endDist * 0.02, endDist * 0.95);
              const start = performance.now();
              const dur = 500;
              cancelAnimationFrame(raf);
              const step = (now2) => {
                const p = Math.min(1, (now2 - start) / dur);
                const ease = p < 0.5 ? 2*p*p : 1 - Math.pow(-2*p+2,2)/2;
                v.dist = startDist + (endDist - startDist) * ease;
                v.height = startH + (endH - startH) * ease;
                // nudge target slightly toward picked point for "spot" feel
                if (target) {
                  v._zoomTarget = [v.target[0] + (target[0]-v.target[0])*0.25*ease, v.target[1] + (target[1]-v.target[1])*0.25*ease, v.target[2] + (target[2]-v.target[2])*0.25*ease];
                } else { v._zoomTarget = null; }
                const tUse = v._zoomTarget || v.target;
                const a = v.angle * Math.PI / 180;
                const k = Math.max(0.78, 0.95 * v.frame.clientHeight / v.frame.clientWidth);
                const pos = [tUse[0] + k * v.dist * Math.cos(a), tUse[1] + k * v.dist * Math.sin(a), tUse[2] + k * v.height];
                v.api.setCameraLookAt(pos, tUse, 0.05);
                if (window.Street3D && Street3D.sync) Street3D.sync(pos, tUse, v.fov || 45);
                if (p < 1) raf = requestAnimationFrame(step);
              };
              raf = requestAnimationFrame(step);
            };
            if (v.api && typeof v.api.pickFromScreen === 'function') {
              try {
                const sx = (e.clientX - rect.left) / rect.width;
                const sy = (e.clientY - rect.top) / rect.height;
                v.api.pickFromScreen([sx, sy], function (err, res) {
                  if (!err && res && res.worldCoord) doZoom(res.worldCoord);
                  else doZoom(null);
                });
              } catch (err) { doZoom(null); }
            } else {
              doZoom(null);
            }
          }
        }
        return;
      }
      down = true; holding = moved = false;
      x0 = x = e.clientX; y0 = y = e.clientY;
      pad.setPointerCapture(e.pointerId);
      cancelAnimationFrame(raf);
      timer = setTimeout(() => {
        if (!down || moved || pinching) return;
        holding = true;
        shell.classList.add('is-holding');
        if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(30);
      }, 450);
    });
    pad.addEventListener('pointermove', (e) => {
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinching && pointers.size >= 2) {
        const v = view();
        if (!v || !v.ready || shell.classList.contains('is-inside')) return;
        const d = ptrDist();
        if (!pinchDist || !d) return;
        const ratio = pinchDist / d; // fingers apart => zoom in (smaller dist)
        v.dist = clamp(pinchStartDistCam * ratio, v.radius * 0.12, v.radius * 1.2);
        v.height = clamp(pinchStartHeight * ratio, v.dist * 0.02, v.dist * 0.95);
        setCamera(v);
        return;
      }
      if (!down) return;
      const dx = e.clientX - x, dy = e.clientY - y;
      x = e.clientX; y = e.clientY;
      if (Math.hypot(x - x0, y - y0) > 8) moved = true;
      if (holding) return shell.style.setProperty('--slide', (x - x0) + 'px');
      const v = view();
      if (!moved || !v.ready) return;
      if (shell.classList.contains('is-inside')) {
        v.yaw += dx * 0.3;
        v.pitch = Math.max(-1.2, Math.min(1, v.pitch + dy * 0.006));
        return lookFromSeat(v);
      }
      v.angle -= dx * 0.45;
      v.height = Math.max(v.dist * 0.02, Math.min(v.dist * 0.95, v.height + dy * v.dist * 0.004));
      setCamera(v);
    });
    const pointerDone = (e) => {
      pointers.delete(e.pointerId);
      if (pinching && pointers.size < 2) {
        pinching = false;
        down = false;
        clearTimeout(timer);
        shell.classList.remove('is-holding');
        shell.style.removeProperty('--slide');
        return;
      }
      if (!down) return;
      const slide = x - x0, change = holding && Math.abs(slide) > 70;
      end();
      if (change) select(active + (slide < 0 ? 1 : -1));
    };
    pad.addEventListener('pointerup', pointerDone);
    pad.addEventListener('pointercancel', pointerDone);
    pad.addEventListener('keydown', (e) => {
      const v = view(), dir = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
      if (!dir || !v.ready) return;
      e.preventDefault(); cancelAnimationFrame(raf); v.angle += dir * 15; setCamera(v);
    });
  }

  // fingers already swipe the row; this lets a mouse drag it too
  function dragRow(row) {
    let x0 = 0, left = 0, down = false, dragged = false;
    row.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; dragged = false; x0 = e.clientX; left = row.scrollLeft;
    });
    addEventListener('pointermove', (e) => {
      if (!down) return;
      if (Math.abs(e.clientX - x0) > 6) { dragged = true; row.classList.add('is-dragging'); }
      if (dragged) row.scrollLeft = left - (e.clientX - x0);
    });
    addEventListener('pointerup', () => { down = false; row.classList.remove('is-dragging'); });
    // letting go after a drag must not pick a car
    row.addEventListener('click', (e) => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
  }

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function getFitStore() {
    try { return JSON.parse(localStorage.getItem('wa_s3d_fit') || '{}'); } catch (e) { return {}; }
  }
  function saveFit(key, val) {
    try { const s = getFitStore(); s[key] = val; localStorage.setItem('wa_s3d_fit', JSON.stringify(s)); } catch (e) {}
  }
  function fitKey(i) {
    const c = CARS[i]; const shell = $('s3dShell');
    const w = shell ? shell.clientWidth : 0; const h = shell ? shell.clientHeight : 0;
    return c.uid + ':' + w + 'x' + h;
  }

  function applyZoomStep(dir) {
    const v = view();
    if (!v || !v.ready) return;
    if ($('s3dShell').classList.contains('is-inside')) {
      v.fov = clamp((v.fov || 75) + (dir > 0 ? -4 : 4), 28, 90);
      v.api.setFov(v.fov);
      lookFromSeat(v);
      return;
    }
    const factor = dir > 0 ? 0.9 : 1.1;
    v.dist = clamp(v.dist * factor, v.radius * 0.12, v.radius * 1.2);
    v.height = clamp(v.height, v.dist * 0.02, v.dist * 0.95);
    setCamera(v);
  }

  function bindZoomButtons() {
    const zin = $('s3dZoomIn');
    const zout = $('s3dZoomOut');
    function hold(btn, dir) {
      if (!btn) return;
      let timer = 0;
      const start = (e) => { e.preventDefault(); e.stopPropagation(); applyZoomStep(dir); timer = setInterval(() => applyZoomStep(dir), 140); };
      const stop = () => { clearInterval(timer); timer = 0; };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
      btn.addEventListener('click', (e) => e.preventDefault());
    }
    hold(zin, 1);
    hold(zout, -1);
  }

  function setViewAngle(name) {
    const v = view(); if (!v || !v.ready) return;
    if ($('s3dShell').classList.contains('is-inside')) setInside(false);
    cancelAnimationFrame(raf);
    const f = CARS[active].front;
    if (name === 'front') { v.angle = f - 32; v.height = v.dist * 0.2; }
    else if (name === 'side') { v.angle = f - 90; v.height = v.dist * 0.18; }
    else if (name === 'back') { v.angle = f - 212; v.height = v.dist * 0.2; }
    else if (name === 'top') { v.angle = f - 32; v.height = v.dist * 0.82; }
    setCamera(v);
    document.querySelectorAll('.s3d-view-btn').forEach(b => b.classList.toggle('is-active', b.dataset.view === name));
  }

  function bindViewButtons() {
    const map = { s3dViewFront: 'front', s3dViewSide: 'side', s3dViewBack: 'back', s3dViewTop: 'top' };
    Object.keys(map).forEach(id => {
      const b = $(id); if (!b) return;
      b.dataset.view = map[id];
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); setViewAngle(map[id]); });
    });
  }

  function measureCarBox(dataUrl, cb) {
    const img = new Image();
    img.onload = function () {
      const w = img.width, h = img.height;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      let data;
      try { data = ctx.getImageData(0, 0, w, h).data; } catch (e) { cb(null); return; }
      function px(x,y){ const i=(y*w+x)*4; return [data[i],data[i+1],data[i+2]]; }
      const corners = [px(0,0), px(w-1,0), px(0,h-1), px(w-1,h-1)];
      const bg = [Math.round((corners[0][0]+corners[1][0]+corners[2][0]+corners[3][0])/4), Math.round((corners[0][1]+corners[1][1]+corners[2][1]+corners[3][1])/4), Math.round((corners[0][2]+corners[1][2]+corners[2][2]+corners[3][2])/4)];
      const tol = 42;
      let minX=w, minY=h, maxX=0, maxY=0, found=false;
      const step = 2;
      for (let y=0;y<h;y+=step){
        for (let x=0;x<w;x+=step){
          const i=(y*w+x)*4;
          const dr=Math.abs(data[i]-bg[0]), dg=Math.abs(data[i+1]-bg[1]), db=Math.abs(data[i+2]-bg[2]);
          if (dr>tol || dg>tol || db>tol) {
            found=true;
            if (x<minX) minX=x; if (x>maxX) maxX=x; if (y<minY) minY=y; if (y>maxY) maxY=y;
          }
        }
      }
      if (!found) return cb(null);
      cb({ minX, minY, maxX, maxY, w, h, boxW: maxX-minX, boxH: maxY-minY });
    };
    img.onerror = function(){ cb(null); };
    img.src = dataUrl;
  }

  function autoFitCar(v, i, done) {
    if (!v || !v.ready || !v.api || !v.api.getScreenShot) { if (done) done(); return; }
    const key = fitKey(i);
    const store = getFitStore();
    if (store[key]) {
      v.dist = clamp(store[key].dist, v.radius * 0.12, v.radius * 1.2);
      v.height = clamp(store[key].height || (v.dist * 0.2), v.dist * 0.02, v.dist * 0.95);
      if (done) done(true);
      return;
    }
    // Start far enough to include the whole car.
    v.dist = v.radius * 0.72;
    v.height = v.dist * 0.18;
    v.angle = CARS[i].front - 32;
    setCamera(v);

    const angles = [CARS[i].front - 32, CARS[i].front - 90];
    let idx = 0;
    let bestDist = v.dist;
    function next() {
      if (idx >= angles.length) {
        v.dist = clamp(bestDist * 1.02, v.radius * 0.12, v.radius * 1.2);
        v.height = v.dist * 0.2;
        v.angle = CARS[i].front - 32;
        saveFit(key, { dist: v.dist, height: v.height });
        setCamera(v);
        if (done) done(true);
        return;
      }
      v.angle = angles[idx++];
      v.height = v.dist * 0.2;
      setCamera(v);
      setTimeout(() => {
        try {
          v.api.getScreenShot(800, 600, function (err, dataUrl) {
            if (err || !dataUrl) { next(); return; }
            measureCarBox(dataUrl, function (box) {
              if (box && box.boxW > 40 && box.boxH > 40) {
                const wantW = box.w * 0.82;
                const wantH = box.h * 0.70;
                const factor = Math.max(box.boxW / wantW, box.boxH / wantH);
                const needed = clamp(v.dist * factor, v.radius * 0.12, v.radius * 1.2);
                if (needed > bestDist) bestDist = needed;
              }
              next();
            });
          });
        } catch (e) { next(); }
      }, 350);
    }
    setTimeout(next, 450);
  }

  function setupCarrow() {
    const row = $('stageCards');
    const track = $('carrowTrack');
    const handle = $('carrowHandle');
    const count = $('carrowCount');
    if (!row || !track || !handle) return;

    function metrics() {
      const maxScroll = Math.max(1, row.scrollWidth - row.clientWidth);
      const trackW = Math.max(1, track.clientWidth - handle.offsetWidth);
      return { maxScroll, trackW };
    }

    function visibleRange() {
      const cards = Array.from(row.querySelectorAll('.stage-card'));
      if (!cards.length) return { a: 1, b: 1, total: 0 };
      const left = row.scrollLeft;
      const right = left + row.clientWidth;
      let a = 0, b = 0;
      cards.forEach((card, i) => {
        const cLeft = card.offsetLeft;
        const cRight = cLeft + card.offsetWidth;
        if (cRight > left + 20 && cLeft < right - 20) {
          if (!a) a = i + 1;
          b = i + 1;
        }
      });
      if (!a) a = 1;
      if (!b) b = Math.min(cards.length, a);
      return { a, b, total: cards.length };
    }

    function syncFromScroll() {
      const { maxScroll, trackW } = metrics();
      const p = Math.max(0, Math.min(1, row.scrollLeft / maxScroll));
      const x = p * trackW;
      handle.style.setProperty('--carrow-x', x + 'px');
      handle.style.transform = handle.classList.contains('is-dragging') ? 'translateX(' + x + 'px) scale(1.06)' : 'translateX(' + x + 'px)';
      const r = visibleRange();
      if (count) count.textContent = r.a + ' to ' + r.b + ' of ' + r.total + ' cars';
    }

    function scrollToProgress(p) {
      const { maxScroll } = metrics();
      row.scrollLeft = Math.max(0, Math.min(maxScroll, p * maxScroll));
    }

    let dragging = false;
    let startX = 0;
    let startP = 0;

    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      handle.classList.add('is-dragging');
      handle.setPointerCapture(e.pointerId);
      startX = e.clientX;
      const { maxScroll, trackW } = metrics();
      startP = maxScroll ? (row.scrollLeft / maxScroll) : 0;
      syncFromScroll();
    });
    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const { trackW } = metrics();
      const dx = e.clientX - startX;
      const p = Math.max(0, Math.min(1, startP + (dx / Math.max(1, trackW))));
      scrollToProgress(p);
      syncFromScroll();
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      handle.classList.remove('is-dragging');
      syncFromScroll();
    }
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);

    track.addEventListener('pointerdown', (e) => {
      if (e.target.closest('#carrowHandle')) return;
      const rect = track.getBoundingClientRect();
      const p = (e.clientX - rect.left - handle.offsetWidth / 2) / Math.max(1, rect.width - handle.offsetWidth);
      scrollToProgress(Math.max(0, Math.min(1, p)));
      syncFromScroll();
    });

    handle.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const { maxScroll } = metrics();
      const step = maxScroll * 0.15 * (e.key === 'ArrowRight' ? 1 : -1);
      row.scrollLeft = Math.max(0, Math.min(maxScroll, row.scrollLeft + step));
      syncFromScroll();
    });

    row.addEventListener('scroll', syncFromScroll, { passive: true });
    window.addEventListener('resize', syncFromScroll);

    // First visit nudge
    try {
      const seen = localStorage.getItem('wa_carrow_seen');
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!seen && !reduce) {
        localStorage.setItem('wa_carrow_seen', '1');
        setTimeout(() => {
          const { maxScroll } = metrics();
          if (maxScroll < 20) return;
          const start = row.scrollLeft;
          row.scrollTo({ left: Math.min(maxScroll, start + 120), behavior: 'smooth' });
          setTimeout(() => { row.scrollTo({ left: start, behavior: 'smooth' }); }, 420);
        }, 700);
      }
    } catch (e) {}

    syncFromScroll();
  }

  function bindScrollSpin() {
    const shell = $('s3dShell');
    if (!shell || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let lastP = null;
    window.addEventListener('scroll', () => {
      const v = view();
      if (!v || !v.ready || shell.classList.contains('is-inside') || shell.classList.contains('is-free')) return;
      const r = shell.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (r.bottom < 0 || r.top > vh) return;
      // progress 0..1 as shell moves through viewport
      const p = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
      if (lastP === null) { lastP = p; return; }
      const delta = p - lastP;
      lastP = p;
      if (Math.abs(delta) < 0.0005) return;
      cancelAnimationFrame(raf);
      v.angle += delta * 360; // full 360 across scroll
      setCamera(v);
    }, { passive: true });
  }

  function init() {
    if (started || !$('s3dShell')) return;
    started = true;
    if (window.Street3D && Street3D.ensure) Street3D.ensure();
    bindScrollSpin();
    $('stageCards').innerHTML = CARS.map((c, i) => '<button class="stage-card" type="button" data-stage-car="' + i + '"><span class="stage-card-name">' + c.name + '</span><span class="stage-card-thumb"><img src="' + c.pic + '" alt="" loading="lazy" decoding="async"></span></button>').join('');
    dragRow($('stageCards'));
    setupCarrow();
    $('stageCards').addEventListener('click', (e) => { const b = e.target.closest('[data-stage-car]'); if (b) select(Number(b.dataset.stageCar)); });
    const insideBtn = $('s3dInside');
    if (insideBtn) insideBtn.addEventListener('click', () => setInside(!$('s3dShell').classList.contains('is-inside')));
    const spinBtn = $('s3dSpin');
    if (spinBtn) spinBtn.addEventListener('click', () => { setFree(false); showOff(); });
    const freeBtn = $('s3dFree');
    if (freeBtn) freeBtn.addEventListener('click', () => setFree(!$('s3dShell').classList.contains('is-free')));
    bindZoomButtons();
    bindViewButtons();
    gestures();
    select(0);
  }

  window.Stage = { init, select, inside: setInside, cars: CARS, views };
})();
