// Headless full-playthrough regression: drives the real index.html script in a
// Node vm with DOM/Canvas/storage stubs, from attract screen through a full
// 90-second run to initials save, for solo and versus, plus idle reset,
// storage-failure, and second-screen rendering.
// Covers: state machine, phase timing, input handlers, persistence, ops
// counters. Does NOT cover: real browser rendering, touch hardware, audio
// output, or visual layout (those need a browser/device check).
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function makeCtx() {
  return new Proxy({}, {
    get(t, k) {
      if (k === 'measureText') return s => ({ width: String(s).length * 7 });
      if (k === 'createLinearGradient') return () => ({ addColorStop() {} });
      if (k in t) return t[k];
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}
function makeCanvas(listeners) {
  return {
    width: 0, height: 0,
    getContext: () => makeCtx(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 800 }),
    addEventListener: (type, fn) => { (listeners[type] ??= []).push(fn); },
  };
}

function boot({ search = '', storageFails = false } = {}) {
  const listeners = {};
  const live = { textContent: '' };
  const backing = new Map();
  let simNow = 0, rafCb = null;
  const sandbox = {
    console, URLSearchParams, Blob: class {}, URL, navigator: {},
    setTimeout, clearTimeout,
    innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1,
    location: { search },
    performance: { now: () => simNow },
    requestAnimationFrame: cb => { rafCb = cb; },
    addEventListener: (type, fn) => { (listeners[type] ??= []).push(fn); },
    matchMedia: () => ({ matches: false }),
    Image: class { constructor() { this.complete = false; this.naturalWidth = 0; } },
    localStorage: {
      getItem: k => (backing.has(k) ? backing.get(k) : null),
      setItem: (k, v) => { if (storageFails) throw new Error('quota'); backing.set(k, v); },
    },
    document: {
      querySelector: () => makeCanvas(listeners),
      getElementById: () => live,
      createElement: () => makeCanvas({}),
    },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(script, sandbox);
  const fire = (type, ev) => (listeners[type] || []).forEach(fn => fn(ev));
  const tap = (x, y) => fire('pointerdown', { preventDefault() {}, clientX: x, clientY: y });
  const key = k => fire('keydown', { key: k, preventDefault() {} });
  // Advance simulated time in 50ms frames (the game's dt cap), optionally
  // tapping around the arena each frame like an active player.
  function advance(seconds, play = false) {
    const frames = Math.round(seconds * 20);
    for (let i = 0; i < frames; i++) {
      simNow += 50;
      const cb = rafCb; rafCb = null;
      cb(simNow);
      if (play && i % 3 === 0) tap(200 + (i * 137) % 880, 220 + (i * 89) % 440);
    }
  }
  const stored = k => JSON.parse(backing.get(k));
  return { tap, key, advance, live, stored, backing };
}

let failed = 0;
function check(name, fn) {
  try { fn(); console.log(`PASS ${name}`); }
  catch (e) { failed++; console.error(`FAIL ${name}: ${e.message}`); }
}

check('solo: attract -> mode -> 90s run -> results -> initials saved', () => {
  const g = boot();
  g.advance(13); // attract demo cycles through all three stages
  g.tap(640, 400); // attract -> mode
  g.tap(320, 400); // left half -> solo
  g.advance(3.5); // countdown
  g.advance(91, true); // full run, active tapping
  assert.match(g.live.textContent, /Run complete/, 'results announced');
  let daily = g.stored('clutch-arena-stats-v3');
  assert.equal(daily.ops.started, 1);
  assert.equal(daily.ops.reachedResults, 1);
  assert.equal(daily.ops.saved, 0, 'not saved before initials');
  g.tap(640, 400); // results -> initials
  g.key('a'); g.key('b'); g.key('c'); g.key('Enter');
  const board = g.stored('clutch-arena-v3');
  daily = g.stored('clutch-arena-stats-v3');
  assert.equal(board.length, 1);
  assert.equal(board[0].name, 'ABC');
  assert.equal(board[0].mode, 'solo');
  assert.ok(board[0].runId, 'row carries runId');
  assert.equal(daily.rows.length, 1);
  assert.equal(daily.ops.saved, 1);
});

check('versus: one session writes two player rows sharing a runId', () => {
  const g = boot();
  g.tap(640, 400); // attract -> mode
  g.tap(960, 400); // right half -> versus
  g.advance(3.5);
  g.advance(91, true);
  assert.match(g.live.textContent, /Player 1:/, 'versus results announced');
  g.tap(640, 400); // results -> initials
  g.key('a'); g.key('a'); g.key('a'); g.key('Enter'); // P1
  g.key('b'); g.key('b'); g.key('b'); g.key('Enter'); // P2
  const daily = g.stored('clutch-arena-stats-v3');
  assert.equal(daily.rows.length, 2, 'two player rows');
  assert.equal(daily.rows[0].runId, daily.rows[1].runId, 'same session runId');
  assert.equal(daily.ops.started, 1);
  assert.equal(daily.ops.saved, 1, 'saved counts sessions, not rows');
});

check('idle results screen resets to attract without staff help', () => {
  const g = boot();
  g.tap(640, 400); g.tap(320, 400); // solo
  g.advance(3.5); g.advance(91, true);
  assert.match(g.live.textContent, /Run complete/);
  g.advance(11); // no input: idle reset fires
  const daily = g.stored('clutch-arena-stats-v3');
  assert.equal(daily.ops.idleResets, 1);
  assert.equal(daily.ops.saved, 0, 'abandoned run not saved');
  g.tap(640, 400); // attract -> mode again (next run can start)
  g.tap(320, 400); // solo
  assert.equal(g.stored('clutch-arena-stats-v3').ops.started, 2, 'booth ready for next player');
});

check('storage write failure: run still completes and saves in-session', () => {
  const g = boot({ storageFails: true });
  g.tap(640, 400); g.tap(320, 400);
  g.advance(3.5); g.advance(91, true);
  assert.match(g.live.textContent, /Run complete/);
  g.tap(640, 400);
  g.key('x'); g.key('y'); g.key('z'); g.key('Enter'); // must not throw
  g.advance(1); // attract renders with in-memory board
});

check('second screen (?leaderboard) renders and polls without error', () => {
  const g = boot({ search: '?leaderboard' });
  g.advance(5);
});

if (failed) process.exitCode = 1;
