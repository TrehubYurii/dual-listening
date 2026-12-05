import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, plain } from '../helpers/load.mjs';

const { bilingualMp3Export: mp3 } = load(['content/mp3-export.js']);
const cue = (start, end, text) => ({ start, end, text });

test('srt numbers entries and formats timestamps', () => {
  const text = mp3.srt([[0, 1500, 'Hello\nПривіт'], [3723004, 3725000, 'Bye']]);
  assert.equal(text,
    '1\n00:00:00,000 --> 00:00:01,500\nHello\nПривіт\n\n' +
    '2\n01:02:03,004 --> 01:02:05,000\nBye\n');
});

test('fileStem removes characters that are not allowed in file names', () => {
  assert.equal(mp3.fileStem('A/B: "C"?', 'abc123'), 'A B C [abc123]');
  assert.equal(mp3.fileStem('', ''), 'YouTube');
  assert.equal(mp3.fileStem('x'.repeat(150)).length, 100);
});

test('id3 writes an ID3v2.3 tag with title, artist and synced lyrics', () => {
  const tag = mp3.id3('Title', 'Artist', [[0, 1000, 'One'], [2000, 3000, 'Two']]);
  assert.equal(String.fromCharCode(...tag.slice(0, 3)), 'ID3');
  assert.equal(tag[3], 3);
  const size = (tag[6] << 21) | (tag[7] << 14) | (tag[8] << 7) | tag[9];
  assert.equal(size, tag.length - 10);
  const ids = [];
  for (let at = 10; at < tag.length;) {
    ids.push(String.fromCharCode(...tag.slice(at, at + 4)));
    at += 10 + new DataView(tag.buffer, tag.byteOffset + at + 4, 4).getUint32(0);
  }
  assert.deepEqual(ids, ['TIT2', 'TPE1', 'SYLT']);
});

test('id3 without subtitles or artist has only a title frame', () => {
  const tag = mp3.id3('', '', []);
  assert.equal(String.fromCharCode(...tag.slice(10, 14)), 'TIT2');
  assert.equal(tag.length, 10 + 10 + 1 + 2 + 'YouTube'.length * 2);
});

test('combine pairs each sentence with its translation', () => {
  const english = [cue(0, 2000, 'Good morning.'), cue(2000, 4000, 'How are you?'), cue(4000, 6000, 'I am fine.')];
  const ukrainian = [cue(300, 2300, 'Доброго ранку.'), cue(2300, 4300, 'Як справи?'), cue(4300, 6300, 'У мене все добре.')];
  const rows = plain(mp3.combine(english, ukrainian));
  assert.deepEqual(rows.map(row => row[2]), [
    'Good morning.\nДоброго ранку.',
    'How are you?\nЯк справи?',
    'I am fine.\nУ мене все добре.'
  ]);
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i][0] >= rows[i - 1][1], 'entries do not overlap');
});

test('combine with one empty track returns the other one', () => {
  const rows = plain(mp3.combine([cue(0, 1000, 'Only\none')], []));
  assert.deepEqual(rows, [[0, 1000, 'Only one']]);
});

test('combine ignores invalid cues', () => {
  const rows = plain(mp3.combine([cue(1000, 500, 'bad'), cue(0, 1000, '  '), cue(0, 1000, 'Fine.')], null));
  assert.deepEqual(rows, [[0, 1000, 'Fine.']]);
});

test('retime maps subtitles onto the recorded audio at double speed', () => {
  // Audio ms 0..5000 covers video ms 0..10000.
  const rows = plain(mp3.retime([[2000, 4000, 'a'], [6000, 8000, 'b']], [[0, 0], [5000, 10000]], 5000));
  assert.deepEqual(rows, [[1000, 2000, 'a'], [3000, 4000, 'b']]);
});

test('retime drops subtitles outside the recording and repeats a replayed part', () => {
  // Plays 0..2000, seeks back to 0 and plays 0..2000 again.
  const points = [[0, 0], [2000, 2000], [2000, 0], [4000, 2000]];
  const rows = plain(mp3.retime([[500, 1500, 'x'], [9000, 9500, 'late']], points, 4000));
  assert.deepEqual(rows, [[500, 1500, 'x'], [2500, 3500, 'x']]);
});
