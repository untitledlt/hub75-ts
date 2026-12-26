import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { FONT, HUB75, textWidth } from '../dist/api.js';

function client() {
  const socket = Object.assign(new EventEmitter(), {
    pending: false, writable: true, destroyed: false, bytes: [],
    setNoDelay() {}, setKeepAlive() {}, end() {}, destroy() {},
    write(frame, done) { this.bytes.push(...frame); done(); },
  });
  const api = new HUB75({ ip: 'test-only', socket });
  return { api, sent: async () => { await api.send(); return socket.bytes.splice(0); } };
}
const ascii = (text) => [...Buffer.from(text, 'latin1')];

test('large clock', async () => {
  const { api, sent } = client();
  api.clockLargeStart(6, 51, [63, 143, 91]);
  assert.deepEqual(await sent(), [0x32, 5, 6, 51, 63, 143, 91]);
  api.clockLargeStart(6, 51, [1, 2, 3], [4, 5, 6]);
  assert.deepEqual(await sent(), [0x32, 8, 6, 51, 1, 2, 3, 4, 5, 6]);
});

test('rich scroll', async () => {
  const { api, sent } = client();
  const at = { x: 10, y: 40, w: 52, h: 8 };
  api.scrollRichStart({ ...at, segments: [{ text: 'Šo 3°', color: [1, 2, 3] }, { text: '', color: [0, 0, 0] }, { text: 'b', color: [4, 5, 6] }] });
  assert.deepEqual(await sent(), [0x43, 22, 10, 40, 52, 8, 9, 1, 4, 15, 1, 2, 3, 5, ...ascii('So 3\xb0'), 4, 5, 6, 1, 98]);
  api.scrollRichStart({ ...at, segments: [{ text: 'a'.repeat(200), color: [1, 1, 1] }, { text: 'b'.repeat(200), color: [2, 2, 2] }, { text: 'c', color: [3, 3, 3] }] });
  const long = await sent();
  assert.equal(long[1], 255);
  assert.equal(long.length, 257);
  assert.equal(long[2 + 8 + 4 + 200 + 3], 39);
  assert.throws(() => api.scrollRichStart({ ...at, segments: [{ text: '🎵', color: [1, 1, 1] }] }), /requires text/);
});

test('alarm', async () => {
  const { api, sent } = client();
  api.alarmStart(500, ['ALARM', 'Hallway\n door']);
  assert.deepEqual(await sent(), [0x76, 20, 1, 244, ...ascii('ALARM\nHallway door')]);
  assert.throws(() => api.alarmStart(500, []), /requires text/);
});

test('degree sign is sent only in fonts that have it', async () => {
  const { api, sent } = client();
  api.print('3°');
  assert.deepEqual(await sent(), [0x20, 1, 0x33]);
  api.setFont(FONT.PANEL_DIGITS);
  api.print('3°');
  assert.deepEqual(await sent(), [0x08, 1, 7, 0x20, 2, 0x33, 0xb0]);
});

test('text widths match the design', () => {
  assert.equal(textWidth('+3°', FONT.PANEL_DIGITS), 21);
  assert.equal(textWidth('-12°', FONT.PANEL_DIGITS), 29);
  assert.equal(textWidth('kWh', FONT.PANEL_TINY), 13);
  assert.equal(textWidth('14.2'), 17);
  assert.equal(textWidth('ALARM', FONT.PANEL_TEXT, 2), 58);
  assert.equal(textWidth(''), 0);
  assert.throws(() => textWidth('x', FONT.FREE_SANS_9), /does not know/);
});
