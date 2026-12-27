/* WALKAROUND video.js - tour video builder */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);

  let car = null;
  let lastBlob = null;

  async function prepare() {
    const id = App.getActiveCarId();
    car = id ? await DB.getCar(id) : null;
  }

  function bind() {
    $('videoBuild').addEventListener('click', buildVideo);
    $('videoDownload').addEventListener('click', downloadVideo);
    $('videoShare').addEventListener('click', shareVideo);
    $('videoBackBtn').addEventListener('click', () => Router.show('listing'));
  }

  function getDims() {
    const aspect = $('videoAspect').value;
    if (aspect === '16:9') return { w: 1280, h: 720 };
    return { w: 720, h: 1280 }; // 9:16
  }

  async function buildVideo() {
    await prepare();
    if (!car) { App.toast('Pick a car first.'); return; }
    const outside = (car.outsideShots || []).filter(Boolean);
    const inside = (car.insideShots || []).filter(Boolean);
    if (outside.length < 4 && inside.length < 1) { App.toast('Add more photos first.'); return; }

    const { w, h } = getDims();
    const style = $('videoStyle').value;
    const sound = $('videoSound').value;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');

    const fps = 30;
    const stream = canvas.captureStream(fps);
    let audioCtx = null, dest = null, osc = null, gain = null;
    if (sound === 'beat') {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        dest = audioCtx.createMediaStreamDestination();
        gain = audioCtx.createGain();
        gain.gain.value = 0.08;
        gain.connect(dest);
        gain.connect(audioCtx.destination);
        dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
        // simple kick-like beat
        scheduleBeat(audioCtx, gain);
      } catch (e) { console.warn('Audio not available', e); }
    }

    let mime = 'video/webm;codecs=vp9';
    if (!MediaRecorder.isTypeSupported(mime)) mime = 'video/webm;codecs=vp8';
    if (!MediaRecorder.isTypeSupported(mime)) mime = 'video/webm';
    let recorder;
    try { recorder = new MediaRecorder(stream, { mimeType: mime }); }
    catch (e) { App.toast('Video recording is not supported on this browser.', {type:'error'}); return; }

    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      lastBlob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(lastBlob);
      const vid = $('videoPreview');
      vid.src = url;
      vid.style.display = 'block';
      $('videoPreviewEmpty').style.display = 'none';
      $('videoDownload').disabled = false;
      $('videoShare').disabled = false;
      $('videoProgressText').textContent = 'Video ready.';
      $('videoProgress').style.width = '100%';
      if (audioCtx) { try { audioCtx.close(); } catch(e){} }
      App.toast('Video ready.');
    };

    $('videoProgressWrap').hidden = false;
    $('videoProgress').style.width = '2%';
    $('videoProgressText').textContent = 'Making video...';
    $('videoDownload').disabled = true;
    $('videoShare').disabled = true;

    recorder.start();

    // Build slide list
    const slides = [];
    const d = car.details || {};
    const title = [d.year,d.make,d.model].filter(Boolean).join(' ') || car.name || 'My car';
    const price = (d.price!==''&&d.price!=null) ? App.formatMoney(d.price) : '';
    slides.push({ type:'title', text:title, sub: price ? (price + (d.city ? ' · ' + d.city : '')) : (d.city||''), dur: 1.4 });
    // outside hero + some frames
    const heroCount = Math.min(outside.length, 10);
    for (let i=0;i<heroCount;i++) slides.push({ type:'photo', src: outside[i].dataUrl, caption: i===0?'Outside' : (i===1?'Side view':(i===2?'Rear':'360 spin')), dur: 0.9 });
    // inside
    inside.slice(0,10).forEach(s => slides.push({ type:'photo', src: s.dataUrl, caption: s.label || 'Inside', dur: 1.0 }));
    slides.push({ type:'end', text:title, sub: [price, d.contact||''].filter(Boolean).join(' · '), dur: 1.6 });

    // limit to 90s
    let total = slides.reduce((a,s)=>a+s.dur,0);
    if (total > 90) {
      const scale = 90/total;
      slides.forEach(s => s.dur = Math.max(0.6, s.dur * scale));
      total = 90;
    }

    // pre-load images
    const cache = new Map();
    await Promise.all(slides.filter(s=>s.src).map(s => loadImg(s.src).then(img=>cache.set(s.src,img)).catch(()=>{})));

    let idx = 0;
    let slideStart = performance.now();
    let stopped = false;

    function drawFrame() {
      if (stopped) return;
      const now = performance.now();
      const elapsed = (now - slideStart) / 1000;
      const s = slides[idx];
      if (elapsed >= s.dur) {
        idx++;
        slideStart = now;
        if (idx >= slides.length) {
          stopped = true;
          recorder.stop();
          return;
        }
      }
      const cur = slides[idx];
      const t = Math.min(1, ((performance.now() - slideStart)/1000) / cur.dur);
      renderSlide(ctx, w, h, cur, t, cache, style, d);
      $('videoProgress').style.width = (5 + (idx / slides.length) * 90) + '%';
      requestAnimationFrame(drawFrame);
    }

    drawFrame();
  }

  function loadImg(src) {
    return new Promise((resolve, reject) => { const i = new Image(); i.onload=()=>resolve(i); i.onerror=reject; i.src=src; });
  }

  function renderSlide(ctx, w, h, s, t, cache, style, d) {
    // bg
    const bg = ctx.createLinearGradient(0,0,0,h);
    if (style === 'clean') { bg.addColorStop(0,'#f2f4f7'); bg.addColorStop(1,'#d9dde3'); }
    else { bg.addColorStop(0,'#14151a'); bg.addColorStop(1,'#050507'); }
    ctx.fillStyle = bg; ctx.fillRect(0,0,w,h);

    if (s.type === 'photo') {
      const img = cache.get(s.src);
      if (img) {
        // gentle push-in zoom
        const zoom = 1 + t * 0.06;
        const scale = Math.max(w/img.width, h/img.height) * zoom;
        const dw = img.width * scale, dh = img.height * scale;
        const dx = (w - dw)/2;
        const dy = (h - dh)/2;
        ctx.drawImage(img, dx, dy, dw, dh);
      }
      // gradient for caption
      const g = ctx.createLinearGradient(0,h*0.7,0,h);
      g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,0.72)');
      ctx.fillStyle = g; ctx.fillRect(0,h*0.6,w,h*0.4);
      // caption
      if (s.caption) {
        ctx.fillStyle = '#F6F8FF';
        ctx.font = '700 ' + Math.round(w*0.045) + 'px Bahnschrift, Arial Narrow, sans-serif';
        ctx.fillText(s.caption, w*0.06, h*0.9);
      }
      // accent line
      ctx.fillStyle = '#FF1F3D';
      ctx.fillRect(w*0.06, h*0.92, w*0.18, 4);
    } else if (s.type === 'title' || s.type === 'end') {
      // dark dramatic
      ctx.fillStyle = '#07070A'; ctx.fillRect(0,0,w,h);
      const glow = ctx.createRadialGradient(w*0.5,h*0.45,10,w*0.5,h*0.45,w*0.5);
      glow.addColorStop(0,'rgba(255,31,61,0.18)'); glow.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle = glow; ctx.fillRect(0,0,w,h);
      ctx.fillStyle = '#C8102E';
      ctx.font = '700 ' + Math.round(w*0.03) + 'px Segoe UI, sans-serif';
      ctx.fillText(s.type === 'end' ? 'READY TO SEE' : 'WALKAROUND', w*0.08, h*0.38);
      ctx.fillStyle = '#F6F8FF';
      ctx.font = '800 ' + Math.round(w*0.075) + 'px Bahnschrift, Arial Narrow, sans-serif';
      wrapText(ctx, s.text || '', w*0.08, h*0.48, w*0.84, Math.round(w*0.085));
      ctx.fillStyle = '#FF1F3D';
      ctx.fillRect(w*0.08, h*0.56, w*0.2, 5);
      ctx.fillStyle = '#F6F8FF';
      ctx.font = '600 ' + Math.round(w*0.04) + 'px Segoe UI, sans-serif';
      ctx.fillText(s.sub || '', w*0.08, h*0.66);
      if (s.type === 'end') {
        ctx.fillStyle = '#A7ADBA';
        ctx.font = '400 ' + Math.round(w*0.028) + 'px Segoe UI, sans-serif';
        ctx.fillText('Built with Walkaround. Details from seller.', w*0.08, h*0.88);
      }
    }
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(' ');
    let line = '';
    let yy = y;
    for (let n=0;n<words.length;n++) {
      const test = line + words[n] + ' ';
      if (ctx.measureText(test).width > maxWidth && n > 0) { ctx.fillText(line, x, yy); line = words[n] + ' '; yy += lineHeight; }
      else line = test;
    }
    ctx.fillText(line, x, yy);
  }

  function scheduleBeat(audioCtx, gainNode) {
    // Simple beat loop for ~100s
    const now = audioCtx.currentTime;
    for (let i=0;i<120;i++) {
      const t = now + i * 0.5;
      // kick
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.08);
      g.gain.setValueAtTime(0.6, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(g); g.connect(gainNode);
      o.start(t); o.stop(t + 0.2);
      // hat on offbeats
      if (i % 2 === 1) {
        const o2 = audioCtx.createOscillator();
        const g2 = audioCtx.createGain();
        o2.type = 'square';
        o2.frequency.setValueAtTime(900, t);
        g2.gain.setValueAtTime(0.05, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
        o2.connect(g2); g2.connect(gainNode);
        o2.start(t); o2.stop(t + 0.05);
      }
    }
  }

  function downloadVideo() {
    if (!lastBlob) return;
    const url = URL.createObjectURL(lastBlob);
    const a = document.createElement('a');
    a.href = url; a.download = 'walkaround-tour.webm';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  async function shareVideo() {
    if (!lastBlob) return;
    const file = new File([lastBlob], 'walkaround-tour.webm', { type: lastBlob.type });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files:[file], title:'Car tour video' }); } catch(e) {}
    } else {
      App.toast('Sharing is not available here. Download the video instead.');
    }
  }

  function init() { bind(); }
  window.Video = { init, prepare };
})();