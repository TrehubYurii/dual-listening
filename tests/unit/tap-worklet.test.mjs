import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../helpers/load.mjs';

function processor() {
  let Processor;
  class AudioWorkletProcessor { constructor() { this.port = { sent: [], postMessage(data) { this.sent.push(data.map(channel => channel.slice())); } }; } }
  load(['content/tap-worklet.js'], { AudioWorkletProcessor, registerProcessor: (name, cls) => { assert.equal(name, 'bilingual-tap'); Processor = cls; }, Float32Array });
  return new Processor();
}

test('stereo input is forwarded in blocks of 4096 samples', () => {
  const tap = processor();
  const left = new Float32Array(128).fill(0.5);
  const right = new Float32Array(128).fill(-0.5);
  for (let i = 0; i < 32; i++) assert.equal(tap.process([[left, right]]), true);
  assert.equal(tap.port.sent.length, 1);
  const [l, r] = tap.port.sent[0];
  assert.equal(l.length, 4096);
  assert.equal(l[4095], 0.5);
  assert.equal(r[0], -0.5);
});

test('mono input is copied to both channels; silence keeps the node alive', () => {
  const tap = processor();
  const mono = new Float32Array(4096).fill(0.25);
  tap.process([[mono]]);
  assert.equal(tap.port.sent[0][1][100], 0.25);
  assert.equal(tap.process([[]]), true);
  assert.equal(tap.process([]), true);
});
