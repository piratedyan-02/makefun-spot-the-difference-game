// Twinlight Harbor — rendering, input and sound. All rules and scene
// definitions live in logic.js; this file draws each scene twice (the
// original and the copy with its differences applied), handles clicks
// and the keyboard crosshair, and synthesises every sound with WebAudio.
// No assets, no network: every house, boat and cat is drawn in code.
(function () {
  'use strict';
  var L = window.SpotLogic;
  var params = new URLSearchParams(location.search);
  var seed = parseInt(params.get('seed') || '7', 10) || 7;
  var shot = parseInt(params.get('shot') || '0', 10) || 0;

  var $ = function (id) { return document.getElementById(id); };
  var canvases = [$('canvasL'), $('canvasR')];
  var ctxs = canvases.map(function (c) { return c.getContext('2d'); });
  var frames = [$('frameL'), $('frameR')];

  // ---------- colour helpers ----------
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.max(0, (n >> 16) + amt));
    var g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amt));
    var b = Math.min(255, Math.max(0, (n & 255) + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function grad(ctx, y0, y1, stops) {
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  var OUTLINE = 'rgba(32,24,44,.38)';
  function stroke(ctx, w) { ctx.strokeStyle = OUTLINE; ctx.lineWidth = w || 2; ctx.stroke(); }
  function circ(ctx, x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function ell(ctx, x, y, rx, ry, fill) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function poly(ctx, pts, fill) {
    ctx.beginPath();
    pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function rr(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function shadow(ctx, x, y, rx) { ell(ctx, x, y + 3, rx, rx * 0.16, 'rgba(20,16,36,.28)'); }
  function glow(ctx, x, y, r, color) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // ---------- backgrounds ----------
  function drawBg(ctx, level, t) {
    var W = L.W, H = L.H;
    if (level.bg === 'harbor') {
      ctx.fillStyle = grad(ctx, 0, 302, [[0, '#2e3a68'], [.45, '#7a5a8c'], [.78, '#e88ca0'], [1, '#f7c873']]);
      ctx.fillRect(0, 0, W, 304);
      for (var i = 0; i < 46; i++) { // early stars
        var sx = L.hash(i, 3, seed) * W, sy = L.hash(i, 7, seed) * 130;
        ctx.globalAlpha = 0.25 + 0.55 * L.hash(i, 9, seed);
        circ(ctx, sx, sy, 1.2, '#fff6df');
      }
      ctx.globalAlpha = 1;
      poly(ctx, [[0, 302], [120, 262], [250, 292], [380, 268], [520, 296], [620, 278], [620, 304], [0, 304]], '#5a4a72');
      poly(ctx, [[0, 304], [180, 282], [340, 300], [500, 286], [620, 300], [620, 306], [0, 306]], '#463a5e');
      ctx.fillStyle = grad(ctx, 302, 436, [[0, '#7a6a96'], [.18, '#4a5f8c'], [1, '#2b4468']]);
      ctx.fillRect(0, 302, W, 134);
      // sun glitter + wavelets
      for (var r = 0; r < 9; r++) {
        var wy = 312 + r * 14, spread = 16 + r * 13;
        for (var k = 0; k < 5; k++) {
          var wx = 302 + (L.hash(r, k, seed) - .5) * 2 * spread +
            Math.sin(t * 1.4 + r * 1.7 + k) * 3;
          ctx.strokeStyle = 'rgba(255,190,110,' + (0.75 - r * 0.06) + ')';
          ctx.lineWidth = 2.4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(wx - 9, wy); ctx.lineTo(wx + 9, wy); ctx.stroke();
        }
      }
      ctx.strokeStyle = 'rgba(220,232,255,.35)'; ctx.lineWidth = 1.8;
      for (var a = 0; a < 34; a++) {
        var ax = L.hash(a, 21, seed) * W, ay = 314 + L.hash(a, 23, seed) * 112;
        var len = 7 + L.hash(a, 25, seed) * 12;
        ctx.beginPath(); ctx.moveTo(ax - len / 2, ay); ctx.lineTo(ax + len / 2, ay); ctx.stroke();
      }
      // headland under the houses, rocks under the lighthouse
      poly(ctx, [[0, 314], [268, 338], [238, 398], [0, 412]], '#4a3f55');
      poly(ctx, [[0, 314], [268, 338], [262, 348], [0, 326]], '#5d7a52');
      poly(ctx, [[468, 436], [512, 348], [592, 342], [620, 384], [620, 436]], '#453a52');
      poly(ctx, [[512, 348], [592, 342], [600, 356], [522, 362]], '#5a4a66');
      // dock
      ctx.fillStyle = grad(ctx, 434, H, [[0, '#8a6544'], [1, '#6b4a2e']]);
      ctx.fillRect(0, 434, W, H - 434);
      ctx.fillStyle = '#a37a50'; ctx.fillRect(0, 434, W, 7);
      ctx.strokeStyle = 'rgba(40,26,16,.45)'; ctx.lineWidth = 2;
      for (var py = 452; py < H; py += 15) {
        ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
      }
      for (var px = 30; px < W; px += 62) {
        ctx.beginPath(); ctx.moveTo(px, 441); ctx.lineTo(px - 8, H); ctx.stroke();
      }
      [70, 310, 548].forEach(function (x) { // mooring posts
        rr(ctx, x - 6, 424, 12, 34, 4, '#5d4030'); stroke(ctx, 1.6);
        ell(ctx, x, 425, 6, 3, '#7a5a40');
      });
    } else if (level.bg === 'market') {
      ctx.fillStyle = grad(ctx, 0, 336, [[0, '#a8d8dc'], [.55, '#d9ecd2'], [1, '#fdf3d8']]);
      ctx.fillRect(0, 0, W, 338);
      // distant rooftops
      var roofs = ['#c98a6b', '#a8b8a0', '#d9a05b', '#b87a6b', '#8fa8b8', '#c98a6b', '#a8b8a0'];
      for (var i2 = 0; i2 < 7; i2++) {
        var bx = i2 * 92 - 14, bh = 44 + L.hash(i2, 31, seed) * 30;
        ctx.fillStyle = shade(roofs[i2], 18);
        ctx.fillRect(bx, 336 - bh, 86, bh);
        poly(ctx, [[bx - 4, 336 - bh], [bx + 43, 336 - bh - 26], [bx + 90, 336 - bh]], shade(roofs[i2], -26));
        ctx.fillStyle = 'rgba(255,246,220,.8)';
        for (var wn = 0; wn < 3; wn++)
          ctx.fillRect(bx + 12 + wn * 26, 336 - bh + 14, 11, 15);
      }
      ctx.fillStyle = grad(ctx, 336, H, [[0, '#e0c096'], [1, '#bd9264']]);
      ctx.fillRect(0, 336, W, H - 336);
      ctx.strokeStyle = 'rgba(120,86,50,.35)'; ctx.lineWidth = 2;
      for (var cy = 352; cy < H + 20; cy += 24) {
        var off = ((cy / 24) % 2) * 26;
        for (var cx = -20 + off; cx < W + 40; cx += 52) {
          ctx.beginPath(); ctx.arc(cx, cy, 25, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        }
      }
      ell(ctx, 310, 470, 250, 26, 'rgba(255,244,214,.20)');
    } else { // fair
      ctx.fillStyle = grad(ctx, 0, 368, [[0, '#10163a'], [.55, '#2c2a5e'], [1, '#5a3d6e']]);
      ctx.fillRect(0, 0, W, 370);
      for (var i3 = 0; i3 < 130; i3++) {
        var tx = L.hash(i3, 41, seed) * W, ty = L.hash(i3, 43, seed) * 300;
        var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.6 + i3 * 2.3));
        ctx.globalAlpha = tw * (1 - ty / 380);
        circ(ctx, tx, ty, L.hash(i3, 47, seed) > .88 ? 2 : 1.2, '#fff6df');
      }
      ctx.globalAlpha = 1;
      poly(ctx, [[0, 368], [140, 322], [300, 356], [470, 330], [620, 360], [620, 372], [0, 372]], '#232a4a');
      ctx.fillStyle = grad(ctx, 368, H, [[0, '#33473c'], [1, '#1e2a24']]);
      ctx.fillRect(0, 368, W, H - 368);
      ell(ctx, 478, 428, 150, 30, 'rgba(255,205,130,.13)');
      ell(ctx, 190, 424, 140, 26, 'rgba(200,190,255,.10)');
      for (var cf = 0; cf < 60; cf++) {
        var fx = L.hash(cf, 51, seed) * W, fy = 386 + L.hash(cf, 53, seed) * 100;
        ctx.globalAlpha = .5;
        circ(ctx, fx, fy, 2, ['#e58ca6', '#f2b33d', '#7fd4c1', '#e8e3f5'][cf % 4]);
      }
      ctx.globalAlpha = 1;
    }
    // soft vignette
    var v = ctx.createRadialGradient(310, 248, 240, 310, 248, 460);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,8,24,.30)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  // ---------- props ----------
  function drawProp(ctx, p, t) {
    var x = p.x, y = p.y, s = p.s || 1;
    ctx.save();
    ctx.translate(x, y);
    if (p.flip && (p.kind === 'boat' || p.kind === 'bird' || p.kind === 'cat')) ctx.scale(-1, 1);
    ctx.scale(s, s);
    switch (p.kind) {
      case 'sun': {
        glow(ctx, 0, 0, 74, 'rgba(255,205,110,.55)');
        circ(ctx, 0, 0, 30, p.c); stroke(ctx, 2);
        circ(ctx, -6, -7, 21, shade(p.c, 26));
        break;
      }
      case 'moon': {
        glow(ctx, 0, 0, 62, 'rgba(247,234,208,.35)');
        circ(ctx, 0, 0, 27, '#f7ead0'); stroke(ctx, 2);
        if (p.n) { // full, with craters
          circ(ctx, -9, -6, 6, '#e3d2ae'); circ(ctx, 10, 8, 8, '#e3d2ae');
          circ(ctx, 12, -12, 4.5, '#e9dcbc'); circ(ctx, -14, 12, 4, '#e9dcbc');
        } else { // crescent: bite taken out of the right side
          circ(ctx, 13, -5, 23, '#232a5c');
          ctx.beginPath(); ctx.arc(0, 0, 27, Math.PI * .62, Math.PI * 1.38);
          ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2; ctx.stroke();
        }
        break;
      }
      case 'cloud': {
        ctx.fillStyle = p.c;
        ell(ctx, 0, 0, 46, 17); ell(ctx, -26, 4, 30, 13); ell(ctx, 28, 4, 32, 14);
        ell(ctx, -8, -11, 28, 16); ell(ctx, 16, -8, 22, 13);
        ctx.fillStyle = 'rgba(70,50,90,.16)';
        ell(ctx, 2, 9, 42, 10);
        break;
      }
      case 'bird': {
        if (p.n) { // perched gull on its post
          rr(ctx, -3, -6, 7, 26, 3, '#5d4030'); stroke(ctx, 1.4);
          ell(ctx, 0, -16, 17, 11, p.c); stroke(ctx, 1.8);
          poly(ctx, [[-14, -20], [-30, -12], [-13, -9]], shade(p.c, -34)); stroke(ctx, 1.4);
          circ(ctx, 14, -26, 8.5, p.c); stroke(ctx, 1.8);
          poly(ctx, [[21, -27], [32, -24], [21, -21]], '#f08c2e'); stroke(ctx, 1.2);
          circ(ctx, 16, -28, 1.8, '#22202e');
          ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-2, -6); ctx.lineTo(-2, 0);
          ctx.moveTo(5, -6); ctx.lineTo(5, 0); ctx.stroke();
        } else { // gull on the wing
          var flap = Math.sin(t * 3.2 + x * .05) * 5;
          ctx.strokeStyle = p.c; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-19, -flap); ctx.quadraticCurveTo(-8, 3, 0, 0);
          ctx.quadraticCurveTo(8, 3, 19, -flap);
          ctx.stroke();
          ell(ctx, 0, 1, 6, 3.4, p.c);
        }
        break;
      }
      case 'house': {
        var w = p.w, h = p.h;
        shadow(ctx, 0, 0, w * .58);
        rr(ctx, -w / 2, -h, w, h, 3, p.c); stroke(ctx);
        ctx.fillStyle = shade(p.c, -16); ctx.fillRect(w / 2 - 13, -h, 13, h);
        // chimney + smoke
        rr(ctx, w * .24, -h - 34, 13, 30, 2, shade(p.c2, -30)); stroke(ctx, 1.6);
        ctx.fillStyle = 'rgba(244,238,232,.75)';
        circ(ctx, w * .24 + 9, -h - 44, 6); circ(ctx, w * .24 + 17, -h - 55, 8);
        circ(ctx, w * .24 + 28, -h - 66, 10);
        // roof
        poly(ctx, [[-w / 2 - 9, -h + 2], [0, -h - 34], [w / 2 + 9, -h + 2]], p.c2); stroke(ctx);
        poly(ctx, [[0, -h - 34], [w / 2 + 9, -h + 2], [w / 2 - 4, -h + 2], [0, -h - 26]], shade(p.c2, -24));
        // door
        ctx.beginPath();
        ctx.moveTo(-10, 0); ctx.lineTo(-10, -30); ctx.arc(0, -30, 10, Math.PI, 0);
        ctx.lineTo(10, 0); ctx.closePath();
        ctx.fillStyle = p.c3; ctx.fill(); stroke(ctx, 1.8);
        circ(ctx, 5.5, -18, 2.2, '#f2c063');
        // windows: 2x2, first n lit
        var spots = [[-w / 4 - 4, -h + 18], [w / 4 - 8, -h + 18], [-w / 4 - 4, -h + 52], [w / 4 - 8, -h + 52]];
        spots.forEach(function (sp, i) {
          var lit = i < p.n;
          if (lit) glow(ctx, sp[0] + 8, sp[1] + 10, 26, 'rgba(255,205,110,.5)');
          rr(ctx, sp[0], sp[1], 17, 21, 2, lit ? '#ffd98a' : '#46506e'); stroke(ctx, 1.6);
          ctx.strokeStyle = 'rgba(40,32,24,.7)'; ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sp[0] + 8.5, sp[1]); ctx.lineTo(sp[0] + 8.5, sp[1] + 21);
          ctx.moveTo(sp[0], sp[1] + 10.5); ctx.lineTo(sp[0] + 17, sp[1] + 10.5);
          ctx.stroke();
          ctx.fillStyle = shade(p.c2, -10); ctx.fillRect(sp[0] - 2, sp[1] + 21, 21, 4);
        });
        // bushes
        ell(ctx, -w / 2 + 6, -4, 15, 10, '#4f7d46'); ell(ctx, w / 2 - 6, -4, 15, 10, '#5d8a4f');
        circ(ctx, -w / 2 + 2, -9, 2.6, '#e58ca6'); circ(ctx, w / 2 - 10, -10, 2.6, '#f2b33d');
        break;
      }
      case 'lighthouse': {
        if (p.n) { // beam sweeping left over the water
          var bg2 = ctx.createLinearGradient(0, -172, -330, -120);
          bg2.addColorStop(0, 'rgba(255,226,150,.55)');
          bg2.addColorStop(1, 'rgba(255,226,150,0)');
          poly(ctx, [[-8, -178], [-338, -196], [-338, -104], [-8, -162]], bg2);
          glow(ctx, 0, -170, 54, 'rgba(255,226,150,.8)');
        }
        shadow(ctx, 0, 2, 40);
        // tapered tower, white with coloured bands
        var tower = [[-21, 0], [-15, -148], [15, -148], [21, 0]];
        poly(ctx, tower, '#f4efe4'); stroke(ctx);
        ctx.save();
        poly(ctx, tower); ctx.clip();
        ctx.fillStyle = p.c;
        ctx.fillRect(-22, -148, 44, 26); ctx.fillRect(-22, -96, 44, 28);
        ctx.fillRect(-22, -42, 44, 28);
        ctx.fillStyle = 'rgba(60,40,60,.18)'; ctx.fillRect(6, -148, 16, 148);
        ctx.restore();
        poly(ctx, tower); stroke(ctx);
        // door + windows
        rr(ctx, -7, -34, 14, 34, 6, '#4a3a30'); stroke(ctx, 1.6);
        rr(ctx, -5, -84, 10, 14, 3, '#ffd98a'); stroke(ctx, 1.4);
        rr(ctx, -5, -128, 10, 14, 3, '#46506e'); stroke(ctx, 1.4);
        // gallery + lamp room
        rr(ctx, -21, -158, 42, 10, 3, '#3c3a4a'); stroke(ctx, 1.6);
        rr(ctx, -13, -184, 26, 26, 3, p.n ? '#ffe9a8' : '#5a6480'); stroke(ctx, 1.8);
        ctx.strokeStyle = '#3c3a4a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -184); ctx.lineTo(0, -158); ctx.stroke();
        if (p.n) circ(ctx, 0, -171, 6, '#fff6d8');
        poly(ctx, [[-17, -184], [0, -202], [17, -184]], p.c); stroke(ctx, 1.8);
        circ(ctx, 0, -205, 3.4, '#3c3a4a');
        break;
      }
      case 'boat': {
        // reflection + wake
        ctx.strokeStyle = 'rgba(230,238,255,.4)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        [-34, 0, 34].forEach(function (dx, i) {
          ctx.beginPath(); ctx.moveTo(dx - 16 + i * 4, 12 + i * 5);
          ctx.lineTo(dx + 16 - i * 4, 12 + i * 5); ctx.stroke();
        });
        // mast + rigging
        ctx.strokeStyle = '#5d4030'; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -96); ctx.stroke();
        ctx.strokeStyle = 'rgba(40,32,44,.55)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, -94); ctx.lineTo(44, -8);
        ctx.moveTo(0, -94); ctx.lineTo(-42, -8); ctx.stroke();
        // sails
        ctx.beginPath();
        ctx.moveTo(3, -92); ctx.quadraticCurveTo(40, -58, 38, -14);
        ctx.lineTo(3, -14); ctx.closePath();
        ctx.fillStyle = p.c2; ctx.fill(); stroke(ctx, 1.8);
        ctx.beginPath();
        ctx.moveTo(-3, -86); ctx.quadraticCurveTo(-32, -56, -30, -14);
        ctx.lineTo(-3, -14); ctx.closePath();
        ctx.fillStyle = shade(p.c2, -18); ctx.fill(); stroke(ctx, 1.8);
        ctx.strokeStyle = 'rgba(120,90,60,.4)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(4, -66); ctx.quadraticCurveTo(26, -60, 35, -44);
        ctx.moveTo(4, -40); ctx.quadraticCurveTo(24, -36, 37, -26); ctx.stroke();
        // pennant flag
        var wave = Math.sin(t * 4 + x) * 3;
        poly(ctx, [[0, -98], [30, -92 + wave], [0, -84]], p.c3); stroke(ctx, 1.6);
        // hull
        poly(ctx, [[-48, -12], [48, -12], [36, 8], [-32, 8]], p.c); stroke(ctx);
        ctx.fillStyle = shade(p.c, 34); ctx.fillRect(-48, -15, 96, 6);
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6;
        ctx.strokeRect(-48, -15, 96, 6);
        [-26, 0, 26].forEach(function (dx) {
          circ(ctx, dx, -3, 4.4, '#ffd98a'); stroke(ctx, 1.4);
        });
        break;
      }
      case 'buoy': {
        ell(ctx, 0, 8, 20, 5, 'rgba(220,232,255,.35)');
        poly(ctx, [[-13, 6], [13, 6], [7, -16], [-7, -16]], p.c); stroke(ctx, 1.8);
        ctx.fillStyle = '#f4efe4'; ctx.fillRect(-10.5, -6, 21, 7);
        ctx.strokeStyle = '#3c3a4a'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, -26); ctx.stroke();
        circ(ctx, 0, -29, 4.4, '#ffd98a'); stroke(ctx, 1.4);
        glow(ctx, 0, -29, 16, 'rgba(255,217,138,.6)');
        break;
      }
      case 'lamp': {
        shadow(ctx, 0, 0, 15);
        poly(ctx, [[-9, 0], [-4, -10], [4, -10], [9, 0]], '#33304a'); stroke(ctx, 1.6);
        ctx.fillStyle = '#33304a'; ctx.fillRect(-2.6, -72, 5.2, 64);
        circ(ctx, 0, -46, 4.6, '#454262');
        if (p.n) glow(ctx, 0, -84, 46, 'rgba(255,205,110,.65)');
        poly(ctx, [[-11, -72], [-8, -96], [8, -96], [11, -72]],
          p.n ? '#ffe2a0' : '#5a6480');
        stroke(ctx, 1.8);
        ctx.strokeStyle = '#33304a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(0, -72); ctx.stroke();
        if (p.n) circ(ctx, 0, -84, 5, '#fff8e2');
        poly(ctx, [[-14, -96], [0, -108], [14, -96]], '#33304a'); stroke(ctx, 1.6);
        circ(ctx, 0, -111, 3.2, '#c8873a');
        break;
      }
      case 'crate': {
        shadow(ctx, 0, 0, 24);
        rr(ctx, -21, -30, 42, 30, 2, p.c); stroke(ctx, 1.8);
        ctx.strokeStyle = 'rgba(60,38,20,.55)'; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-21, -20); ctx.lineTo(21, -20);
        ctx.moveTo(-21, -10); ctx.lineTo(21, -10);
        ctx.moveTo(-21, -30); ctx.lineTo(21, 0); ctx.moveTo(21, -30); ctx.lineTo(-21, 0);
        ctx.stroke();
        for (var i = 0; i < (p.n || 0); i++) {
          var fx = -14 + (i % 3) * 14, fy = -34 - Math.floor(i / 3) * 11;
          circ(ctx, fx, fy, 7.5, p.c2); stroke(ctx, 1.4);
          circ(ctx, fx - 2.4, fy - 2.6, 2.4, 'rgba(255,255,255,.55)');
          ell(ctx, fx + 3, fy - 8, 4, 2.2, '#5d8a4f');
        }
        break;
      }
      case 'barrel': {
        shadow(ctx, 0, 0, 18);
        ctx.beginPath();
        ctx.moveTo(-13, -38); ctx.quadraticCurveTo(-19, -19, -13, 0);
        ctx.lineTo(13, 0); ctx.quadraticCurveTo(19, -19, 13, -38);
        ctx.closePath(); ctx.fillStyle = p.c; ctx.fill(); stroke(ctx, 1.8);
        ell(ctx, 0, -38, 13, 4.4, shade(p.c, 26)); stroke(ctx, 1.4);
        ctx.strokeStyle = '#3c3a4a'; ctx.lineWidth = 3;
        [-30, -9].forEach(function (yy) {
          ctx.beginPath(); ctx.moveTo(-16.5, yy); ctx.quadraticCurveTo(0, yy + 3, 16.5, yy); ctx.stroke();
        });
        ctx.strokeStyle = 'rgba(40,26,16,.4)'; ctx.lineWidth = 1.6;
        [-7, 0, 7].forEach(function (dx) {
          ctx.beginPath(); ctx.moveTo(dx, -37); ctx.quadraticCurveTo(dx * 1.25, -19, dx, -1); ctx.stroke();
        });
        break;
      }
      case 'cat': {
        shadow(ctx, 0, 0, 17);
        // tail wrapping round
        ctx.strokeStyle = p.c; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(11, -4);
        ctx.quadraticCurveTo(24, -2, 20, -13); ctx.stroke();
        ctx.strokeStyle = shade(p.c, -26); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(19, -11); ctx.lineTo(22.5, -8); ctx.stroke();
        // body + chest
        ell(ctx, 0, -13, 14.5, 14, p.c); stroke(ctx, 1.8);
        ell(ctx, -3, -12, 7, 10, shade(p.c, 34));
        ell(ctx, -11, -3, 8, 4.6, p.c); ell(ctx, 9, -3, 8, 4.6, p.c);
        // head + ears
        poly(ctx, [[-11, -34], [-13, -47], [-3, -40]], p.c); stroke(ctx, 1.6);
        poly(ctx, [[11, -34], [13, -47], [3, -40]], p.c); stroke(ctx, 1.6);
        poly(ctx, [[-10, -37], [-11, -44], [-5, -39.5]], '#e58ca6');
        poly(ctx, [[10, -37], [11, -44], [5, -39.5]], '#e58ca6');
        circ(ctx, 0, -32, 12.5, p.c); stroke(ctx, 1.8);
        // contented closed eyes, nose, whiskers
        ctx.strokeStyle = shade(p.c, -70); ctx.lineWidth = 1.9; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-5.5, -33, 3.2, Math.PI * .15, Math.PI * .85);
        ctx.arc(5.5, -33, 3.2, Math.PI * .15, Math.PI * .85);
        ctx.stroke();
        poly(ctx, [[-2, -28.5], [2, -28.5], [0, -25.8]], '#e58ca6');
        ctx.strokeStyle = 'rgba(240,236,228,.75)'; ctx.lineWidth = 1.2;
        [[-1, -27, -15, -29], [-1, -25.5, -14, -23.5], [1, -27, 15, -29], [1, -25.5, 14, -23.5]]
          .forEach(function (ln) {
            ctx.beginPath(); ctx.moveTo(ln[0], ln[1]); ctx.lineTo(ln[2], ln[3]); ctx.stroke();
          });
        break;
      }
      case 'sign': {
        shadow(ctx, 0, 0, 13);
        ctx.fillStyle = p.c; ctx.fillRect(-3, -62, 6, 62);
        stroke(ctx, 1.4);
        var dir = p.flip ? -1 : 1;
        // main arrow board
        ctx.save(); ctx.scale(dir, 1);
        poly(ctx, [[-4, -62], [34, -62], [46, -53], [34, -44], [-4, -44]], p.c2); stroke(ctx, 1.8);
        ctx.strokeStyle = 'rgba(70,48,28,.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(4, -56); ctx.lineTo(28, -56);
        ctx.moveTo(4, -50); ctx.lineTo(21, -50); ctx.stroke();
        ctx.restore();
        // smaller board the other way
        ctx.save(); ctx.scale(-dir, 1);
        poly(ctx, [[-4, -40], [26, -40], [36, -33], [26, -26], [-4, -26]], shade(p.c2, -22));
        stroke(ctx, 1.6);
        ctx.strokeStyle = 'rgba(70,48,28,.65)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(3, -33); ctx.lineTo(20, -33); ctx.stroke();
        ctx.restore();
        circ(ctx, 0, -66, 4, p.c); stroke(ctx, 1.4);
        break;
      }
      case 'tree': {
        shadow(ctx, 0, 0, 34 * 1);
        poly(ctx, [[-6, 0], [-3.4, -44], [3.4, -44], [6, 0]], '#6b4a2e'); stroke(ctx, 1.6);
        ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -38); ctx.quadraticCurveTo(-18, -52, -27, -66);
        ctx.moveTo(0, -40); ctx.quadraticCurveTo(17, -54, 26, -68);
        ctx.moveTo(0, -42); ctx.lineTo(1, -70);
        ctx.stroke();
        var blobs = [[0, -84, 37], [-29, -66, 27], [29, -66, 27], [-14, -98, 27], [16, -97, 26], [0, -62, 30]];
        blobs.forEach(function (b) { circ(ctx, b[0], b[1], b[2], p.c); });
        blobs.forEach(function (b) {
          ctx.beginPath(); ctx.arc(b[0], b[1], b[2], Math.PI * .55, Math.PI * 1.05);
          ctx.strokeStyle = 'rgba(24,40,24,.35)'; ctx.lineWidth = 2; ctx.stroke();
        });
        ell(ctx, -12, -96, 24, 15, 'rgba(255,255,230,.16)');
        for (var i = 0; i < (p.n || 0); i++) {
          var ang = L.hash(i, x | 0, 61) * Math.PI * 2;
          var rad = 12 + L.hash(i, x | 0, 67) * 34;
          var fx = Math.cos(ang) * rad, fy = -80 + Math.sin(ang) * rad * .78;
          if (p.c2 === '#ffd98a') glow(ctx, fx, fy, 13, 'rgba(255,217,138,.75)');
          circ(ctx, fx, fy, 4.6, p.c2); stroke(ctx, 1.2);
          circ(ctx, fx - 1.4, fy - 1.6, 1.5, 'rgba(255,255,255,.7)');
        }
        break;
      }
      case 'stall': {
        var w2 = p.w, hw = w2 / 2;
        shadow(ctx, 0, 0, hw + 8);
        // counter
        rr(ctx, -hw + 6, -46, w2 - 12, 46, 3, '#8a6544'); stroke(ctx, 1.8);
        for (var pl = 0; pl < 5; pl++) {
          ctx.fillStyle = pl % 2 ? 'rgba(255,240,210,.14)' : 'rgba(40,26,16,.14)';
          ctx.fillRect(-hw + 10 + pl * (w2 - 20) / 5, -42, (w2 - 20) / 5, 38);
        }
        ctx.fillStyle = '#a37a50'; ctx.fillRect(-hw + 2, -52, w2 - 4, 8);
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6;
        ctx.strokeRect(-hw + 2, -52, w2 - 4, 8);
        // posts
        ctx.fillStyle = '#6b4a2e';
        ctx.fillRect(-hw + 4, -104, 6, 56); ctx.fillRect(hw - 10, -104, 6, 56);
        // goods on the counter
        if (p.n === 0) { // fruit piles
          [-hw + 34, 0, hw - 34].forEach(function (gx, gi) {
            var cols = [p.c2, '#f2b33d', '#7fb069'];
            for (var gi2 = 0; gi2 < 6; gi2++) {
              circ(ctx, gx - 12 + (gi2 % 3) * 12, -58 - Math.floor(gi2 / 3) * 10, 7, cols[gi]);
              stroke(ctx, 1.2);
            }
          });
        } else if (p.n === 1) { // bread & jars
          [-hw + 32, -6, hw - 32].forEach(function (gx, gi) {
            ell(ctx, gx, -58, 17, 8.5, gi === 1 ? p.c2 : '#d9a05b'); stroke(ctx, 1.4);
            ctx.strokeStyle = 'rgba(120,80,40,.6)'; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(gx - 8, -63); ctx.lineTo(gx - 3, -58);
            ctx.moveTo(gx + 1, -64); ctx.lineTo(gx + 6, -59); ctx.stroke();
          });
          rr(ctx, hw - 58, -72, 13, 20, 4, '#8fb8c9'); stroke(ctx, 1.4);
          rr(ctx, -hw + 46, -70, 12, 18, 4, '#c97b4a'); stroke(ctx, 1.4);
        } else { // flower buckets
          [-hw + 34, 0, hw - 34].forEach(function (gx) {
            poly(ctx, [[gx - 11, -52], [gx + 11, -52], [gx + 8, -34], [gx - 8, -34]], '#5d7a8c');
            stroke(ctx, 1.4);
            for (var fi = 0; fi < 5; fi++) {
              var fx2 = gx - 12 + fi * 6, fy2 = -66 - (fi % 2) * 8;
              ctx.strokeStyle = '#4f7d46'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(gx, -50); ctx.lineTo(fx2, fy2 + 4); ctx.stroke();
              circ(ctx, fx2, fy2, 5.4, fi % 2 ? p.c2 : '#f2b33d'); stroke(ctx, 1.1);
              circ(ctx, fx2, fy2, 2, '#fff3d6');
            }
          });
        }
        // striped scalloped awning
        var aw = hw + 12, stripes = 8;
        for (var si = 0; si < stripes; si++) {
          var sx0 = -aw + si * (2 * aw / stripes), sx1 = -aw + (si + 1) * (2 * aw / stripes);
          ctx.beginPath();
          ctx.moveTo(sx0, -104);
          ctx.lineTo(sx0 + (2 * aw / stripes) * .28, -126);
          ctx.lineTo(sx1 - (2 * aw / stripes) * .28, -126);
          ctx.lineTo(sx1, -104);
          ctx.arc((sx0 + sx1) / 2, -104, (sx1 - sx0) / 2, 0, Math.PI);
          ctx.closePath();
          ctx.fillStyle = si % 2 ? '#f6ead2' : p.c;
          ctx.fill(); stroke(ctx, 1.3);
        }
        ctx.fillStyle = shade(p.c, -26); ctx.fillRect(-aw + 14, -130, 2 * aw - 28, 6);
        break;
      }
      case 'bunting':
      case 'lights': {
        var x2 = p.w, y2 = p.dy || 0;
        var mx = x2 / 2, my = y2 / 2 + 34; // sag
        ctx.strokeStyle = 'rgba(50,40,50,.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
        var cols = [p.c, '#f6ead2', p.c2];
        for (var i = 1; i < 12; i++) {
          var tt = i / 12;
          var qx = (1 - tt) * (1 - tt) * 0 + 2 * (1 - tt) * tt * mx + tt * tt * x2;
          var qy = 2 * (1 - tt) * tt * my + tt * tt * y2;
          if (p.kind === 'bunting') {
            poly(ctx, [[qx - 8, qy], [qx + 8, qy + 1], [qx, qy + 19]], cols[i % 3]);
            stroke(ctx, 1.2);
          } else {
            glow(ctx, qx, qy + 7, 15, 'rgba(255,214,140,.55)');
            circ(ctx, qx, qy + 7, 4.6, cols[i % 3]); stroke(ctx, 1.1);
            circ(ctx, qx - 1.4, qy + 5.4, 1.5, 'rgba(255,255,255,.85)');
          }
        }
        break;
      }
      case 'umbrella': {
        shadow(ctx, 0, 0, 40);
        ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -72); ctx.stroke();
        ell(ctx, 0, -26, 26, 6, '#a37a50'); stroke(ctx, 1.6); // little table
        ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-2.4, -26, 4.8, 24);
        circ(ctx, -11, -33, 5, '#fdf6e9'); stroke(ctx, 1.2);
        circ(ctx, 12, -33, 5, '#fdf6e9'); stroke(ctx, 1.2);
        for (var ui = 0; ui < 6; ui++) {
          var a0 = Math.PI + ui * Math.PI / 6, a1 = Math.PI + (ui + 1) * Math.PI / 6;
          ctx.beginPath(); ctx.moveTo(0, -72);
          ctx.arc(0, -72, 54, a0, a1); ctx.closePath();
          ctx.fillStyle = ui % 2 ? p.c2 : p.c; ctx.fill(); stroke(ctx, 1.4);
        }
        ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, -126); ctx.lineTo(0, -134); ctx.stroke();
        circ(ctx, 0, -136, 3.6, p.c);
        break;
      }
      case 'bench': {
        shadow(ctx, 0, 0, 42);
        ctx.fillStyle = '#33304a';
        ctx.fillRect(-38, -26, 6, 26); ctx.fillRect(32, -26, 6, 26);
        ctx.fillRect(-38, -52, 6, 28); ctx.fillRect(32, -52, 6, 28);
        [-50, -40].forEach(function (yy) {
          rr(ctx, -44, yy, 88, 7.5, 3, p.c); stroke(ctx, 1.4);
        });
        rr(ctx, -46, -28, 92, 8, 3, shade(p.c, 14)); stroke(ctx, 1.5);
        break;
      }
      case 'fountain': {
        shadow(ctx, 0, 2, 62);
        ell(ctx, 0, -8, 58, 15, '#9db8c4'); stroke(ctx, 2);
        ell(ctx, 0, -12, 50, 11.5, '#7fd4e8');
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        [-30, 0, 30].forEach(function (dx) {
          ctx.beginPath(); ctx.moveTo(dx - 10, -13); ctx.lineTo(dx + 10, -13); ctx.stroke();
        });
        poly(ctx, [[-9, -10], [-5, -44], [5, -44], [9, -10]], '#8fa8b4'); stroke(ctx, 1.6);
        ell(ctx, 0, -46, 27, 8, '#9db8c4'); stroke(ctx, 1.8);
        ell(ctx, 0, -48.5, 21, 5.6, '#7fd4e8');
        ctx.fillStyle = '#8fa8b4'; ctx.fillRect(-3.4, -66, 6.8, 20);
        circ(ctx, 0, -70, 6.5, '#9db8c4'); stroke(ctx, 1.5);
        // falling water
        ctx.strokeStyle = 'rgba(190,235,250,.85)'; ctx.lineWidth = 2.4;
        [-1, 1].forEach(function (dir) {
          ctx.beginPath(); ctx.moveTo(dir * 4, -68);
          ctx.quadraticCurveTo(dir * 26, -62, dir * 24, -48); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(dir * 22, -46);
          ctx.quadraticCurveTo(dir * 44, -34, dir * 42, -14); ctx.stroke();
        });
        circ(ctx, -24, -50, 2.2, '#dff6ff'); circ(ctx, 26, -52, 2.2, '#dff6ff');
        circ(ctx, -42, -16, 2.4, '#dff6ff'); circ(ctx, 44, -18, 2.4, '#dff6ff');
        break;
      }
      case 'balloon': {
        ctx.strokeStyle = 'rgba(60,50,70,.7)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0, 24);
        ctx.quadraticCurveTo(7, 42, 0, 58); ctx.stroke();
        ell(ctx, 0, 0, 19, 24, p.c); stroke(ctx, 1.8);
        ell(ctx, -6.5, -8, 6, 10, 'rgba(255,255,255,.4)');
        poly(ctx, [[-4, 23], [4, 23], [0, 29]], shade(p.c, -26)); stroke(ctx, 1.2);
        break;
      }
      case 'balloons': {
        var palette = ['#d84f3d', '#2a9d8f', '#f2b33d'];
        var offs = [[-20, -6], [20, -10], [0, -30]];
        ctx.strokeStyle = 'rgba(230,225,245,.65)'; ctx.lineWidth = 1.6;
        for (var bi = 0; bi < (p.n || 0); bi++) {
          ctx.beginPath(); ctx.moveTo(offs[bi][0], offs[bi][1] + 26);
          ctx.quadraticCurveTo(offs[bi][0] * .4, 34, 0, 58); ctx.stroke();
        }
        for (var bj = 0; bj < (p.n || 0); bj++) {
          ell(ctx, offs[bj][0], offs[bj][1], 18, 23, palette[bj]); stroke(ctx, 1.8);
          ell(ctx, offs[bj][0] - 6, offs[bj][1] - 8, 5.6, 9.4, 'rgba(255,255,255,.4)');
          poly(ctx, [[offs[bj][0] - 4, offs[bj][1] + 22], [offs[bj][0] + 4, offs[bj][1] + 22],
                     [offs[bj][0], offs[bj][1] + 28]], shade(palette[bj], -26));
        }
        break;
      }
      case 'tent': {
        var tw = p.w, th = p.h, hw2 = tw / 2, wallH = th * .52;
        shadow(ctx, 0, 0, hw2 + 14);
        // guy ropes
        ctx.strokeStyle = 'rgba(240,230,210,.55)'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-hw2 + 4, -wallH); ctx.lineTo(-hw2 - 22, -2);
        ctx.moveTo(hw2 - 4, -wallH); ctx.lineTo(hw2 + 22, -2);
        ctx.stroke();
        // striped walls
        ctx.save();
        rr(ctx, -hw2, -wallH, tw, wallH, 4); ctx.clip();
        for (var wi = 0; wi < 10; wi++) {
          ctx.fillStyle = wi % 2 ? p.c2 : p.c;
          ctx.fillRect(-hw2 + wi * tw / 10, -wallH, tw / 10, wallH);
        }
        ctx.fillStyle = 'rgba(40,26,50,.20)'; ctx.fillRect(hw2 - 26, -wallH, 26, wallH);
        ctx.restore();
        rr(ctx, -hw2, -wallH, tw, wallH, 4); stroke(ctx, 2);
        // entrance
        ctx.beginPath();
        ctx.moveTo(-21, 0); ctx.lineTo(-21, -wallH + 26);
        ctx.arc(0, -wallH + 26, 21, Math.PI, 0);
        ctx.lineTo(21, 0); ctx.closePath();
        ctx.fillStyle = '#2c2138'; ctx.fill(); stroke(ctx, 1.8);
        poly(ctx, [[-21, 0], [-21, -wallH + 26], [-6, -wallH + 34], [-8, 0]], shade(p.c, -18));
        glow(ctx, 6, -26, 30, 'rgba(255,205,110,.45)');
        // conical striped roof
        var apexY = -th, eaveY = -wallH - 4;
        for (var ri = 0; ri < 10; ri++) {
          var rx0 = -hw2 - 12 + ri * (tw + 24) / 10;
          var rx1 = -hw2 - 12 + (ri + 1) * (tw + 24) / 10;
          poly(ctx, [[0, apexY], [rx1, eaveY], [rx0, eaveY]], ri % 2 ? p.c2 : p.c);
          stroke(ctx, 1.2);
        }
        // scalloped valance
        for (var vi = 0; vi < 10; vi++) {
          var vx = -hw2 - 12 + (vi + .5) * (tw + 24) / 10;
          ctx.beginPath(); ctx.arc(vx, eaveY, (tw + 24) / 20, 0, Math.PI);
          ctx.fillStyle = vi % 2 ? p.c : p.c2; ctx.fill(); stroke(ctx, 1.1);
        }
        // flag
        ctx.strokeStyle = '#e8e3f5'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(0, apexY); ctx.lineTo(0, apexY - 26); ctx.stroke();
        var fw = Math.sin(t * 4.4) * 2.6;
        poly(ctx, [[0, apexY - 26], [27, apexY - 20 + fw], [0, apexY - 13]], p.c3);
        stroke(ctx, 1.5);
        break;
      }
      case 'wheel': {
        var cy = -162, R = 124;
        shadow(ctx, 0, 0, 86);
        // A-frame legs
        ctx.strokeStyle = '#8d94b8'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, cy); ctx.lineTo(-64, -4);
        ctx.moveTo(0, cy); ctx.lineTo(64, -4);
        ctx.moveTo(-42, -58); ctx.lineTo(42, -58);
        ctx.stroke();
        rr(ctx, -76, -10, 152, 10, 4, '#4a4a6e'); stroke(ctx, 1.6);
        // spokes + rims
        ctx.strokeStyle = p.c; ctx.lineWidth = 3;
        for (var spi = 0; spi < 8; spi++) {
          var sa = spi * Math.PI / 4 + Math.PI / 8;
          ctx.beginPath(); ctx.moveTo(0, cy);
          ctx.lineTo(Math.cos(sa) * R, cy + Math.sin(sa) * R); ctx.stroke();
        }
        ctx.lineWidth = 4.4;
        ctx.beginPath(); ctx.arc(0, cy, R, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(232,227,245,.65)';
        ctx.beginPath(); ctx.arc(0, cy, R - 15, 0, Math.PI * 2); ctx.stroke();
        // rim bulbs
        for (var bu = 0; bu < 24; bu++) {
          var ba = bu * Math.PI / 12;
          var bx2 = Math.cos(ba) * R, by2 = cy + Math.sin(ba) * R;
          var on = Math.sin(t * 3 + bu * 1.7) > -0.2;
          if (on) glow(ctx, bx2, by2, 11, 'rgba(255,217,138,.6)');
          circ(ctx, bx2, by2, 3, on ? '#ffd98a' : '#8d94b8');
        }
        // cabins; the top one wears p.c2 (a difference can repaint it)
        var cabinCols = ['#f2b33d', '#8e5ea2', '#2a9d8f', '#e58ca6',
                         '#3d6fb8', '#e97b2e', '#7fb069'];
        for (var ci = 0; ci < 8; ci++) {
          var ca = -Math.PI / 2 + ci * Math.PI / 4;
          var cx2 = Math.cos(ca) * R, cy2 = cy + Math.sin(ca) * R;
          ctx.strokeStyle = '#c9cfe8'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(cx2, cy2); ctx.lineTo(cx2, cy2 + 12); ctx.stroke();
          var col = ci === 0 ? p.c2 : cabinCols[ci - 1];
          rr(ctx, cx2 - 16, cy2 + 12, 32, 26, 7, col); stroke(ctx, 1.8);
          poly(ctx, [[cx2 - 18, cy2 + 14], [cx2, cy2 + 4], [cx2 + 18, cy2 + 14]],
            shade(col, -30));
          stroke(ctx, 1.4);
          rr(ctx, cx2 - 10, cy2 + 19, 20, 12, 3, '#ffe9a8'); stroke(ctx, 1.3);
        }
        circ(ctx, 0, cy, 13, '#c8873a'); stroke(ctx, 2);
        circ(ctx, 0, cy, 5.5, '#ffe9a8');
        break;
      }
      case 'pumpkin': {
        shadow(ctx, 0, 0, 20);
        ell(ctx, 0, -14, 21, 15, p.c); stroke(ctx, 1.8);
        ctx.strokeStyle = shade(p.c, -44); ctx.lineWidth = 2;
        [-12, -5, 5, 12].forEach(function (dx) {
          ctx.beginPath();
          ctx.ellipse(dx * .55, -14, Math.abs(dx) * .72 + 3, 14, 0, -Math.PI / 2, Math.PI / 2, dx < 0);
          ctx.stroke();
        });
        poly(ctx, [[-3, -27], [3, -27], [5, -36], [-1, -37]], '#4f7d46'); stroke(ctx, 1.4);
        ell(ctx, -8, -20, 6, 4, 'rgba(255,255,255,.35)');
        break;
      }
      case 'flowers': {
        for (var fi2 = 0; fi2 < 9; fi2++) {
          var fx3 = -30 + fi2 * 7.5 + L.hash(fi2, x | 0, 71) * 5;
          var fh = 12 + L.hash(fi2, x | 0, 73) * 10;
          ctx.strokeStyle = '#4f7d46'; ctx.lineWidth = 2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(fx3, 0);
          ctx.quadraticCurveTo(fx3 + 2, -fh / 2, fx3, -fh); ctx.stroke();
          circ(ctx, fx3, -fh - 3, 4.4, fi2 % 2 ? p.c : p.c2); stroke(ctx, 1.1);
          circ(ctx, fx3, -fh - 3, 1.8, '#fff3d6');
        }
        break;
      }
    }
    ctx.restore();
  }

  // ---------- sound (synthesised, no assets) ----------
  var audio = null, muted = false;
  function tone(freq, at, dur, type, vol) {
    if (!audio || muted) return;
    var o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    var t0 = audio.currentTime + at;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol || .16, t0 + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(audio.destination);
    o.start(t0); o.stop(t0 + dur + .05);
  }
  function ensureAudio() {
    if (!audio) {
      try { audio = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (e) { audio = null; }
    }
    if (audio && audio.state === 'suspended') audio.resume();
  }
  var sfx = {
    find: function (n) {
      var base = 523 * Math.pow(2, Math.min(n, 11) / 12);
      tone(base, 0, .34, 'sine', .18); tone(base * 1.5, .07, .4, 'sine', .15);
      tone(base * 2, .14, .46, 'triangle', .1);
    },
    wrong: function () { tone(138, 0, .22, 'sawtooth', .07); tone(104, .02, .26, 'sawtooth', .06); },
    hint: function () { [880, 1174, 1568].forEach(function (f, i) { tone(f, i * .07, .3, 'sine', .09); }); },
    win: function () {
      [523, 659, 784, 1046, 784, 1046].forEach(function (f, i) {
        tone(f, i * .12, .5, 'triangle', .16);
      });
    },
    click: function () { tone(660, 0, .07, 'triangle', .06); },
  };

  // ---------- game state ----------
  var state = null;
  var completed = {};   // levelIdx -> {score, grade}
  var overlayMode = null; // 'title' | 'win' | null

  function newLevel(idx) {
    var level = L.LEVELS[idx];
    state = {
      idx: idx, level: level,
      left: level.props, right: L.rightProps(level),
      found: new Set(), mistakes: 0,
      hintsLeft: level.hints, hintsUsed: 0,
      elapsed: 0, running: false, won: false,
      hintDiff: null, hintUntil: 0,
      wrongMarks: [], pops: {}, shake: [0, 0], confetti: [],
      cross: { panel: 1, x: 310, y: 248, show: false },
      winAt: 0, final: null,
    };
    overlayMode = null;
    $('overlay').className = '';
    setMessage(level.blurb);
    syncHud();
  }

  function liveScore() {
    return Math.max(0, state.found.size * L.SCORE.find +
      state.mistakes * L.SCORE.mistake + state.hintsUsed * L.SCORE.hint);
  }
  function setMessage(html) { $('message').innerHTML = html; }

  function syncHud() {
    var level = state.level, total = level.diffs.length, found = state.found.size;
    var remain = total - found;
    $('counterBig').innerHTML = '<b>' + found + ' of ' + total + ' found</b> — ' +
      '<span class="remain">' + remain + (remain === 1 ? ' remains' : ' remain') + '</span>';
    $('counterSub').textContent = 'Level ' + (state.idx + 1) + ' · ' + level.name +
      ' · par ' + L.fmtTime(level.par);
    $('labelL').textContent = level.name;
    $('labelR').textContent = remain + ' difference' + (remain === 1 ? '' : 's') + ' to spot';
    $('timer').textContent = L.fmtTime(state.elapsed);
    $('score').textContent = state.final ? state.final.score : liveScore();
    $('mistakes').textContent = state.mistakes;
    $('mistakeStat').className = 'stat' + (state.mistakes >= 4 ? ' warn' : '');
    $('hintsLeft').textContent = state.hintsLeft;
    $('hintBtn').disabled = state.hintsLeft <= 0 || state.won || !!overlayMode;
    $('muteBtn').innerHTML = (muted ? 'Muted ' : 'Sound ') + '<span class="key">M</span>';
    var pips = $('pips'); pips.innerHTML = '';
    level.diffs.forEach(function (d) {
      var pip = document.createElement('div');
      pip.className = 'pip' + (state.found.has(d.id) ? ' found' : '');
      pip.title = state.found.has(d.id) ? d.label : 'not found yet';
      pips.appendChild(pip);
    });
    var lv = $('levels'); lv.innerHTML = '';
    L.LEVELS.forEach(function (lvDef, i) {
      var b = document.createElement('button');
      b.className = i === state.idx ? 'on' : '';
      b.innerHTML = (i + 1) + '. ' + lvDef.name +
        (completed[i] ? ' <span class="done">✓ ' + completed[i].grade + '</span>' : '');
      b.onclick = function () { ensureAudio(); sfx.click(); newLevel(i); state.running = true; };
      lv.appendChild(b);
    });
    frames.forEach(function (f, i) {
      f.className = 'frame' + (state.cross.show && state.cross.panel === i ? ' active' : '');
    });
  }

  function regionName(x, y) {
    var vert = y < 165 ? 'top' : y > 345 ? 'bottom' : 'middle';
    var horiz = x < 205 ? 'left' : x > 415 ? 'right' : 'centre';
    return vert === 'middle' && horiz === 'centre' ? 'centre of the picture'
      : vert + '-' + horiz;
  }

  function mark(panel, x, y, now) {
    if (overlayMode || state.won) return;
    ensureAudio();
    state.running = true;
    var level = state.level;
    var any = L.hitTest(level, x, y, []);
    if (any && state.found.has(any.id)) {
      setMessage('Already found: <b>' + any.label + '</b>. ' +
        (level.diffs.length - state.found.size) + ' to go.');
      sfx.click();
      return;
    }
    var diff = L.hitTest(level, x, y, state.found);
    if (diff) {
      state.found.add(diff.id);
      state.pops[diff.id] = now;
      if (state.hintDiff && state.hintDiff.id === diff.id) state.hintDiff = null;
      sfx.find(state.found.size);
      var remain = level.diffs.length - state.found.size;
      setMessage('<b>Found!</b> ' + diff.label + '. ' +
        (remain ? remain + ' remain' + (remain === 1 ? 's' : '') + '.' : 'That was the last one!'));
      if (remain === 0) winLevel(now);
    } else {
      state.mistakes++;
      state.elapsed += L.SCORE.mistakeSeconds;
      state.wrongMarks.push({ panel: panel, x: x, y: y, at: now });
      state.shake[panel] = now;
      sfx.wrong();
      setMessage('<span class="bad">Not there.</span> +' + L.SCORE.mistakeSeconds +
        's and ' + L.SCORE.mistake + ' points. Look again…');
    }
    syncHud();
  }

  function useHint(now, forced) {
    if (overlayMode || state.won || state.hintsLeft <= 0) return;
    ensureAudio();
    var unfound = state.level.diffs.filter(function (d) { return !state.found.has(d.id); });
    if (!unfound.length) return;
    var diff = forced || unfound[Math.floor(Math.random() * unfound.length)];
    state.hintsLeft--; state.hintsUsed++;
    state.hintDiff = diff;
    state.hintUntil = now + 2.8;
    state.running = true;
    sfx.hint();
    setMessage('Hint: something changed in the <b>' + regionName(diff.at[0], diff.at[1]) +
      '</b> — watch the pulsing ring.');
    syncHud();
  }

  function winLevel(now) {
    state.won = true;
    state.running = false;
    state.winAt = now;
    state.final = L.finalScore(state.level, state.found.size, state.mistakes,
      state.hintsUsed, state.elapsed);
    state.grade = L.gradeFor(state.level, state.final.score, state.mistakes);
    completed[state.idx] = { score: state.final.score, grade: state.grade };
    var rng = L.makeRng(seed + state.idx * 31);
    for (var i = 0; i < 130; i++) {
      state.confetti.push({
        panel: i % 2, x: rng() * L.W, y: -20 - rng() * 160,
        vx: (rng() - .5) * 26, vy: 46 + rng() * 66,
        rot: rng() * Math.PI, vr: (rng() - .5) * 5,
        c: ['#f2b33d', '#8fe3a8', '#e58ca6', '#7fd4c1', '#f6ead2'][i % 5],
        born: now,
      });
    }
    sfx.win();
    setTimeout(function () { if (state.won) showWin(); }, shot ? 0 : 1100);
  }

  function showWin() {
    overlayMode = 'win';
    var level = state.level;
    var last = state.idx === L.LEVELS.length - 1;
    var allDone = L.LEVELS.every(function (_, i) { return completed[i]; });
    var total = Object.keys(completed).reduce(function (a, k) { return a + completed[k].score; }, 0);
    $('overlayCard').innerHTML =
      '<div class="kicker">' + (allDone && last ? 'Campaign complete' : 'Level complete') + '</div>' +
      '<h2>' + level.name + '</h2>' +
      '<div class="grade">' + state.grade + '</div>' +
      '<p>All ' + level.diffs.length + ' differences spotted.</p>' +
      '<table>' +
      '<tr><td>Time</td><td>' + L.fmtTime(state.elapsed) + ' (par ' + L.fmtTime(level.par) + ')</td></tr>' +
      '<tr><td>Mistakes</td><td>' + state.mistakes + '</td></tr>' +
      '<tr><td>Hints used</td><td>' + state.hintsUsed + '</td></tr>' +
      '<tr><td>Time bonus</td><td>+' + state.final.bonus + '</td></tr>' +
      '<tr><td>Score</td><td>' + state.final.score + '</td></tr>' +
      (allDone ? '<tr><td>Campaign total</td><td>' + total + '</td></tr>' : '') +
      '</table>' +
      '<div class="row">' +
      (last
        ? '<button class="big" id="againBtn">Play again</button>'
        : '<button class="big" id="nextBtn">Next: ' + L.LEVELS[state.idx + 1].name + ' →</button>') +
      '<button id="replayBtn">Replay level</button></div>';
    $('overlay').className = 'show';
    var next = $('nextBtn'), again = $('againBtn');
    if (next) next.onclick = function () { sfx.click(); newLevel(state.idx + 1); state.running = true; };
    if (again) again.onclick = function () { sfx.click(); completed = {}; newLevel(0); state.running = true; };
    $('replayBtn').onclick = function () { sfx.click(); newLevel(state.idx); state.running = true; };
    syncHud();
  }

  function showTitle() {
    overlayMode = 'title';
    $('overlayCard').innerHTML =
      '<div class="kicker">A spot-the-difference game</div>' +
      '<h2>Twinlight Harbor</h2>' +
      '<p>Two pictures, painted twice — but the copyist changed a few things.<br>' +
      'Find every difference before the light goes.</p>' +
      '<div class="howto">' +
      '<b>Click</b> either picture where they differ — or steer the crosshair with the ' +
      '<b>arrow keys</b> and press <b>Enter</b>.<br>' +
      'A wrong guess costs <b>+5 seconds</b>. <b>H</b> spends one of 3 hints, ' +
      '<b>R</b> restarts, <b>M</b> mutes.<br>' +
      'Three scenes: the harbor at dusk, the lantern market, the starlit fair — ' +
      '7, 9, then 11 differences.</div>' +
      '<div class="row"><button class="big" id="startBtn">Start spotting</button></div>';
    $('overlay').className = 'show';
    $('startBtn').onclick = startFromTitle;
    syncHud();
  }
  function startFromTitle() {
    ensureAudio(); sfx.click();
    overlayMode = null;
    $('overlay').className = '';
    state.running = true;
    syncHud();
  }

  // ---------- drawing a picture ----------
  function drawPicture(ctx, props, panel, t, now) {
    ctx.save();
    var shakeAge = now - state.shake[panel];
    if (state.shake[panel] && shakeAge < .45) {
      ctx.translate(Math.sin(shakeAge * 55) * 6 * (1 - shakeAge / .45), 0);
    }
    drawBg(ctx, state.level, t);
    props.slice().sort(function (a, b) { return a.y - b.y; })
      .forEach(function (p) { drawProp(ctx, p, t); });

    // found rings on both pictures
    state.level.diffs.forEach(function (d) {
      if (!state.found.has(d.id)) return;
      var c = panel === 0 ? d.at : d.atR;
      var age = state.pops[d.id] ? now - state.pops[d.id] : 9;
      var pop = age < .45 ? 1 + Math.sin(age / .45 * Math.PI) * .28 : 1;
      var r = d.r * .82 * pop;
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(20,40,26,.55)'; ctx.lineWidth = 7; ctx.stroke();
      ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2);
      ctx.strokeStyle = '#8fe3a8'; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(c[0], c[1], r - 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,246,223,.85)'; ctx.lineWidth = 1.6; ctx.stroke();
      // check badge
      var bx = c[0] + r * .72, by = c[1] - r * .72;
      circ(ctx, bx, by, 10.5, '#2e8b57'); stroke(ctx, 2);
      ctx.strokeStyle = '#fff6df'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx - 4.6, by + .4); ctx.lineTo(bx - 1.2, by + 4);
      ctx.lineTo(bx + 5, by - 4.2); ctx.stroke();
    });

    // hint pulse
    if (state.hintDiff && now < state.hintUntil) {
      var hd = state.hintDiff;
      var hc = panel === 0 ? hd.at : hd.atR;
      var phase = (now * 1.6) % 1;
      [0, .5].forEach(function (off) {
        var ph = (phase + off) % 1;
        ctx.beginPath();
        ctx.arc(hc[0], hc[1], hd.r * (.55 + ph * .75), 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(127,212,225,' + (0.95 * (1 - ph)) + ')';
        ctx.lineWidth = 5.5; ctx.stroke();
      });
      ctx.beginPath(); ctx.arc(hc[0], hc[1], hd.r * .8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(10,30,40,.55)'; ctx.lineWidth = 6;
      ctx.setLineDash([8, 6]); ctx.stroke();
      ctx.beginPath(); ctx.arc(hc[0], hc[1], hd.r * .8, 0, Math.PI * 2);
      ctx.strokeStyle = '#b8f0ff'; ctx.lineWidth = 3.4;
      ctx.setLineDash([7, 6]); ctx.stroke(); ctx.setLineDash([]);
    }

    // wrong-click X marks
    state.wrongMarks = state.wrongMarks.filter(function (m) { return now - m.at < .9; });
    state.wrongMarks.forEach(function (m) {
      if (m.panel !== panel) return;
      var age = now - m.at, a = 1 - age / .9, rr2 = 13 + age * 8;
      ctx.strokeStyle = 'rgba(255,90,70,' + a + ')'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x - rr2, m.y - rr2); ctx.lineTo(m.x + rr2, m.y + rr2);
      ctx.moveTo(m.x + rr2, m.y - rr2); ctx.lineTo(m.x - rr2, m.y + rr2);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(m.x, m.y, rr2 + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,90,70,' + a * .6 + ')'; ctx.lineWidth = 2.4; ctx.stroke();
    });

    // confetti on a win
    state.confetti.forEach(function (cf) {
      if (cf.panel !== panel) return;
      var age = now - cf.born;
      var cx = cf.x + cf.vx * age, cy = cf.y + cf.vy * age + 26 * age * age;
      if (cy > L.H + 16) return;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(cf.rot + cf.vr * age);
      ctx.fillStyle = cf.c; ctx.fillRect(-4.5, -2.6, 9, 5.2);
      ctx.restore();
    });

    // keyboard / mouse crosshair, mirrored faintly on the other picture
    if (state.cross.show && !overlayMode) {
      var mine = state.cross.panel === panel;
      var cx3 = state.cross.x, cy3 = state.cross.y;
      ctx.strokeStyle = mine ? 'rgba(255,217,138,.95)' : 'rgba(255,217,138,.38)';
      ctx.lineWidth = mine ? 2.6 : 1.8;
      ctx.beginPath(); ctx.arc(cx3, cy3, 17, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      [[0, -26, 0, -10], [0, 10, 0, 26], [-26, 0, -10, 0], [10, 0, 26, 0]]
        .forEach(function (ln) {
          ctx.moveTo(cx3 + ln[0], cy3 + ln[1]); ctx.lineTo(cx3 + ln[2], cy3 + ln[3]);
        });
      ctx.stroke();
      circ(ctx, cx3, cy3, 2.4, mine ? '#ffd98a' : 'rgba(255,217,138,.5)');
    }
    ctx.restore();
  }

  // ---------- input ----------
  var nowSec = 0;
  function canvasPos(ev, canvas) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * L.W / rect.width,
      y: (ev.clientY - rect.top) * L.H / rect.height,
    };
  }
  canvases.forEach(function (canvas, panel) {
    canvas.addEventListener('click', function (ev) {
      var p = canvasPos(ev, canvas);
      state.cross = { panel: panel, x: p.x, y: p.y, show: true };
      mark(panel, p.x, p.y, nowSec);
    });
    canvas.addEventListener('mousemove', function (ev) {
      var p = canvasPos(ev, canvas);
      state.cross = { panel: panel, x: p.x, y: p.y, show: true };
      syncHud();
    });
    canvas.addEventListener('mouseleave', function () {
      if (state.cross.panel === panel) { state.cross.show = false; syncHud(); }
    });
  });
  $('hintBtn').onclick = function () { useHint(nowSec); };
  $('restartBtn').onclick = function () {
    ensureAudio(); sfx.click();
    var idx = state.idx; newLevel(idx); state.running = true;
  };
  $('muteBtn').onclick = function () {
    ensureAudio(); muted = !muted; syncHud();
    if (!muted) sfx.click();
  };

  document.addEventListener('keydown', function (ev) {
    var key = ev.key;
    if (overlayMode === 'title') {
      if (key === 'Enter' || key === ' ') { ev.preventDefault(); startFromTitle(); }
      return;
    }
    if (overlayMode === 'win') {
      if (key === 'n' || key === 'N' || key === 'Enter') {
        ev.preventDefault();
        if (state.idx < L.LEVELS.length - 1) { newLevel(state.idx + 1); state.running = true; }
        else { completed = {}; newLevel(0); state.running = true; }
      } else if (key === 'r' || key === 'R') {
        newLevel(state.idx); state.running = true;
      }
      return;
    }
    var step = ev.shiftKey ? 26 : 9;
    var moved = true;
    if (key === 'ArrowLeft') state.cross.x -= step;
    else if (key === 'ArrowRight') state.cross.x += step;
    else if (key === 'ArrowUp') state.cross.y -= step;
    else if (key === 'ArrowDown') state.cross.y += step;
    else moved = false;
    if (moved) {
      ev.preventDefault();
      state.cross.show = true;
      state.cross.x = Math.max(6, Math.min(L.W - 6, state.cross.x));
      state.cross.y = Math.max(6, Math.min(L.H - 6, state.cross.y));
      syncHud();
      return;
    }
    if (key === 'Tab') {
      ev.preventDefault();
      state.cross.panel = 1 - state.cross.panel;
      state.cross.show = true;
      syncHud();
    } else if (key === 'Enter' || key === ' ') {
      ev.preventDefault();
      state.cross.show = true;
      mark(state.cross.panel, state.cross.x, state.cross.y, nowSec);
    } else if (key === 'h' || key === 'H') useHint(nowSec);
    else if (key === 'm' || key === 'M') { ensureAudio(); muted = !muted; syncHud(); }
    else if (key === 'r' || key === 'R') { newLevel(state.idx); state.running = true; }
    else if (key >= '1' && key <= '3') { newLevel(+key - 1); state.running = true; }
  });

  // ---------- staged screenshots (?shot=1..4, deterministic) ----------
  function stageShot(n) {
    var plan = {
      1: { level: 0, found: ['beam', 'sail', 'windows'], elapsed: 64, mistakes: 1,
           hintsUsed: 0, cross: { panel: 1, x: 248, y: 420, show: true },
           msg: '<b>Found!</b> Two windows went dark. 4 remain.' },
      2: { level: 1, found: ['awning', 'fruit', 'bunting', 'lamp'], elapsed: 118,
           mistakes: 2, hintsUsed: 1, cross: { panel: 0, x: 318, y: 420, show: true },
           msg: '<b>Found!</b> The bunting changed colours. 5 remain.' },
      3: { level: 2, found: ['cabin', 'moon', 'tent', 'lights', 'awningL'], elapsed: 164,
           mistakes: 1, hintsUsed: 2, hint: 'treeLights',
           cross: { panel: 1, x: 452, y: 396, show: true },
           msg: 'Hint: something changed in the <b>middle-centre</b> — watch the pulsing ring.' },
      4: { level: 1, found: 'all', elapsed: 142, mistakes: 2, hintsUsed: 1,
           cross: { panel: 1, x: 310, y: 248, show: false },
           msg: '<b>Found!</b> A balloon tied itself to the bench. That was the last one!' },
    }[n];
    if (!plan) return false;
    newLevel(plan.level);
    state.elapsed = plan.elapsed;
    state.mistakes = plan.mistakes;
    state.hintsUsed = plan.hintsUsed;
    state.hintsLeft = state.level.hints - plan.hintsUsed;
    var ids = plan.found === 'all'
      ? state.level.diffs.map(function (d) { return d.id; }) : plan.found;
    ids.forEach(function (id) { state.found.add(id); });
    state.cross = plan.cross;
    if (plan.hint) {
      state.hintDiff = state.level.diffs.find(function (d) { return d.id === plan.hint; });
      state.hintUntil = 1e9;
    }
    setMessage(plan.msg);
    if (plan.found === 'all') {
      state.won = true;
      state.final = L.finalScore(state.level, state.found.size, state.mistakes,
        state.hintsUsed, state.elapsed);
      state.grade = L.gradeFor(state.level, state.final.score, state.mistakes);
      completed[state.idx] = { score: state.final.score, grade: state.grade };
      completed[0] = { score: 812, grade: 'A' };
      showWin();
    }
    syncHud();
    if (plan.found !== 'all') setMessage(plan.msg);
    return true;
  }

  // ---------- main loop ----------
  var startLevel = Math.min(2, Math.max(0, (parseInt(params.get('level') || '1', 10) || 1) - 1));
  newLevel(startLevel);
  if (shot) stageShot(shot);
  else showTitle();

  var lastTs = null;
  function frame(ts) {
    var dt = lastTs === null ? 0 : Math.min(.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (shot) {
      nowSec = 2.4; // frozen animation phase: identical render every run
    } else {
      nowSec += dt;
      if (state.running && !state.won && !overlayMode) {
        state.elapsed += dt;
        $('timer').textContent = L.fmtTime(state.elapsed);
      }
    }
    drawPicture(ctxs[0], state.left, 0, nowSec, nowSec);
    drawPicture(ctxs[1], state.right, 1, nowSec, nowSec);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
