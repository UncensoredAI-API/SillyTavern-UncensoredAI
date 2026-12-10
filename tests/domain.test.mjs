import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import YAML from 'yaml';
import { API_ROOT, DEFAULT_STATE, availableModels, isOurEndpoint, parseCatalog, parseFunds, reasoningBody, recommendedSettings, selectedModel, uniqueProfileName } from '../domain.js';

const raw = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url)));
const catalog = parseCatalog(raw);
const deepseek = catalog.models.find(model => model.id.includes('Fast'));
const gemma = catalog.models.find(model => model.id.startsWith('Gemma'));

test('published prices keep their units, missing values, and genuine zero', () => {
    assert.equal(deepseek.prices.input, 0.1755);
    const changed = structuredClone(raw);
    changed.models[0].pricing.input_per_million = 0;
    changed.models[0].pricing.cached_input_per_million = null;
    const first = parseCatalog(changed).models[0];
    assert.equal(first.prices.input, 0);
    assert.equal(first.prices.cached, null);
});

test('API availability removes missing models and deduplicates IDs', () => {
    const result = availableModels({ data: [{ id: deepseek.id }, { id: deepseek.id }, { id: 'new-model' }, {}] }, catalog);
    assert.equal(result.length, 2);
    assert.equal(result[0].name, deepseek.name);
    assert.equal(result[1].context, null);
    assert.equal(result[1].prices.input, null);
    assert.equal(result[1].efforts.length, 0);
});

test('selection keeps an available saved model and otherwise chooses a valid one', () => {
    assert.equal(selectedModel(catalog.models, gemma.id).id, gemma.id);
    assert.equal(selectedModel([gemma], 'removed').id, gemma.id);
});

test('recommendations respect model limits and Kimi output requirements', () => {
    assert.deepEqual(recommendedSettings(deepseek), { context: 32768, output: 4096, stream: true });
    const kimi = catalog.models.find(model => model.id.startsWith('Kimi'));
    assert.equal(recommendedSettings(kimi).output, 16000);
    for (const model of catalog.models) {
        const result = recommendedSettings(model);
        assert.ok(result.context <= model.context);
        assert.ok(result.output <= model.maxOutput);
        assert.ok(result.output < result.context);
    }
});

test('Gemma, Qwen, and MiMo have no invented thinking levels', () => {
    for (const model of catalog.models.filter(item => /^(Gemma|Qwen|MiMo)/.test(item.id))) {
        assert.deepEqual(model.efforts, []);
        assert.equal(reasoningBody('', model, 'high', null, YAML).body, '');
    }
});

test('thinking choices reach Additional Parameters, and unrelated fields survive', () => {
    const result = reasoningBody('top_k: 20', deepseek, 'low', null, YAML);
    assert.deepEqual(YAML.parse(result.body), { top_k: 20, reasoning_effort: 'low' });
    assert.deepEqual(result.managed, { model: deepseek.id, value: 'low' });
});

test('a model change removes an owned thinking parameter on an unsupported model', () => {
    const first = reasoningBody('top_k: 20', deepseek, 'low', null, YAML);
    const next = reasoningBody(first.body, gemma, 'low', first.managed, YAML);
    assert.deepEqual(YAML.parse(next.body), { top_k: 20 });
    assert.equal(next.managed, null);
});

test('an explicit advanced thinking parameter wins over panel settings', () => {
    const text = 'reasoning_effort: high\ntemperature: 0.8';
    assert.equal(reasoningBody(text, deepseek, 'low', null, YAML).body, text);
});

test('Auto removes only the parameter previously managed by the extension', () => {
    const result = reasoningBody('reasoning_effort: low\ntop_p: 0.9', deepseek, 'auto', { value: 'low' }, YAML);
    assert.deepEqual(YAML.parse(result.body), { top_p: 0.9 });
});

test('YAML lists are preserved, malformed additional parameters are rejected', () => {
    const result = reasoningBody('- top_k: 5\n- top_p: 0.8', deepseek, 'high', null, YAML);
    assert.deepEqual(YAML.parse(result.body), [{ top_k: 5, reasoning_effort: 'high' }, { top_p: 0.8 }]);
    assert.throws(() => reasoningBody('123', deepseek, 'low', null, YAML));
});

test('balance uses total_available and keeps each fund bucket distinct', () => {
    const result = parseFunds({ object: 'balance', schema_version: 1, currency: 'USD', balance: -1, total_available: 4, promotional_available: 3, affiliate_credit_available: 1, promotional_reserved: 2, affiliate_credit_reserved: 0, unsettled_requests: 0 });
    assert.equal(result.available, 4);
    assert.equal(result.paid, -1);
    assert.equal(result.promotional, 3);
    assert.equal(result.affiliate, 1);
    assert.equal(result.pending, 0);
    assert.equal(parseFunds({ object: 'balance', schema_version: 1, currency: 'USD', total_available: 0 }).paid, null);
    assert.throws(() => parseFunds({ object: 'balance', schema_version: 1, currency: 'USD' }));
});

test('request adaptation is limited to exact UncensoredAI API roots', () => {
    assert.ok(isOurEndpoint(API_ROOT));
    assert.ok(isOurEndpoint('https://uncensoredai.click/v1/'));
    for (const url of ['https://api.uncensoredai.click.evil/v1', 'http://api.uncensoredai.click/v1', API_ROOT + '?x=1', 'https://other.invalid/v1']) assert.equal(isOurEndpoint(url), false);
});

test('profile naming never overwrites an existing profile', () => {
    assert.equal(uniqueProfileName('UncensoredAI', [{ name: 'UncensoredAI' }, { name: 'UncensoredAI (2)' }]), 'UncensoredAI (3)');
    assert.equal(DEFAULT_STATE.applyRecommended, true);
});
