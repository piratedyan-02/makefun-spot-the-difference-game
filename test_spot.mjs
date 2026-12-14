// Twinlight Harbor logic tests (Node, stdlib only): node test_spot.mjs
// Exercises the exact rules the browser game uses, via game/src/logic.js:
// scene/difference well-formedness, right-picture construction, hit
// testing (including moved props and already-found exclusion), scoring.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('./game/src/logic.js');

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log('ok   ' + name); }
  else { failed++; console.log('FAIL ' + name); }
}

// Scenes are well-formed: rising difference counts, props/diffs in bounds,
// every diff targets a real prop (or adds one), ids unique.
check('three levels', L.LEVELS.length === 3);
check('difference counts rise 7/9/11',
  L.LEVELS.map(l => l.diffs.length).join('/') === '7/9/11');
for (const [i, level] of L.LEVELS.entries()) {
  const ids = new Set(level.props.map(p => p.id));
  check(`level ${i + 1} prop ids unique`, ids.size === level.props.length);
  check(`level ${i + 1} diff ids unique`,
    new Set(level.diffs.map(d => d.id)).size === level.diffs.length);
  check(`level ${i + 1} props in bounds`, level.props.every(p =>
    p.x >= -40 && p.x <= L.W + 40 && p.y >= -20 && p.y <= L.H + 10));
  check(`level ${i + 1} diffs target real props or add one`, level.diffs.every(d =>
    d.add ? !ids.has(d.add.id) : ids.has(d.prop)));
  check(`level ${i + 1} hit circles in bounds`, level.diffs.every(d =>
    [d.at, d.atR].every(c => c[0] >= 0 && c[0] <= L.W && c[1] >= 0 && c[1] <= L.H) &&
    d.r >= 24 && d.r <= 46));
  // Centres far enough apart that a click is rarely ambiguous.
  let minGap = Infinity;
  for (let a = 0; a < level.diffs.length; a++)
    for (let b = a + 1; b < level.diffs.length; b++) {
      const d = Math.hypot(level.diffs[a].at[0] - level.diffs[b].at[0],
        level.diffs[a].at[1] - level.diffs[b].at[1]);
      minGap = Math.min(minGap, d - level.diffs[a].r - level.diffs[b].r);
    }
  check(`level ${i + 1} hit circles barely overlap (gap ${Math.round(minGap)})`, minGap > -26);
}

// The right picture really differs: removed props gone, patches applied,
// added props present, untouched props identical, originals unmutated.
for (const [i, level] of L.LEVELS.entries()) {
  const before = JSON.stringify(level.props);
  const right = L.rightProps(level);
  check(`level ${i + 1} originals unmutated`, JSON.stringify(level.props) === before);
  const byId = Object.fromEntries(right.map(p => [p.id, p]));
  let ok = true;
  for (const d of level.diffs) {
    if (d.remove && byId[d.prop]) ok = false;
    if (d.add && !byId[d.add.id]) ok = false;
    if (d.patch) for (const k in d.patch)
      if (JSON.stringify(byId[d.prop][k]) !== JSON.stringify(d.patch[k])) ok = false;
  }
  check(`level ${i + 1} right picture applies every diff`, ok);
  const removed = level.diffs.filter(d => d.remove).length;
  const added = level.diffs.filter(d => d.add).length;
  check(`level ${i + 1} prop count shifts by adds-removes`,
    right.length === level.props.length - removed + added);
  // Each diff must change something visible vs. the original prop.
  const orig = Object.fromEntries(level.props.map(p => [p.id, p]));
  check(`level ${i + 1} every patch changes its prop`, level.diffs.every(d =>
    !d.patch || Object.keys(d.patch).some(k =>
      JSON.stringify(orig[d.prop][k]) !== JSON.stringify(d.patch[k]))));
}

// Hit testing: centre hits, edge misses, found exclusion, moved props
// clickable at either centre, empty sky misses.
{
  const level = L.LEVELS[0];
  for (const d of level.diffs) {
    check(`hit at centre of ${d.id}`,
      L.hitTest(level, d.at[0], d.at[1], new Set())?.id === d.id);
    check(`found ${d.id} no longer hits`,
      L.hitTest(level, d.at[0], d.at[1], new Set([d.id]))?.id !== d.id);
  }
  check('empty sky misses', L.hitTest(level, 310, 40, new Set()) === null);
  check('just outside a circle misses',
    L.hitTest(level, 552 + 44, 168, new Set()) === null);
  const bird = L.LEVELS[1].diffs.find(d => d.id === 'bird');
  check('moved prop hits at old spot',
    L.hitTest(L.LEVELS[1], bird.at[0], bird.at[1], [])?.id === 'bird');
  check('moved prop hits at new spot',
    L.hitTest(L.LEVELS[1], bird.atR[0], bird.atR[1], [])?.id === 'bird');
  const cat = L.LEVELS[2].diffs.find(d => d.id === 'cat');
  check('moved cat hits at new spot',
    L.hitTest(L.LEVELS[2], cat.atR[0], cat.atR[1], [])?.id === 'cat');
}

// Scoring and grades.
{
  const level = L.LEVELS[0];
  const clean = L.finalScore(level, 7, 0, 0, 90);
  check('clean fast run scores finds + bonus', clean.score === 700 + 120 && clean.bonus === 120);
  check('clean fast run grades S', L.gradeFor(level, clean.score, 0) === 'S');
  const slow = L.finalScore(level, 7, 6, 3, 400);
  check('slow messy run: no bonus, penalties applied',
    slow.bonus === 0 && slow.score === 700 - 150 - 150);
  check('slow messy run grades low', ['C', 'D'].includes(L.gradeFor(level, slow.score, 6)));
  check('score never negative', L.finalScore(level, 0, 99, 99, 999).score === 0);
  check('fmtTime', L.fmtTime(0) === '0:00' && L.fmtTime(64) === '1:04' && L.fmtTime(600) === '10:00');
}

// Determinism: seeded RNG and decoration hash repeat exactly.
{
  const a = L.makeRng(7), b = L.makeRng(7);
  check('seeded RNG deterministic',
    [a(), a(), a()].join() === [b(), b(), b()].join());
  check('hash stable', L.hash(3, 4, 7) === L.hash(3, 4, 7) && L.hash(3, 4, 7) !== L.hash(4, 3, 7));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
