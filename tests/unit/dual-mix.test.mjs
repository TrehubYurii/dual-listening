import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, plain } from '../helpers/load.mjs';

const mix = load(['shared/dual-mix.js']).dualListeningMix;
const near = (actual, expected, message) => {
  const flat = [actual].flat(2);
  const want = [expected].flat(2);
  assert.equal(flat.length, want.length, message);
  flat.forEach((value, i) => assert.ok(Math.abs(value - want[i]) < 1e-9, `${message ?? ''} [${i}] ${value} ≠ ${want[i]}`));
};
const settings = (changes = {}, sources = [{}, {}]) => {
  const base = plain(mix.normalize({}));
  return { ...base, ...changes, sources: base.sources.map((source, i) => ({ ...source, ...sources[i] })) };
};

test('defaults: A in the left ear, B in the right, everything at 100 %', () => {
  const value = plain(mix.normalize(undefined));
  assert.equal(value.sources[0].pan, -1);
  assert.equal(value.sources[1].pan, 1);
  assert.equal(value.master, 1);
  assert.equal(value.rate, 1);
  assert.equal(value.layout, 'side');
});

test('normalize clamps numbers, drops junk and keeps valid values', () => {
  const value = plain(mix.normalize({ master: 9, balance: -4, rate: 'fast', layout: 'weird', tolerance: 0,
    sources: [{ volume: -1, pan: 5, offset: 99999, speed: 10, muted: 1 }, 'x'] }));
  assert.equal(value.master, 2);
  assert.equal(value.balance, -1);
  assert.equal(value.rate, 1);
  assert.equal(value.layout, 'side');
  assert.equal(value.tolerance, 0.03);
  assert.deepEqual(value.sources[0], { volume: 0, pan: 1, muted: true, solo: false, stereo: false, offset: 3600, speed: 2, video: true });
  assert.equal(value.sources[1].pan, 1, 'a broken source falls back to its defaults');
});

test('equal-power pan', () => {
  near(mix.panGains(-1), [1, 0]);
  near(mix.panGains(1), [0, 1]);
  near(mix.panGains(0), [Math.SQRT1_2, Math.SQRT1_2]);
});

test('default matrix: A only left, B only right, mono-mixed', () => {
  near(mix.matrix(settings(), 0), [[0.5, 0.5], [0, 0]]);
  near(mix.matrix(settings(), 1), [[0, 0], [0.5, 0.5]]);
});

test('swap exchanges the ears', () => {
  near(mix.matrix(settings({ swap: true }), 0), [[0, 0], [0.5, 0.5]]);
  near(mix.matrix(settings({ swap: true }), 1), [[0.5, 0.5], [0, 0]]);
});

test('mono output puts each source in both ears at half level', () => {
  near(mix.matrix(settings({ mono: true }), 0), [[0.25, 0.25], [0.25, 0.25]]);
  near(mix.matrix(settings({ mono: true, swap: true }), 1), [[0.25, 0.25], [0.25, 0.25]]);
});

test('volume, master and balance scale the right rows', () => {
  near(mix.matrix(settings({ master: 2 }, [{ volume: 0.5 }, {}]), 0), [[0.5, 0.5], [0, 0]]);
  near(mix.matrix(settings({ balance: 0.5 }, [{ pan: 0 }, {}]), 0),
    [[Math.SQRT1_2 / 4, Math.SQRT1_2 / 4], [Math.SQRT1_2 / 2, Math.SQRT1_2 / 2]]);
});

test('a stereo source keeps its channels; pan works as balance', () => {
  near(mix.matrix(settings({}, [{ stereo: true, pan: 0 }, {}]), 0), [[1, 0], [0, 1]]);
  near(mix.matrix(settings({}, [{ stereo: true, pan: -1 }, {}]), 0), [[1, 0], [0, 0]]);
  near(mix.matrix(settings({}, [{ stereo: true, pan: 0.25 }, {}]), 0), [[0.75, 0], [0, 1]]);
});

test('mute silences a source, solo silences the other one', () => {
  near(mix.matrix(settings({}, [{ muted: true }, {}]), 0), [[0, 0], [0, 0]]);
  near(mix.matrix(settings({}, [{}, { solo: true }]), 0), [[0, 0], [0, 0]]);
  near(mix.matrix(settings({}, [{}, { solo: true }]), 1), [[0, 0], [0.5, 0.5]]);
  near(mix.matrix(settings({}, [{ solo: true }, { solo: true }]), 1), [[0, 0], [0.5, 0.5]], 'both soloed: both heard');
});

test('presets', () => {
  const together = mix.PRESETS.together(settings({ swap: true }, [{ pan: -1, muted: true }, { pan: 1 }]));
  assert.deepEqual([together.sources[0].pan, together.sources[1].pan, together.sources[0].muted, together.swap], [0, 0, false, true]);
  const split = mix.PRESETS.split(settings({ swap: true, mono: true }, [{ pan: 0.3 }, { pan: 0 }]));
  assert.deepEqual([split.sources[0].pan, split.sources[1].pan, split.swap, split.mono], [-1, 1, false, false]);
  const main = mix.PRESETS.mainA(settings());
  assert.deepEqual([main.sources[0].volume, main.sources[1].volume], [1, 0.3]);
  assert.equal(mix.PRESETS.mainB(settings()).sources[0].volume, 0.3);
  assert.equal(mix.PRESETS.soft(settings()).sources[1].pan, 0.6);
});

test('timeline: offset delays a source, a negative one skips its beginning, speed scales it', () => {
  assert.equal(mix.sourceTime(10, { offset: 2, speed: 1 }), 8);
  assert.equal(mix.sourceTime(10, { offset: -3, speed: 1 }), 13);
  assert.equal(mix.sourceTime(10, { offset: 0, speed: 1.5 }), 15);
  assert.equal(mix.timelineTime(15, { offset: 0, speed: 1.5 }), 10);
  const value = settings({}, [{ offset: 5 }, { speed: 2 }]);
  assert.equal(mix.duration(value, [100, 100]), 105);
  assert.equal(mix.duration(value, [NaN, 100]), 50, 'a source without a file does not count');
  assert.equal(mix.duration(value, [NaN, NaN]), 0);
});

test('position of a source on the timeline', () => {
  assert.deepEqual(plain(mix.position(1, { offset: 2, speed: 1 }, 50)), { state: 'before', time: 0 });
  assert.deepEqual(plain(mix.position(12, { offset: 2, speed: 1 }, 50)), { state: 'play', time: 10 });
  assert.deepEqual(plain(mix.position(60, { offset: 2, speed: 1 }, 50)), { state: 'after', time: 50 });
});

test('drift correction: nothing, a nudge or a seek', () => {
  assert.deepEqual(plain(mix.correction(10.01, 10, 0.15)), { seek: null, nudge: 1 });
  const ahead = mix.correction(10.1, 10, 0.15);
  assert.equal(ahead.seek, null);
  assert.ok(ahead.nudge < 1 && ahead.nudge >= 0.95, 'ahead slows down');
  assert.ok(mix.correction(9.9, 10, 0.15).nudge > 1, 'behind speeds up');
  assert.deepEqual(plain(mix.correction(11, 10, 0.15)), { seek: 10, nudge: 1 });
  assert.deepEqual(plain(mix.correction(NaN, 10, 0.15)), { seek: 10, nudge: 1 });
});

test('clock: speed, end, loop and A-B loop', () => {
  assert.deepEqual(plain(mix.advance(10, 1, settings({ rate: 2 }), 100)), { t: 12, wrapped: false, ended: false });
  assert.deepEqual(plain(mix.advance(99.5, 1, settings(), 100)), { t: 100, wrapped: false, ended: true });
  assert.deepEqual(plain(mix.advance(99.5, 1, settings({ loop: true }), 100)), { t: 0, wrapped: true, ended: false });
  assert.deepEqual(plain(mix.advance(19.5, 1, settings(), 100, 5, 20)), { t: 5, wrapped: true, ended: false });
  assert.equal(mix.advance(30, 1, settings(), 100, 5, 20).t, 31, 'past B (after a seek) it plays on');
  assert.equal(mix.advance(19.5, 1, settings(), 100, 25, 20).t, 20.5, 'B before A is ignored');
});

test('time formatting and parsing', () => {
  assert.equal(mix.formatTime(0), '0:00');
  assert.equal(mix.formatTime(65.4), '1:05');
  assert.equal(mix.formatTime(3725), '1:02:05');
  assert.equal(mix.formatTime(-1.25, { tenths: true }), '−0:01.2');
  assert.equal(mix.formatTime(NaN), '--:--');
  assert.equal(mix.parseTime('1:02:03.5'), 3723.5);
  assert.equal(mix.parseTime('2:03'), 123);
  assert.equal(mix.parseTime('45,2'), 45.2);
  assert.equal(mix.parseTime('-1.5'), -1.5);
  assert.equal(mix.parseTime('−0:03'), -3);
  assert.equal(mix.parseTime('1:75'), null);
  assert.equal(mix.parseTime('abc'), null);
  assert.equal(mix.parseTime(''), null);
});

test('display names drop folders and query strings', () => {
  assert.equal(mix.displayName('C:\\Music\\talk.mp3'), 'talk.mp3');
  assert.equal(mix.displayName('https://example.com/a/b/%D0%BF%D1%96%D1%81%D0%BD%D1%8F.ogg?x=1'), 'пісня.ogg');
  assert.equal(mix.displayName('https://example.com/'), 'example.com');
});

test('keyboard shortcuts', () => {
  const key = (k, extra = {}) => mix.shortcut({ key: k, ...extra });
  assert.equal(key(' '), 'toggle');
  assert.equal(key('ArrowLeft'), 'back');
  assert.equal(key('ArrowRight', { shiftKey: true }), 'forward-long');
  assert.equal(key('s'), 'swap');
  assert.equal(key('m'), 'mono');
  assert.equal(key(']'), 'faster');
  assert.equal(key('2'), 'solo-2');
  assert.equal(key('s', { ctrlKey: true }), null, 'browser shortcuts are left alone');
  assert.equal(key('q'), null);
});

test('speed steps', () => {
  assert.equal(mix.stepSpeed(1, 1), 1.1);
  assert.equal(mix.stepSpeed(1, -1), 0.9);
  assert.equal(mix.stepSpeed(4, 1), 4);
  assert.equal(mix.stepSpeed(0.25, -1), 0.25);
  assert.equal(mix.stepSpeed(1.05, 1), 1.1, 'between steps goes to the next one');
});
