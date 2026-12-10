import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../catalog.json', import.meta.url);
const current = JSON.parse(readFileSync(file, 'utf8'));
const response = await fetch(current.source, { headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 UncensoredAI-Catalog' }, signal: AbortSignal.timeout(15000) });
if (!response.ok) throw new Error(`Catalog returned HTTP ${response.status}.`);
const body = await response.json();
if (body.code !== 0 || !Array.isArray(body.data?.groups)) throw new Error('Invalid public catalog.');
const references = new Map(current.models.map(model => [model.id, model]));
const models = [];
for (const group of body.data.groups) for (const item of group.models ?? []) {
    if (!item.pricing || item.pricing.billing_mode !== 'token' || typeof item.name !== 'string') continue;
    if (models.some(model => model.id === item.name)) continue;
    const reference = references.get(item.name) ?? { id: item.name, name: item.name, context_window: null, max_output_tokens: null, recommended_output_tokens: null, reasoning_efforts: [], vision: false };
    const price = name => {
        const value = item.pricing[name];
        if (value == null) return null;
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error('Invalid published price.');
        return value * 1000000;
    };
    models.push({ ...reference, pricing: { input_per_million: price('input_price'), cached_input_per_million: price('cache_read_price'), output_per_million: price('output_price') }, pricing_tiers: item.pricing.intervals ?? [] });
}
if (!models.length) throw new Error('The public catalog is empty.');
writeFileSync(file, JSON.stringify({ ...current, updated_at: new Date().toISOString(), models }, null, 2) + '\n');
console.log(`Updated ${models.length} published model prices. Limits and thinking profiles retain their documented references.`);
