/* Real 3D street behind the Sketchfab car viewer (three.js). 
   Syncs camera to the Sketchfab camera so road and car move as one.
   Never blocks the car, never captures pointer events. */
(function () {
  'use strict';

  var scene, camera, renderer, canvas, shell, ready = false;
  var raf = 0, visible = true, lastSync = 0;
  var SKY_TOP = 0x1a1d2a;
  var SKY_BOT = 0x3a2a24;

  function getShell() { return document.getElementById('s3dShell'); }
  function getHost() { return document.getElementById('s3dStreet'); }

  function makeRoad() {
    var THREE = window.THREE;
    // asphalt (Z-up: plane lies on XY at z=0)
    var road = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 240),
      new THREE.MeshStandardMaterial({ color: 0x2b2b2f, roughness: 0.95, metalness: 0.05 })
    );
    road.position.z = -0.001;
    scene.add(road);

    // shoulder / pavement strips
    var paveMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 1 });
    [-7.2, 7.2].forEach(function (x) {
      var p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 240), paveMat);
      p.position.set(x, 0, 0.001);
      scene.add(p);
    });

    // edge lines
    var lineMat = new THREE.MeshBasicMaterial({ color: 0xd8d8d8 });
    [-6, 6].forEach(function (x) {
      var l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 240), lineMat);
      l.position.set(x, 0, 0.01);
      scene.add(l);
    });

    // dashed center line
    var dashMat = new THREE.MeshBasicMaterial({ color: 0xf2d27a });
    for (var y = -110; y < 110; y += 4.5) {
      var d = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1.8), dashMat);
      d.position.set(0, y, 0.012);
      scene.add(d);
    }

    // subtle curb
    var curbMat = new THREE.MeshStandardMaterial({ color: 0x8a8a8a, roughness: 0.9 });
    [-6.1, 6.1].forEach(function (x) {
      var c = new THREE.Mesh(new THREE.BoxGeometry(0.18, 240, 0.08), curbMat);
      c.position.set(x, 0, 0.04);
      scene.add(c);
    });
  }

  function makeTree(x, y, scale) {
    var THREE = window.THREE;
    var g = new THREE.Group();
    var trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.24 * scale, 1.6 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 1 })
    );
    trunk.rotation.x = Math.PI / 2;
    trunk.position.z = 0.8 * scale;
    g.add(trunk);
    var leafMat = new THREE.MeshStandardMaterial({ color: 0x1b2a1b, roughness: 1 });
    [[0, 0, 2.2, 1.0], [-0.25, 0.2, 1.8, 0.75], [0.25, -0.15, 1.7, 0.7]].forEach(function (p) {
      var leaf = new THREE.Mesh(new THREE.SphereGeometry(p[3] * scale, 7, 6), leafMat);
      leaf.position.set(p[0] * scale, p[1] * scale, p[2] * scale);
      g.add(leaf);
    });
    g.position.set(x, y, 0);
    scene.add(g);
  }

  function makeLamp(x, y, dir) {
    var THREE = window.THREE;
    var g = new THREE.Group();
    var poleMat = new THREE.MeshStandardMaterial({ color: 0x7a7a7a, roughness: 0.5, metalness: 0.4 });
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), poleMat);
    pole.rotation.x = Math.PI / 2;
    pole.position.z = 1.6;
    g.add(pole);
    var arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.06), poleMat);
    arm.position.set(dir * 0.55, 0, 3.15);
    g.add(arm);
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.1), new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.6 }));
    head.position.set(dir * 1.05, 0, 3.08);
    g.add(head);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe6a6 }));
    bulb.position.set(dir * 1.05, 0, 3.0);
    g.add(bulb);

    var light = new THREE.PointLight(0xffd38a, 1.1, 18, 2);
    light.position.set(dir * 1.05, 0, 2.9);
    g.add(light);

    var pool = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 20),
      new THREE.MeshBasicMaterial({ color: 0xffd38a, transparent: true, opacity: 0.12 })
    );
    pool.position.set(dir * 2.2, 0, 0.02);
    g.add(pool);

    g.position.set(x, y, 0);
    scene.add(g);
  }

  function makeSky() {
    var THREE = window.THREE;
    var skyGeo = new THREE.SphereGeometry(100, 16, 12);
    var colors = [];
    var pos = skyGeo.attributes.position;
    var top = new THREE.Color(SKY_TOP);
    var bot = new THREE.Color(SKY_BOT);
    for (var i = 0; i < pos.count; i++) {
      var z = pos.getZ(i);
      var t = Math.max(0, Math.min(1, (z + 15) / 70));
      var c = bot.clone().lerp(top, t);
      colors.push(c.r, c.g, c.b);
    }
    skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    var skyMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false });
    var sky = new THREE.Mesh(skyGeo, skyMat);
    scene.add(sky);
  }

  function buildScene() {
    var THREE = window.THREE;
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x2a2320, 18, 75);

    camera = new THREE.PerspectiveCamera(45, 1, 0.1, 220);
    camera.up.set(0, 0, 1); // Z-up to match Sketchfab coordinates
    camera.position.set(6, 6, 2);
    camera.lookAt(0, 0, 0.8);

    makeSky();
    makeRoad();

    // Trees placed behind clear circle (car area kept clear). Keep distance from center.
    var treeSpots = [
      [-10, -18, 1.3], [-12, -6, 1.1], [-11, 8, 1.2], [-13, 20, 1.4], [-10, 32, 1.0],
      [10, -16, 1.25], [12, -4, 1.0], [11, 10, 1.3], [13, 22, 1.1], [10, 34, 1.2],
      [-16, -30, 1.6], [16, -28, 1.5], [-15, 40, 1.5], [15, 42, 1.6]
    ];
    treeSpots.forEach(function (s) { makeTree(s[0], s[1], s[2]); });

    // Lamps along road, outside clear center area
    [-10, -24, -38, 10, 24, 38].forEach(function (z, idx) {
      var side = (idx % 2 === 0) ? -1 : 1;
      makeLamp(side * 8.2, z, side * -1);
    });

    // ambient + soft moonlight
    scene.add(new THREE.AmbientLight(0x8890aa, 0.35));
    var moon = new THREE.DirectionalLight(0xc8d4ff, 0.25);
    moon.position.set(-10, 10, 20);
    scene.add(moon);

    // ground fill so there's no void under car
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 1 }));
    ground.position.z = -0.02;
    scene.add(ground);

    // soft shadow under the car
    var shadow = new THREE.Mesh(
      new THREE.CircleGeometry(2.4, 28),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })
    );
    shadow.position.set(0, 0, 0.01);
    shadow.name = 'carShadow';
    scene.add(shadow);
  }

  function size() {
    if (!renderer || !shell) return;
    var w = shell.clientWidth || 300;
    var h = shell.clientHeight || 300;
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function ensure() {
    if (ready) return true;
    if (!window.THREE) return false;
    shell = getShell();
    var host = getHost();
    if (!shell || !host) return false;

    buildScene();

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setClearColor(0x000000, 0);
    canvas = renderer.domElement;
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '0';
    canvas.setAttribute('aria-hidden', 'true');
    // Keep SVG fallback behind; add the real 3D canvas on top of it.
    var svg = host.querySelector('.s3d-street-svg');
    if (svg) { svg.style.display = 'none'; }
    canvas.id = 's3dStreetCanvas';
    host.appendChild(canvas);

    size();
    window.addEventListener('resize', size);

    // pause when off screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0] && entries[0].isIntersecting;
        if (visible) requestRender();
      }, { threshold: 0.05 }).observe(shell);
    }

    ready = true;
    requestRender();
    return true;
  }

  function requestRender() {
    if (!ready || !visible) return;
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      if (!visible) return;
      renderer.render(scene, camera);
    });
  }

  // pos/target are [x,y,z] arrays from Sketchfab. We map them into our scene.
  // Sketchfab uses z-up in some models; our scene is y-up. We map (x,y,z)_sketchfab -> (x,z,y)_three.
  function sync(pos, target, fov) {
    if (!ensure()) return;
    if (!pos || !target) return;
    // Throttle to animation frames
    var now = performance.now();
    // map coordinates
    var px = pos[0], py = pos[2], pz = -pos[1];
    var tx = target[0], ty = target[2], tz = -target[1];

    // Safety limits: keep camera above road, not under car, not too far
    var minY = 0.25;
    var maxY = 18;
    py = Math.max(minY, Math.min(maxY, py));
    // keep a reasonable distance
    var dx = px - tx, dy = py - ty, dz = pz - tz;
    var dist = Math.sqrt(dx*dx + dy*dy + dz*dz) || 1;
    var minD = 1.2;
    var maxD = 40;
    if (dist < minD) { var s = minD / dist; px = tx + dx*s; py = ty + dy*s; pz = tz + dz*s; dist = minD; }
    if (dist > maxD) { var s2 = maxD / dist; px = tx + dx*s2; py = ty + dy*s2; pz = tz + dz*s2; dist = maxD; }

    camera.position.set(px, py, pz);
    camera.lookAt(tx, Math.max(0.2, ty), tz);
    if (fov && isFinite(fov)) {
      camera.fov = Math.max(20, Math.min(80, fov));
    }
    camera.near = 0.1;
    camera.far = 140;
    camera.updateProjectionMatrix();
    lastSync = now;
    requestRender();
  }

  function render() { requestRender(); }

  // expose
  window.Street3D = { sync: sync, ensure: ensure, render: render };
})();