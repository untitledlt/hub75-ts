import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import net from 'node:net';
import { test } from 'node:test';
import { HUB75 } from '../dist/api.js';

class Socket extends EventEmitter {
  pending = true;
  connecting = true;
  writable = true;
  destroyed = false;
  frames = [];
  setNoDelay() {}
  setKeepAlive() {}
  connect() { this.pending = this.connecting = false; this.emit('connect'); }
  write(frame, callback) { this.frames.push(frame); this.callback = callback; if (!this.stall) callback(this.writeError); }
  end() { this.destroy(); }
  destroy(error) {
    if (this.destroyed) return;
    this.destroyed = true;
    this.writable = false;
    if (error) this.emit('error', error);
    this.emit('close', Boolean(error));
  }
}

function setup(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(console, 'error', () => {});
  const sockets = [];
  t.mock.method(net, 'createConnection', () => {
    const socket = new Socket(); sockets.push(socket); return socket;
  });
  const client = new HUB75({ ip: 'test-only' });
  t.after(() => client.close());
  return { client, sockets };
}

test('reconnects after remote EOF and resumes sending; close cancels retries', async (t) => {
  const { client, sockets } = setup(t);
  sockets[0].connect();
  await client.ping();
  sockets[0].emit('end');
  await assert.rejects(client.ping(), /not connected/);
  t.mock.timers.tick(1000);
  assert.equal(sockets.length, 2);
  sockets[1].connect();
  await client.ping();
  assert.deepEqual([...sockets[1].frames[0]], [0x61, 0]);
  sockets[1].destroy();
  client.close();
  t.mock.timers.tick(20000);
  assert.equal(sockets.length, 2);
  await assert.rejects(client.ping(), /client closed/);
});

test('retries initial failures and bounds connection attempts', async (t) => {
  const { client, sockets } = setup(t);
  const failed = assert.rejects(client.ping(), /refused/);
  sockets[0].destroy(new Error('refused'));
  await failed;
  t.mock.timers.tick(1000);
  const timedOut = assert.rejects(client.ping(), /timed out/);
  await Promise.resolve();
  t.mock.timers.tick(10000);
  await timedOut;
  t.mock.timers.tick(1000);
  sockets[2].connect();
  await client.ping();
});

test('stalled write releases the queue and reconnects', async (t) => {
  const { client, sockets } = setup(t);
  sockets[0].connect();
  sockets[0].stall = true;
  const failed = assert.rejects(client.ping(), /write timed out/);
  await Promise.resolve(); await Promise.resolve();
  t.mock.timers.tick(3000);
  await failed;
  assert.equal(sockets[0].listenerCount('error'), 1);
  t.mock.timers.tick(1000);
  sockets[1].connect();
  await client.ping();
});

test('close rejects pending connection and never reconnects', async (t) => {
  const { client, sockets } = setup(t);
  const failed = assert.rejects(client.ping(), /client closed/);
  await Promise.resolve();
  client.close();
  await failed;
  t.mock.timers.tick(20000);
  assert.equal(sockets.length, 1);
});

test('write callback errors reject and reset the connection', async (t) => {
  const { client, sockets } = setup(t);
  sockets[0].connect();
  sockets[0].writeError = new Error('write failed');
  await assert.rejects(client.ping(), /write failed/);
  t.mock.timers.tick(1000);
  sockets[1].connect();
  await client.ping();
});
