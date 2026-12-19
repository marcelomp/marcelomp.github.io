/* Wireframe Earth for the backdrop sphere. Renders an orthographic globe
   (graticule + continent outlines) on a canvas, spinning slowly around a
   tilted axis. Motion is disabled under prefers-reduced-motion. */
(function () {
  var cv = document.querySelector('canvas.sph');
  if (!cv) return;
  var ctx = cv.getContext('2d');
  if (!ctx) return;

  var SIZE = 900, CX = 450, CY = 450, R = 427.5;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = SIZE * DPR;
  cv.height = SIZE * DPR;
  ctx.scale(DPR, DPR);

  var D2R = Math.PI / 180;
  var SPIN_MS = 240000; // one full rotation
  // Start with South America in the visible quarter (also the static frame
  // under prefers-reduced-motion).
  var BASE_ROT = 105 * D2R;

  // Precompute trig for every coastline vertex.
  var rings = LAND.map(function (ring) {
    return ring.map(function (p) {
      var lat = p[1] * D2R, lon = p[0] * D2R;
      return [Math.cos(lat), Math.sin(lat), lon];
    });
  });

  // Upright globe (north pole up). Positive rotation is west-to-east, the
  // same direction the Earth spins, so features cross the view left-to-right.
  function point(lat, lon, rot) {
    var l = lon + rot;
    var cp = Math.cos(lat);
    return [cp * Math.sin(l), Math.sin(lat), cp * Math.cos(l)];
  }

  function drawGraticule(rot) {
    var lat, lon, p, i;
    ctx.beginPath();
    // parallels
    for (lat = -75; lat <= 75; lat += 15) {
      var la = lat * D2R, open = false;
      for (lon = 0; lon <= 360; lon += 4) {
        p = point(la, lon * D2R, rot);
        if (p[2] > 0) {
          var x = CX + R * p[0], y = CY - R * p[1];
          if (open) ctx.lineTo(x, y); else { ctx.moveTo(x, y); open = true; }
        } else open = false;
      }
    }
    // meridians
    for (lon = 0; lon < 360; lon += 15) {
      var lo = lon * D2R, openM = false;
      for (lat = -90; lat <= 90; lat += 4) {
        p = point(lat * D2R, lo, rot);
        if (p[2] > 0) {
          var xm = CX + R * p[0], ym = CY - R * p[1];
          if (openM) ctx.lineTo(xm, ym); else { ctx.moveTo(xm, ym); openM = true; }
        } else openM = false;
      }
    }
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  function drawLand(rot) {
    ctx.beginPath();
    for (var r = 0; r < rings.length; r++) {
      var src = rings[r], out = [], i, n = src.length;
      for (i = 0; i < n; i++) {
        var v = src[i];
        var l = v[2] + rot;
        out.push([v[0] * Math.sin(l), v[1], v[0] * Math.cos(l)]);
      }
      // Sutherland-Hodgman clip against the visible hemisphere (z >= 0).
      var clip = [];
      for (i = 0; i < n; i++) {
        var a = out[i], b = out[(i + 1) % n];
        var ain = a[2] >= 0, bin = b[2] >= 0;
        if (ain) clip.push(a);
        if (ain !== bin) {
          var t = a[2] / (a[2] - b[2]);
          var ix = a[0] + (b[0] - a[0]) * t;
          var iy = a[1] + (b[1] - a[1]) * t;
          var len = Math.hypot(ix, iy) || 1;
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
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = accent;
    ctx.lineJoin = 'round';
    // sphere limb
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.stroke();
    drawGraticule(rot);
    drawLand(rot);
  }

  refreshColor();

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var raf = 0, start = 0, base = BASE_ROT;

  function frame(now) {
    if (!start) start = now;
    draw(base + (now - start) / SPIN_MS * Math.PI * 2);
    raf = requestAnimationFrame(frame);
  }

  function restart() {
    cancelAnimationFrame(raf);
    if (reduce.matches) { draw(lastRot); return; }
    start = 0;
    raf = requestAnimationFrame(frame);
  }

  restart();
  reduce.addEventListener && reduce.addEventListener('change', restart);

  // Follow theme switches (radios) and system color-scheme changes.
  var opts = document.querySelectorAll('.opt input');
  for (var i = 0; i < opts.length; i++) {
    opts[i].addEventListener('change', function () {
      requestAnimationFrame(function () { refreshColor(); if (reduce.matches) draw(lastRot); });
    });
  }
  var light = window.matchMedia('(prefers-color-scheme: light)');
  light.addEventListener && light.addEventListener('change', function () {
    refreshColor(); if (reduce.matches) draw(lastRot);
  });
})();
