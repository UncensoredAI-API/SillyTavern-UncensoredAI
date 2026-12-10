import assert from 'node:assert/strict';
import { test } from 'node:test';
import { API_ROOT } from '../provider.js';
import { getJSON } from '../api.js';

test('account calls put the key in a header, without cookies or redirects', async () => {
    let captured;
    const result = await getJSON(API_ROOT + '/balance', { key: 'dummy-key', fetcher: async (url, options) => { captured = { url, ...options }; return Response.json({ ok: true }); } });
    assert.equal(result.ok, true);
    assert.equal(captured.headers.Authorization, 'Bearer dummy-key');
    assert.equal(captured.credentials, 'omit');
    assert.equal(captured.redirect, 'error');
    assert.equal(captured.url.includes('dummy-key'), false);
});

test('a key cannot be sent to catalog hosting or another service', async () => {
    await assert.rejects(getJSON('https://raw.githubusercontent.com/example/catalog.json', { key: 'dummy-key', fetcher() { assert.fail('No request should be sent'); } }), /invalid endpoint/);
});

test('provider errors do not echo a response body that could contain a key', async () => {
    await assert.rejects(getJSON(API_ROOT + '/balance', { key: 'dummy-key', fetcher: async () => new Response('echo dummy-key', { status: 401 }) }), error => !error.message.includes('dummy-key') && /not accepted/.test(error.message));
});

test('unreadable responses and transport failures produce actionable messages', async () => {
    await assert.rejects(getJSON(API_ROOT + '/models', { fetcher: async () => new Response('<html>') }), /unreadable/);
    await assert.rejects(getJSON(API_ROOT + '/models', { fetcher: async () => { throw new Error('network details'); } }), /Cannot reach/);
});
