import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = '';

const { createApp } = await import('../src/app.js');
let server;
let base;

before(async () => {
  server = http.createServer(createApp());
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
});
after(() => server.close());

test('GET /health returns the success envelope', async () => {
  const res = await fetch(`${base}/health`);
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.service, 'rapido-lite-api');
  assert.equal(body.data.db, 'not_configured');
});

test('unknown route returns the error envelope', async () => {
  const res = await fetch(`${base}/nope`);
  const body = await res.json();
  assert.equal(res.status, 404);
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'NOT_FOUND');
});

test('malformed JSON is a 400 VALIDATION_ERROR without a stack trace', async () => {
  const res = await fetch(`${base}/health`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad' });
  const body = await res.json();
  assert.equal(res.status, 400);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
  assert.equal(body.error.stack, undefined);
});
