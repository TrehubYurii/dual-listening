// Saving the MP3 and SRT: one folder, same name, one overwrite question, Firefox fallback.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../helpers/load.mjs';

// An in-memory stand-in for a FileSystemDirectoryHandle.
function folder(existing = []) {
  const files = new Map(existing.map(name => [name, 'old']));
  return {
    files,
    async getFileHandle(name, { create } = {}) {
      if (!files.has(name) && !create) throw Object.assign(new Error(name), { name: 'NotFoundError' });
      return {
        async createWritable() {
          const parts = [];
          return { write: async blob => parts.push(new TextDecoder('utf-8', { ignoreBOM: true }).decode(await blob.arrayBuffer())), close: async () => files.set(name, parts.join('')) };
        }
      };
    }
  };
}

function exporter({ picker } = {}) {
  const downloads = [];
  const window = picker ? { showDirectoryPicker: picker } : {};
  const document = {
    body: { append() {} },
    createElement: () => ({ click() { downloads.push(this.download); }, remove() {} })
  };
  const context = load(['content/mp3-export.js'], {
    window, document, Blob, setTimeout: () => 0,
    URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} }
  });
  return { mp3: context.bilingualMp3Export, downloads };
}

const meta = { title: 'Lesson: one', author: 'Teacher', id: 'abcdefghijk' };
const rows = [[0, 1000, 'Hello.\nПривіт.']];
const chunks = [new Uint8Array([0xff, 0xfb, 0x90, 0x00])];
const STEM = 'Lesson one [abcdefghijk]';
const noPicker = () => { throw new Error('the folder was already chosen'); };

test('MP3 and SRT are written into the chosen folder under the same name', async () => {
  const dir = folder();
  const saving = [];
  const { mp3 } = exporter({ picker: noPicker });
  const saved = await mp3.result(chunks, meta, rows, { saving: names => saving.push(names) }, Promise.resolve(dir));
  assert.deepEqual([...saved.files], [STEM + '.mp3', STEM + '.srt']);
  assert.deepEqual([...dir.files.keys()].sort(), [STEM + '.mp3', STEM + '.srt']);
  assert.match(dir.files.get(STEM + '.srt'), /^\ufeff1\n00:00:00,000 --> 00:00:01,000\nHello\.\nПривіт\.\n$/);
  assert.equal(saving.length, 1, 'the user is told once which files are saved');
});

test('without subtitles only the MP3 is saved', async () => {
  const dir = folder();
  const { mp3 } = exporter({ picker: noPicker });
  const saved = await mp3.result(chunks, meta, [], {}, Promise.resolve(dir));
  assert.deepEqual([...saved.files], [STEM + '.mp3']);
});

test('one question covers both existing files; yes overwrites them', async () => {
  const dir = folder([STEM + '.mp3', STEM + '.srt']);
  const questions = [];
  const { mp3 } = exporter({ picker: noPicker });
  const saved = await mp3.result(chunks, meta, rows, { confirmOverwrite: names => { questions.push([...names]); return true; } }, Promise.resolve(dir));
  assert.deepEqual(questions, [[STEM + '.mp3', STEM + '.srt']]);
  assert.deepEqual([...saved.files], [STEM + '.mp3', STEM + '.srt']);
  assert.notEqual(dir.files.get(STEM + '.srt'), 'old');
});

test('one existing file is enough to ask', async () => {
  const dir = folder([STEM + '.srt']);
  const questions = [];
  const { mp3 } = exporter({ picker: noPicker });
  await mp3.result(chunks, meta, rows, { confirmOverwrite: names => { questions.push([...names]); return true; } }, Promise.resolve(dir));
  assert.deepEqual(questions, [[STEM + '.srt']]);
});

test('no keeps the old files and saves both under the first free number', async () => {
  const dir = folder([STEM + '.mp3', STEM + ' (1).srt']);
  const { mp3 } = exporter({ picker: noPicker });
  const saved = await mp3.result(chunks, meta, rows, { confirmOverwrite: () => false }, Promise.resolve(dir));
  assert.deepEqual([...saved.files], [STEM + ' (2).mp3', STEM + ' (2).srt']);
  assert.equal(dir.files.get(STEM + '.mp3'), 'old');
  assert.equal(dir.files.get(STEM + ' (1).srt'), 'old');
});

test('nothing is asked when nothing would be overwritten', async () => {
  const { mp3 } = exporter({ picker: noPicker });
  await mp3.result(chunks, meta, rows, { confirmOverwrite: () => assert.fail('asked') }, Promise.resolve(folder(['other.mp3'])));
});

for (const name of ['AbortError', 'SecurityError', 'NotAllowedError']) {
  test(`a folder dialog that fails with ${name} waits for the next click`, async () => {
    const dir = folder();
    let picks = 0;
    const { mp3 } = exporter({ picker: async () => { picks++; return dir; } });
    const refused = Promise.reject(Object.assign(new Error('no'), { name }));
    const first = await mp3.result(chunks, meta, rows, {}, refused);
    assert.equal(typeof first.pending, 'function');
    assert.equal(first.files, undefined);
    const second = await first.pending();
    assert.equal(picks, 1, 'the next click opens the dialog once');
    assert.deepEqual([...second.files], [STEM + '.mp3', STEM + '.srt']);
  });
}

test('other folder errors are reported', async () => {
  const { mp3 } = exporter({ picker: noPicker });
  await assert.rejects(mp3.result(chunks, meta, rows, {}, Promise.reject(new TypeError('broken'))), /broken/);
});

test('without a folder picker (Firefox) both files are downloaded with the same name', async () => {
  const saving = [];
  const { mp3, downloads } = exporter();
  assert.equal(mp3.pickFolder(), null);
  const saved = await mp3.result(chunks, meta, rows, { saving: names => saving.push([...names]) });
  assert.deepEqual(downloads, [STEM + '.mp3', STEM + '.srt']);
  assert.deepEqual([...saved.files], downloads);
  assert.deepEqual(saving, [downloads]);
});
