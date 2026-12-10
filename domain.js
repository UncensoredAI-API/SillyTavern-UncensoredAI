// SPDX-License-Identifier: AGPL-3.0-or-later
import { API_ROOT, DEFAULT_MODEL } from './provider.js';

const amount = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
const positiveInt = value => Number.isSafeInteger(value) && value > 0 ? value : null;

export function parseCatalog(body) {
    if (body?.schema_version !== 1 || !Array.isArray(body.models)) throw new Error('Model information is unavailable.');
    return {
        updatedAt: typeof body.updated_at === 'string' ? body.updated_at : null,
        models: body.models.filter(model => typeof model?.id === 'string' && model.id).map(model => ({
            id: model.id,
            name: typeof model.name === 'string' ? model.name : model.id,
            context: positiveInt(model.context_window),
            maxOutput: positiveInt(model.max_output_tokens),
            recommendedOutput: positiveInt(model.recommended_output_tokens),
            efforts: Array.isArray(model.reasoning_efforts) ? model.reasoning_efforts.filter(e => ['low', 'high', 'max'].includes(e)) : [],
            vision: model.vision === true,
            prices: {
                input: amount(model.pricing?.input_per_million),
                cached: amount(model.pricing?.cached_input_per_million),
                output: amount(model.pricing?.output_per_million),
            },
            tiered: Array.isArray(model.pricing_tiers) && model.pricing_tiers.length > 0,
        })),
    };
}

export function availableModels(body, catalog) {
    if (!Array.isArray(body?.data)) throw new Error('The API did not return a model list.');
    const references = new Map(catalog.models.map(model => [model.id, model]));
    const seen = new Set();
    return body.data.filter(model => typeof model?.id === 'string' && model.id && !seen.has(model.id) && seen.add(model.id))
        .map(model => references.get(model.id) ?? {
            id: model.id, name: model.display_name || model.id, context: null, maxOutput: null,
            recommendedOutput: null, efforts: [], vision: false, prices: { input: null, cached: null, output: null }, tiered: false,
        });
}

export function selectedModel(models, savedId) {
    return models.find(model => model.id === savedId)
        ?? models.find(model => model.id === DEFAULT_MODEL)
        ?? models[0];
}

export function recommendedSettings(model) {
    const output = Math.min(model.recommendedOutput ?? 4096, model.maxOutput ?? 4096);
    const context = Math.min(Math.max(32768, output * 2), model.context ?? 32768);
    return { context, output: Math.min(output, Math.max(1, context - 1024)), stream: true };
}

export function parseFunds(body) {
    if (body?.object !== 'balance' || body.schema_version !== 1 || body.currency !== 'USD' || amount(body.total_available) === null) {
        throw new Error('The API did not return an account balance.');
    }
    return {
        available: body.total_available,
        paid: typeof body.balance === 'number' && Number.isFinite(body.balance) ? body.balance : null,
        promotional: amount(body.promotional_available), affiliate: amount(body.affiliate_credit_available),
        reserved: amount(body.promotional_reserved), affiliateReserved: amount(body.affiliate_credit_reserved),
        pending: Number.isSafeInteger(body.unsettled_requests) && body.unsettled_requests >= 0 ? body.unsettled_requests : null,
        needsReconciliation: body.needs_reconciliation === true,
        observedAt: typeof body.observed_at === 'string' ? body.observed_at : null,
    };
}

export function isOurEndpoint(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && ['api.uncensoredai.click', 'uncensoredai.click'].includes(url.hostname)
            && url.pathname.replace(/\/+$/, '') === '/v1' && !url.username && !url.password && !url.search && !url.hash;
    } catch { return false; }
}

export function reasoningBody(body, model, choice, managed, yaml) {
    const text = typeof body === 'string' ? body : '';
    const parsed = text.trim() ? yaml.parse(text) : {};
    const maps = parsed == null ? [{}] : Array.isArray(parsed) ? parsed : [parsed];
    if (maps.some(map => !map || typeof map !== 'object' || Array.isArray(map))) throw new Error('Additional body parameters must be a YAML object.');
    const existing = maps.find(map => Object.hasOwn(map, 'reasoning_effort'));
    if (existing && (!managed || existing.reasoning_effort !== managed.value)) return { body: text, managed: null };
    const next = maps.map(map => ({ ...map }));
    for (const map of next) delete map.reasoning_effort;
    const effort = model?.efforts.includes(choice) ? choice : null;
    if (effort) next[0].reasoning_effort = effort;
    const empty = next.every(map => Object.keys(map).length === 0);
    return {
        body: empty ? '' : yaml.stringify(Array.isArray(parsed) ? next : next[0]),
        managed: effort ? { model: model.id, value: effort } : null,
    };
}

export function uniqueProfileName(base, profiles) {
    const names = new Set(profiles.map(profile => profile.name));
    if (!names.has(base)) return base;
    let n = 2;
    while (names.has(`${base} (${n})`)) n++;
    return `${base} (${n})`;
}

export const DEFAULT_STATE = { model: DEFAULT_MODEL, applyRecommended: true, efforts: {}, keys: {}, keyId: null, keyHash: null, previous: null, profileName: null, managedReasoning: null };
export const CUSTOM_FIELDS = ['custom_url', 'custom_model', 'custom_include_headers', 'custom_include_body', 'custom_exclude_body', 'custom_prompt_post_processing'];
export const PARAM_FIELDS = { openai_max_context: '#openai_max_context', openai_max_tokens: '#openai_max_tokens', stream_openai: '#stream_toggle' };
export const CUSTOM_SELECTORS = { custom_url: '#custom_api_url_text', custom_model: '#custom_model_id', custom_include_headers: '#custom_include_headers', custom_include_body: '#custom_include_body', custom_exclude_body: '#custom_exclude_body', custom_prompt_post_processing: '#custom_prompt_post_processing' };
export { API_ROOT };
