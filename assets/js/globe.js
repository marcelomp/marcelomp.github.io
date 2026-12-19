/* Wireframe Earth for the backdrop sphere. Renders an orthographic globe
   (graticule + continent outlines) on a canvas, spinning slowly around its
   vertical axis. Kept lightweight: 1x backing store, 15 fps throttled draw,
   precomputed trig, pauses off-screen, static under prefers-reduced-motion. */
(function () {
  var cv = document.querySelector('canvas.sph');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  if (!ctx) return;

  var SIZE = 900, CX = 450, CY = 450, R = 427.5;
  // CSS displays the canvas at 810px; a 810x810 backing store avoids the
  // 4x pixel cost of a 2x HiDPI buffer for a 10%-opacity backdrop.
  var RES = 810;
  cv.width = RES;
  cv.height = RES;
  ctx.scale(RES / SIZE, RES / SIZE);

  var D2R = Math.PI / 180;
  var SPIN_MS = 240000; // one full rotation
  var FRAME_MS = 1000 / 15; // 15 fps is plenty for a slow spin
  // Start with South America in the visible quarter (also the static frame
  // under prefers-reduced-motion).
  var BASE_ROT = 105 * D2R;

  // Precompute trig for every coastline vertex: [cosLat, sinLat, sinLon, cosLon].
  var rings = LAND.map(function (ring) {
    return ring.map(function (p) {
      var lat = p[1] * D2R, lon = p[0] * D2R;
      return [Math.cos(lat), Math.sin(lat), Math.sin(lon), Math.cos(lon)];
    });
  });

  // Precompute graticule sample coordinates the same way.
  var parallelLons = [];
  for (var plon = 0; plon <= 360; plon += 4) {
    var plr = plon * D2R;
    parallelLons.push([Math.sin(plr), Math.cos(plr)]);
  }
  var parallels = [];
  for (var plat = -75; plat <= 75; plat += 15) {
    var pla = plat * D2R;
    parallels.push([Math.cos(pla), Math.sin(pla)]);
  }
  var meridianLons = [];
  for (var mlon = 0; mlon < 360; mlon += 15) {
    var mlr = mlon * D2R;
    meridianLons.push([Math.sin(mlr), Math.cos(mlr)]);
  }
  var meridianLats = [];
  for (var mlat = -90; mlat <= 90; mlat += 4) {
    var mla = mlat * D2R;
    meridianLats.push([Math.cos(mla), Math.sin(mla)]);
  }

  // Upright globe (north pole up). Positive rotation is west-to-east, the
  // same direction the Earth spins, so features cross the view left-to-right.
  var rotSin = 0, rotCos = 1;
  function setRot(rot) {
    rotSin = Math.sin(rot);
    rotCos = Math.cos(rot);
  }
  // Rotate a point by the current rotation: returns [x, y, z] on unit sphere.
  function rotPoint(cosLat, sinLat, sinLon, cosLon) {
    return [
      cosLat * (sinLon * rotCos + cosLon * rotSin),
      sinLat,
      cosLat * (cosLon * rotCos - sinLon * rotSin)
    ];
  }

  function drawGraticule() {
    var i, j, open, x, y, z, p;
    ctx.beginPath();
    // parallels
    for (i = 0; i < parallels.length; i++) {
      p = parallels[i];
      open = false;
      for (j = 0; j < parallelLons.length; j++) {
        var lo = parallelLons[j];
        z = p[0] * (lo[1] * rotCos - lo[0] * rotSin);
        if (z > 0) {
          x = CX + R * p[0] * (lo[0] * rotCos + lo[1] * rotSin);
          y = CY - R * p[1];
          if (open) ctx.lineTo(x, y); else { ctx.moveTo(x, y); open = true; }
        } else open = false;
      }
    }
    // meridians
    for (i = 0; i < meridianLons.length; i++) {
      var m = meridianLons[i];
      var mlonX = m[0] * rotCos + m[1] * rotSin;
      var mlonZ = m[1] * rotCos - m[0] * rotSin;
      open = false;
      for (j = 0; j < meridianLats.length; j++) {
        var la = meridianLats[j];
        z = la[0] * mlonZ;
        if (z > 0) {
          x = CX + R * la[0] * mlonX;
          y = CY - R * la[1];
          if (open) ctx.lineTo(x, y); else { ctx.moveTo(x, y); open = true; }
        } else open = false;
      }
    }
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  function drawLand() {
    ctx.beginPath();
    for (var r = 0; r < rings.length; r++) {
      var src = rings[r], out = [], clip = [], i, n = src.length;
      for (i = 0; i < n; i++) out.push(rotPoint(src[i][0], src[i][1], src[i][2], src[i][3]));
      // Sutherland-Hodgman clip against the visible hemisphere (z >= 0).
      for (i = 0; i < n; i++) {
        var a = out[i], b = out[(i + 1) % n];
        var ain = a[2] >= 0, bin = b[2] >= 0;
        if (ain) clip.push(a);
        if (ain !== bin) {
          var t = a[2] / (a[2] - b[2]);
          var ix = a[0] + (b[0] - a[0]) * t;
          var iy = a[1] + (b[1] - a[1]) * t;
          var len = Math.sqrt(ix * ix + iy * iy) || 1;
          clip.push([ix / len, iy / len, 0]);
        }
      }
      if (clip.length < 3) continue;
      ctx.moveTo(CX + R * clip[0][0], CY - R * clip[0][1]);
      for (i = 1; i < clip.length; i++) ctx.lineTo(CX + R * clip[i][0], CY - R * clip[i][1]);
      ctx.closePath();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }

  var accent = '#bdbdbd';
  function refreshColor() {
    var c = getComputedStyle(cv).getPropertyValue('--acc').trim();
    if (c) accent = c;
  }

  var lastRot = BASE_ROT;
  function draw(rot) {
    lastRot = rot;
    setRot(rot);
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = accent;
    ctx.lineJoin = 'round';
    // sphere limb
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.stroke();
    drawGraticule();
    drawLand();
  }

  refreshColor();

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var raf = 0, start = 0, last = -1e9;

  function frame(now) {
    if (!start) start = now;
    if (now - last >= FRAME_MS) {
      last = now;
      draw(BASE_ROT + (now - start) / SPIN_MS * Math.PI * 2);
    }
    raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  function startLoop() {
    if (raf) return;
    if (reduce.matches || !inView) { draw(lastRot); return; }
    raf = requestAnimationFrame(frame);
  }

  function restart() {
    stopLoop();
    if (reduce.matches) { startLoop(); return; }
    start = 0;
    last = -1e9;
    startLoop();
  }

  // Pause the spin when the globe is scrolled out of view.
  var inView = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) startLoop(); else stopLoop();
    }).observe(cv);
  }

  restart();
  reduce.addEventListener && reduce.addEventListener('change', restart);

  // Follow theme switches (radios) and system color-scheme changes.
  var opts = document.querySelectorAll('.opt input');
  for (var i = 0; i < opts.length; i++) {
    opts[i].addEventListener('change', function () {
      requestAnimationFrame(function () {
        refreshColor();
        if (reduce.matches) draw(lastRot);
      });
    });
  }
  var light = window.matchMedia('(prefers-color-scheme: light)');
  light.addEventListener && light.addEventListener('change', function () {
    refreshColor();
    if (reduce.matches) draw(lastRot);
  });
})();
