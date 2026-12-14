// Twinlight Harbor — pure spot-the-difference logic. No DOM, no rendering:
// the same file is loaded by the browser (window.SpotLogic) and by Node
// tests (module.exports), so every difference the screenshots show is
// unit-tested.
//
// Each scene is a hand-placed list of props (houses, boats, lamps, cats…)
// drawn twice, side by side. The right-hand picture is the same prop list
// with the level's differences applied: a prop removed, recoloured, moved,
// flipped, lit/unlit, or a new prop added. A difference carries a hit
// circle (two centres when the prop moved, one per picture) and a label
// revealed when found. Layouts are fixed and deterministic; the seed only
// jitters decoration (stars, wavelets) in the renderer.

(function (root) {
  'use strict';

  var W = 620, H = 496; // one picture, in scene units

  // --- deterministic RNG (mulberry32) -----------------------------------
  function makeRng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Stable hash for procedural decoration (stars, waves, cobbles).
  function hash(x, y, salt) {
    var h = (x * 374761393 + y * 668265263 + (salt || 0) * 974634211) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // Prop anchor: x,y is the base centre for ground props, the centre for
  // sky props. s = scale, c/c2/c3 = colours, n = a count or on/off flag.
  function P(id, kind, x, y, o) {
    var p = { id: id, kind: kind, x: x, y: y, s: 1 };
    if (o) for (var k in o) p[k] = o[k];
    return p;
  }
  // Difference: patch is merged into the named prop in the right picture,
  // remove deletes it, add inserts a whole new prop. at = hit centre in
  // scene units; atR = the centre in the right picture when it differs
  // (a moved prop can be clicked in either place, in either picture).
  function D(id, label, at, r, o) {
    var d = { id: id, label: label, at: at, atR: at, r: r };
    if (o) for (var k in o) d[k] = o[k];
    return d;
  }

  var LEVELS = [
    {
      name: 'Harbor at Dusk', bg: 'harbor', par: 150, hints: 3,
      blurb: 'The ferry is late and the light is going. Seven things changed while you blinked.',
      props: [
        P('sun', 'sun', 302, 272, { s: 1.15, c: '#ffd98a' }),
        P('cloud1', 'cloud', 108, 66, { s: 1.15, c: '#d98aa8' }),
        P('cloud2', 'cloud', 468, 52, { s: 0.9, c: '#c9759b' }),
        P('cloud3', 'cloud', 332, 104, { s: 0.7, c: '#eda37e' }),
        P('bird1', 'bird', 182, 122, { s: 0.9, c: '#3a3550' }),
        P('bird2', 'bird', 234, 94, { s: 0.7, c: '#3a3550' }),
        P('bird3', 'bird', 428, 138, { s: 0.8, c: '#453d5e', flip: true }),
        P('house1', 'house', 78, 320, { w: 98, h: 106, c: '#f3e2c2', c2: '#c65b3f', c3: '#7a4a2b', n: 3 }),
        P('house2', 'house', 172, 328, { w: 78, h: 86, c: '#a8c3cf', c2: '#5d6e8c', c3: '#8c3b2e', n: 2 }),
        P('house3', 'house', 242, 334, { w: 60, h: 64, c: '#eec9a3', c2: '#8a5a44', c3: '#4f6b5a', n: 1 }),
        P('lighthouse', 'lighthouse', 552, 340, { c: '#d84f3d', n: 1 }),
        P('boatBig', 'boat', 330, 394, { s: 1.18, c: '#2e6f73', c2: '#f6ead2', c3: '#d84f3d' }),
        P('boatSmall', 'boat', 452, 364, { s: 0.72, c: '#b85c38', c2: '#fdf6e9', c3: '#f2b33d', flip: true }),
        P('boatTiny', 'boat', 408, 342, { s: 0.45, c: '#5d6e8c', c2: '#f3e2c2', c3: '#7fb069' }),
        P('buoy', 'buoy', 248, 424, { c: '#d84f3d' }),
        P('lampL', 'lamp', 58, 472, { n: 1 }),
        P('lampR', 'lamp', 562, 472, { n: 1 }),
        P('crate1', 'crate', 148, 474, { c: '#b07a45', c2: '#e4572e', n: 5 }),
        P('crate2', 'crate', 186, 474, { c: '#9c6b3d', c2: '#f2b33d', n: 4 }),
        P('crate3', 'crate', 167, 442, { c: '#bd8750', c2: '#7fb069', n: 4 }),
        P('barrel1', 'barrel', 468, 476, { c: '#8a5a44' }),
        P('barrel2', 'barrel', 502, 476, { c: '#7a4a2b' }),
        P('gull', 'bird', 516, 446, { s: 0.85, c: '#f4f1ea', n: 1 }),
        P('cat', 'cat', 302, 480, { c: '#3c3a4a' }),
        P('sign', 'sign', 400, 478, { c: '#7a4a2b', c2: '#f3e2c2' }),
        P('flowers', 'flowers', 96, 488, { c: '#e58ca6', c2: '#f2b33d' }),
      ],
      diffs: [
        D('beam', 'The lighthouse beam went out', [552, 168], 36,
          { prop: 'lighthouse', patch: { n: 0 } }),
        D('sail', 'The big sail turned teal', [330, 338], 40,
          { prop: 'boatBig', patch: { c2: '#2a9d8f' } }),
        D('cat', 'The dock cat slipped away', [302, 462], 30,
          { prop: 'cat', remove: true }),
        D('lamp', 'The right lamp is unlit', [562, 390], 32,
          { prop: 'lampR', patch: { n: 0 } }),
        D('windows', 'Two windows went dark', [78, 266], 38,
          { prop: 'house1', patch: { n: 1 } }),
        D('flag', 'The little flag turned purple', [438, 282], 30,
          { prop: 'boatSmall', patch: { c3: '#8e5ea2' } }),
        D('crate', 'An extra crate appeared', [240, 474], 32,
          { add: P('crateExtra', 'crate', 240, 474, { c: '#a8743f', c2: '#d84f3d', n: 5 }) }),
      ],
    },
    {
      name: 'Lantern Market', bg: 'market', par: 210, hints: 3,
      blurb: 'Market morning, nine small betrayals among the stalls.',
      props: [
        P('sun', 'sun', 542, 70, { s: 0.8, c: '#ffdf8e' }),
        P('cloud1', 'cloud', 118, 62, { s: 1.0, c: '#ffffff' }),
        P('cloud2', 'cloud', 338, 46, { s: 0.75, c: '#fdf6e9' }),
        P('bird1', 'bird', 210, 112, { s: 0.85, c: '#4a5a6a' }),
        P('bird2', 'bird', 466, 132, { s: 0.7, c: '#4a5a6a', flip: true }),
        P('bunting1', 'bunting', 28, 118, { w: 282, dy: -22, c: '#d84f3d', c2: '#f2b33d' }),
        P('bunting2', 'bunting', 310, 96, { w: 292, dy: 28, c: '#2a9d8f', c2: '#f6ead2' }),
        P('treeL', 'tree', 52, 344, { s: 1.15, c: '#5d8a4f', c2: '#f08c2e', n: 9 }),
        P('treeR', 'tree', 574, 348, { s: 1.05, c: '#4f7d46', c2: '#e4572e', n: 7 }),
        P('treeM', 'tree', 312, 336, { s: 0.8, c: '#6b9a58', c2: '#f2b33d', n: 6 }),
        P('stall1', 'stall', 142, 394, { w: 152, c: '#d84f3d', c2: '#e4572e', n: 0 }),
        P('stall2', 'stall', 332, 388, { w: 142, c: '#2a9d8f', c2: '#d9a05b', n: 1 }),
        P('stall3', 'stall', 492, 396, { w: 140, c: '#e9a13b', c2: '#e58ca6', n: 2 }),
        P('lamp1', 'lamp', 240, 406, { n: 1 }),
        P('lamp2', 'lamp', 420, 406, { n: 0 }),
        P('umbrella', 'umbrella', 92, 474, { c: '#d84f3d', c2: '#f6ead2' }),
        P('sign', 'sign', 162, 480, { c: '#7a4a2b', c2: '#fdf6e9' }),
        P('crateApples', 'crate', 234, 460, { c: '#b07a45', c2: '#d84f3d', n: 6 }),
        P('fountain', 'fountain', 318, 466, { s: 1.1, c: '#8fb8c9' }),
        P('crateOranges', 'crate', 414, 460, { c: '#9c6b3d', c2: '#f08c2e', n: 6 }),
        P('cat', 'cat', 464, 482, { c: '#c97b4a' }),
        P('bench', 'bench', 534, 478, { c: '#7a4a2b' }),
        P('flowers', 'flowers', 268, 490, { c: '#e58ca6', c2: '#8e5ea2' }),
        P('flowers2', 'flowers', 378, 492, { c: '#f2b33d', c2: '#d84f3d' }),
      ],
      diffs: [
        D('awning', 'The red awning turned blue', [142, 284], 40,
          { prop: 'stall1', patch: { c: '#3d6fb8' } }),
        D('bird', 'A gull drifted east', [210, 112], 30,
          { prop: 'bird1', patch: { x: 264, y: 86 }, atR: [264, 86] }),
        D('cat', 'The market cat is gone', [464, 464], 28,
          { prop: 'cat', remove: true }),
        D('fruit', 'Oranges became plums', [52, 258], 38,
          { prop: 'treeL', patch: { c2: '#7b4b94' } }),
        D('bunting', 'The bunting changed colours', [456, 120], 36,
          { prop: 'bunting2', patch: { c: '#d84f3d', c2: '#f2b33d' } }),
        D('sign', 'The signpost points the other way', [162, 440], 30,
          { prop: 'sign', patch: { flip: true } }),
        D('apples', 'The apple crate vanished', [234, 442], 30,
          { prop: 'crateApples', remove: true }),
        D('lamp', 'The left lamp went out', [240, 326], 30,
          { prop: 'lamp1', patch: { n: 0 } }),
        D('balloon', 'A balloon tied itself to the bench', [534, 394], 30,
          { add: P('balloonExtra', 'balloon', 534, 394, { c: '#8e5ea2' }) }),
      ],
    },
    {
      name: 'Starlit Fair', bg: 'fair', par: 270, hints: 3,
      blurb: 'Opening night. Eleven changes hide in the fairground glow.',
      props: [
        P('moon', 'moon', 548, 74, { s: 1.0, n: 0 }),
        P('cloud1', 'cloud', 138, 58, { s: 0.95, c: '#3d4470' }),
        P('cloud2', 'cloud', 362, 42, { s: 0.7, c: '#454e7d' }),
        P('lights1', 'lights', 296, 152, { w: 176, dy: -32, c: '#f2b33d', c2: '#e58ca6' }),
        P('lights2', 'lights', 472, 120, { w: 140, dy: 36, c: '#f2b33d', c2: '#7fd4c1' }),
        P('wheel', 'wheel', 190, 398, { c: '#e8e3f5', c2: '#d84f3d' }),
        P('tree', 'tree', 330, 390, { s: 0.95, c: '#2e4a3a', c2: '#ffd98a', n: 10 }),
        P('tent', 'tent', 478, 410, { w: 178, h: 152, c: '#d84f3d', c2: '#f6ead2', c3: '#f2b33d' }),
        P('balloons', 'balloons', 368, 300, { n: 3 }),
        P('stallL', 'stall', 96, 470, { w: 124, c: '#2a9d8f', c2: '#f2b33d', n: 1 }),
        P('stallR', 'stall', 518, 472, { w: 132, c: '#8e5ea2', c2: '#e58ca6', n: 2 }),
        P('lamp1', 'lamp', 178, 462, { n: 1 }),
        P('lamp2', 'lamp', 392, 462, { n: 1 }),
        P('crate1', 'crate', 218, 486, { c: '#9c6b3d', c2: '#e4572e', n: 5 }),
        P('cat', 'cat', 254, 488, { c: '#e8e3f5' }),
        P('bench', 'bench', 342, 490, { c: '#5d4030' }),
        P('sign', 'sign', 442, 488, { c: '#5d4030', c2: '#ffd98a' }),
        P('balloon1', 'balloon', 452, 396, { s: 0.85, c: '#e4572e' }),
        P('flowers', 'flowers', 292, 492, { c: '#e58ca6', c2: '#ffd98a' }),
      ],
      diffs: [
        D('cabin', 'The top cabin turned teal', [190, 112], 32,
          { prop: 'wheel', patch: { c2: '#2a9d8f' } }),
        D('moon', 'The moon filled in', [548, 74], 34,
          { prop: 'moon', patch: { n: 1 } }),
        D('tent', 'The big top turned green', [478, 336], 42,
          { prop: 'tent', patch: { c: '#3f7d4e' } }),
        D('balloons', 'One balloon floated off', [368, 282], 34,
          { prop: 'balloons', patch: { n: 2 } }),
        D('lights', 'The string lights turned rose', [542, 144], 32,
          { prop: 'lights2', patch: { c: '#e58ca6', c2: '#d84f3d' } }),
        D('awningR', 'The prize stall turned orange', [518, 374], 34,
          { prop: 'stallR', patch: { c: '#e97b2e' } }),
        D('cat', 'The fair cat moved along', [254, 470], 28,
          { prop: 'cat', patch: { x: 298 }, atR: [298, 470] }),
        D('lamp', 'The right lamp went out', [392, 382], 28,
          { prop: 'lamp2', patch: { n: 0 } }),
        D('pumpkin', 'A pumpkin appeared', [50, 488], 26,
          { add: P('pumpkinExtra', 'pumpkin', 50, 490, { c: '#e97b2e' }) }),
        D('treeLights', 'The tree lights went dark', [330, 316], 36,
          { prop: 'tree', patch: { n: 0 } }),
        D('awningL', 'The snack stall turned pink', [96, 376], 34,
          { prop: 'stallL', patch: { c: '#e58ca6' } }),
      ],
    },
  ];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // The right-hand picture's prop list: originals with every diff applied.
  function rightProps(level) {
    var props = level.props.map(clone);
    level.diffs.forEach(function (d) {
      if (d.add) { props.push(clone(d.add)); return; }
      var i = props.findIndex(function (p) { return p.id === d.prop; });
      if (i < 0) return;
      if (d.remove) props.splice(i, 1);
      else if (d.patch) for (var k in d.patch) props[i][k] = d.patch[k];
    });
    return props;
  }

  // Nearest unfound difference whose hit circle (either centre) contains
  // the point, or null. found is a Set or array of diff ids.
  function hitTest(level, x, y, found) {
    var has = found && found.has ? function (id) { return found.has(id); }
      : function (id) { return (found || []).indexOf(id) >= 0; };
    var best = null, bestD = Infinity;
    level.diffs.forEach(function (d) {
      if (has(d.id)) return;
      [d.at, d.atR].forEach(function (c) {
        var dist = Math.hypot(x - c[0], y - c[1]);
        if (dist <= d.r && dist < bestD) { best = d; bestD = dist; }
      });
    });
    return best;
  }

  // Scoring: 100 a find, -25 a mistake (and +5s on the clock), -50 a
  // hint, plus a par-time bonus at the end. Grade from score vs. par.
  var SCORE = { find: 100, mistake: -25, hint: -50, mistakeSeconds: 5 };
  function finalScore(level, foundCount, mistakes, hintsUsed, seconds) {
    var bonus = Math.max(0, Math.round((level.par - seconds) * 2));
    var score = foundCount * SCORE.find + mistakes * SCORE.mistake +
      hintsUsed * SCORE.hint + bonus;
    return { score: Math.max(0, score), bonus: bonus };
  }
  function gradeFor(level, score, mistakes) {
    var par = level.diffs.length * SCORE.find + level.par; // brisk, clean run
    var ratio = score / par;
    if (ratio >= 0.95 && mistakes <= 1) return 'S';
    if (ratio >= 0.8) return 'A';
    if (ratio >= 0.62) return 'B';
    if (ratio >= 0.45) return 'C';
    return 'D';
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }

  var api = {
    W: W, H: H, LEVELS: LEVELS, SCORE: SCORE,
    makeRng: makeRng, hash: hash, rightProps: rightProps,
    hitTest: hitTest, finalScore: finalScore, gradeFor: gradeFor,
    fmtTime: fmtTime,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpotLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
