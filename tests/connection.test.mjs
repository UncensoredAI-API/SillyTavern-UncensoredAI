import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBridge, connectConfiguration, restoreConfiguration } from '../connection.js';
import { API_ROOT, DEFAULT_STATE } from '../domain.js';

function fixture() {
    const initial = { api: 'custom', url: 'https://other.invalid/v1', keyId: 'old-id', params: { output: 300 } };
    let current = structuredClone(initial);
    const entries = new Set(['old-id']);
    const calls = [];
    const bridge = {
        assertReady() {},
        isUs: () => current.url === API_ROOT,
        async keyExists(id) { return entries.has(id); },
        async capture() { return structuredClone(current); },
        async preserveProfile(snapshot) { snapshot.profileId = 'before'; },
        pauseAutoConnect() { calls.push('paused'); return () => calls.push('resumed'); },
        async prepare(model, body) { current.url = API_ROOT; current.model = model.id; current.body = body; calls.push('address'); },
        async saveKey(key, reuse) {
            assert.equal(current.url, API_ROOT, 'A new key must never be paired with the previous endpoint.');
            if (reuse) return reuse;
            calls.push('saved key'); entries.add('new-id'); return 'new-id';
        },
        async bind(id) { current.keyId = id; calls.push('bound'); },
        async activate(model, params) { current.model = model.id; if (params) current.params = params; },
        async connect() { assert.equal(current.url, API_ROOT); assert.equal(current.keyId, 'new-id'); calls.push('connected'); },
        async saveOwnProfile() { return 'UncensoredAI'; },
        async restore(snapshot) { current = structuredClone(snapshot); calls.push('restored'); },
    };
    const settings = structuredClone(DEFAULT_STATE);
    const options = { settings, model: { id: 'model-a' }, body: '', managed: null, params: { context: 32768, output: 4096, stream: true }, typedKey: 'test-key-not-real', keyHash: 'test-fingerprint' };
    return { bridge, settings, options, calls, initial, current: () => current };
}

test('one-click setup preserves the old tuple, configures before binding, and saves the new setup', async () => {
    const f = fixture(); await connectConfiguration(f.bridge, f.options);
    assert.equal(f.settings.previous.url, f.initial.url);
    assert.equal(f.settings.previous.keyId, 'old-id');
    assert.equal(f.settings.keyId, 'new-id');
    assert.equal(f.settings.profileName, 'UncensoredAI');
    assert.deepEqual(f.calls, ['paused', 'address', 'saved key', 'bound', 'connected', 'resumed']);
    assert.equal(JSON.stringify(f.settings).includes(f.options.typedKey), false);
});

test('repeated connects reuse the key and retain the original previous connection', async () => {
    const f = fixture(); await connectConfiguration(f.bridge, f.options);
    await connectConfiguration(f.bridge, f.options);
    assert.equal(f.calls.filter(call => call === 'saved key').length, 1);
    assert.equal(f.settings.previous.url, f.initial.url);
});

test('a saved key works after reload without requiring its plaintext', async () => {
    const f = fixture(); await connectConfiguration(f.bridge, f.options);
    await connectConfiguration(f.bridge, { ...f.options, typedKey: '', keyHash: null });
    assert.equal(f.calls.filter(call => call === 'saved key').length, 1);
});

test('Restore previous restores both connection and settings', async () => {
    const f = fixture(); await connectConfiguration(f.bridge, f.options);
    await restoreConfiguration(f.bridge, f.settings);
    assert.equal(f.current().url, f.initial.url);
    assert.equal(f.current().keyId, f.initial.keyId);
    assert.deepEqual(f.current().params, f.initial.params);
});

test('a failed native connect rolls back to the previous tuple', async () => {
    const f = fixture(); f.bridge.connect = async () => { throw new Error('Connection unavailable'); };
    await assert.rejects(connectConfiguration(f.bridge, f.options), /unavailable/);
    assert.equal(f.current().url, f.initial.url);
    assert.equal(f.current().keyId, f.initial.keyId);
    assert.equal(f.calls.at(-1), 'resumed');
});

test('rollback failure does not resume automatic connections with mixed settings', async () => {
    const f = fixture(); f.bridge.connect = async () => { throw new Error('Unavailable'); }; f.bridge.restore = async () => { throw new Error('Missing old key'); };
    await assert.rejects(connectConfiguration(f.bridge, f.options), /fully restored/);
    assert.equal(f.calls.includes('resumed'), false);
});

test('a failed connection retains its saved key reference for a retry', async () => {
    const f = fixture(); f.bridge.connect = async () => { throw new Error('Unavailable'); };
    await assert.rejects(connectConfiguration(f.bridge, f.options));
    assert.equal(f.settings.keys['test-fingerprint'], 'new-id');
    await assert.rejects(connectConfiguration(f.bridge, f.options));
    assert.equal(f.calls.filter(call => call === 'saved key').length, 1);
});

test('an empty key on a new setup stops before creating or replacing profiles', async () => {
    const f = fixture(); f.bridge.preserveProfile = () => assert.fail('No profile should be created');
    await assert.rejects(connectConfiguration(f.bridge, { ...f.options, typedKey: '' }), /Enter/);
    assert.equal(f.calls.length, 0);
});

test('cancelling while settings are being saved rolls back rather than activating', async () => {
    const f = fixture(); let active = true;
    const prepare = f.bridge.prepare; f.bridge.prepare = async (...args) => { await prepare(...args); active = false; };
    await assert.rejects(connectConfiguration(f.bridge, { ...f.options, active: () => active }), /cancelled/);
    assert.equal(f.current().url, f.initial.url);
    assert.equal(f.calls.includes('saved key'), false);
});

test('legacy setup handles Additional Parameters before their dialog has been opened', async () => {
    const settings = { custom_url: 'https://previous.invalid/v1', custom_model: 'previous', custom_include_headers: 'X-Old: value' };
    const controls = new Map([
        ['#custom_api_url_text', { type: 'text', value: '', dispatchEvent() { settings.custom_url = this.value; } }],
        ['#custom_model_id', { type: 'text', value: '', dispatchEvent() { settings.custom_model = this.value; } }],
        ['#custom_prompt_post_processing', { type: 'select', value: '', dispatchEvent() {} }],
    ]);
    const ctx = { chatCompletionSettings: settings, saveSettingsDebounced() {} };
    const bridge = createBridge(() => ctx, { querySelector: selector => controls.get(selector) ?? null }, null, async () => [{ SECRET_KEYS: { CUSTOM: 'api_key_custom' } }, {}]);
    await bridge.prepare({ id: 'model-a' }, 'reasoning_effort: low');
    assert.equal(settings.custom_url, API_ROOT);
    assert.equal(settings.custom_include_headers, '');
    assert.equal(settings.custom_include_body, 'reasoning_effort: low');
});

test('a restored non-chat API reconnects through its own native handler', async () => {
    let chatConnections = 0;
    let nativeConnections = 0;
    const ctx = {
        mainApi: 'koboldhorde', onlineStatus: 'no_connection',
        SlashCommandParser: { commands: { api: { callback: async () => 'koboldhorde' } } },
        CONNECT_API_MAP: { koboldhorde: { button: '#horde_connect' } },
    };
    const button = {
        click() { nativeConnections++; ctx.onlineStatus = 'Connected'; },
        classList: { contains: () => false },
    };
    const bridge = createBridge(() => ctx, { querySelector: selector => selector === '#horde_connect' ? button : null }, null, async () => [
        { SECRET_KEYS: { CUSTOM: 'api_key_custom' } },
        { connectChatCompletion: async () => { chatConnections++; ctx.onlineStatus = 'Connected'; } },
    ]);
    await bridge.connect();
    assert.equal(nativeConnections, 1);
    assert.equal(chatConnections, 0);
});
