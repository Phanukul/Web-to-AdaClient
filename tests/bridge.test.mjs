import test from 'node:test';
import assert from 'node:assert/strict';
import {loadTs} from './load-ts.mjs';
const {createRequestId}=await loadTs('../frontend/src/services/hardware/request-id.ts');
import { webcrypto } from 'node:crypto';
const {fromFrame,isRequest,REQUEST,VERSION}=await loadTs('../frontend/src/services/hardware/protocol.ts');
const request = { type: REQUEST, version: VERSION, action: 'open_drawer', sessionId: 'session-1', requestId: '12345678-1234-1234-1234-123456789abc' };
test('only accepts the expected iframe window and origin', () => {
  const frame = {};
  assert.equal(fromFrame({ source: frame, origin: 'http://127.0.0.1:1421' }, frame, 'http://127.0.0.1:1421'), true);
  assert.equal(fromFrame({ source: {}, origin: 'http://127.0.0.1:1421' }, frame, 'http://127.0.0.1:1421'), false);
  assert.equal(fromFrame({ source: frame, origin: 'https://other.test' }, frame, 'http://127.0.0.1:1421'), false);
});
test('creates valid distinct request IDs when HTTP LAN has no randomUUID', () => {
  const httpCrypto = { getRandomValues: (bytes) => webcrypto.getRandomValues(bytes) };
  const ids = new Set(Array.from({ length: 100 }, () => createRequestId(httpCrypto)));
  assert.equal(ids.size, 100);
  for (const requestId of ids) {
    assert.match(requestId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.equal(isRequest({ ...request, requestId }, 'session-1'), true);
  }
});
test('does not fall back to insecure randomness', () => {
  assert.throws(() => createRequestId({}), /Secure random/);
});
test('rejects stale sessions, unsupported commands, versions and malformed requests', () => {
  assert.equal(isRequest(request, 'session-1'), true);
  assert.equal(isRequest({ ...request, action: 'print_ej' }, 'session-1'), true);
  for (const value of [null, {}, { ...request, action: 'shell' }, { ...request, sessionId: 'old' }, { ...request, version: 2 }, { ...request, type: 'PRINT' }, { ...request, requestId: 'bad' }]) {
    assert.equal(isRequest(value, 'session-1'), false);
  }
});
