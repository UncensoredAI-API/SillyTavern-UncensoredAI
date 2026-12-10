// SPDX-License-Identifier: AGPL-3.0-or-later
/* global SillyTavern */
import { PROVIDER_ID, createProviderDefinition } from './provider.js';
import { DEFAULT_STATE, availableModels, isOurEndpoint, parseFunds, recommendedSettings, reasoningBody, selectedModel } from './domain.js';
import { accountJSON, loadCatalog, refreshCatalog } from './api.js';
import { createBridge, connectConfiguration, restoreConfiguration } from './connection.js';
import { PANEL_ID, money, balanceMoney, tokens, mountPanel, renderModels, renderThinking } from './ui.js';

const SETTINGS_KEY = 'uncensoredaiProvider';
let registration = null;
let ui = null;
let bridge = null;
let catalog = { models: [], updatedAt: null };
let models = [];
let authorizedIds = null;
let catalogReady = null;
let sessionKey = '';
let busy = false;
let enabled = false;
let generation = 0;
let listeners = [];

const context = () => SillyTavern.getContext();
function settings() {
    const storage = context().extensionSettings;
    storage[SETTINGS_KEY] ??= structuredClone(DEFAULT_STATE);
    return storage[SETTINGS_KEY];
}
const save = () => context().saveSettingsDebounced();
const model = () => selectedModel(models, settings().model);
const choice = () => settings().efforts?.[model()?.id] ?? 'auto';

function status(text, error = false) {
    if (!ui) return;
    ui.status.textContent = text;
    ui.status.classList.toggle('uncensoredai-error', error);
}

function render() {
    if (!ui) return;
    const current = model();
    renderModels(ui, models, current);
    renderThinking(ui, current, choice());
    const recommendation = current ? recommendedSettings(current) : null;
    ui.limits.textContent = current ? `Context ${tokens(current.context)} · Output limit ${tokens(current.maxOutput)}${current.vision ? ' · Image input' : ''}` : 'Loading model information…';
    ui.prices.textContent = current ? `USD / 1M tokens: input ${money(current.prices.input)} · cached ${money(current.prices.cached)} · output ${money(current.prices.output)}${current.tiered ? ' · Tiered pricing; see website' : ''}` : '';
    ui.dated.textContent = catalog.updatedAt ? `Published prices updated ${new Date(catalog.updatedAt).toLocaleDateString()}` : '';
    ui.recommendation.checked = settings().applyRecommended;
    ui.settingsNote.textContent = recommendation ? `${tokens(recommendation.context)} context · ${tokens(recommendation.output)} reply tokens · streaming on` : '';
    ui.connectButton.disabled = busy || !current;
    ui.restoreButton.disabled = busy || !settings().previous;
    ui.refreshButton.disabled = busy;
    ui.model.disabled = busy;
    ui.key.disabled = busy;
    ui.thinking.disabled = busy || !current?.efforts.length;
    ui.recommendation.disabled = busy;
}

async function exclusive(task) {
    if (busy) return;
    busy = true; render();
    try { await task(); }
    catch (error) { status(error.message || 'The operation did not complete.', true); }
    finally { busy = false; if (enabled) render(); }
}

function showFunds(funds) {
    if (!ui) return;
    ui.balance.textContent = `Available ${balanceMoney(funds.available)}`;
    const details = [`Paid ${balanceMoney(funds.paid)}`, `Promo ${balanceMoney(funds.promotional)}`, `Converted credit ${balanceMoney(funds.affiliate)}`];
    if (funds.pending) details.push(`${funds.pending} unsettled requests`);
    if (funds.needsReconciliation) details.push('Some usage is still being settled');
    if (funds.observedAt) details.push(`Updated ${new Date(funds.observedAt).toLocaleTimeString()}`);
    ui.balanceDetails.textContent = details.join(' · ');
}

async function hashKey(key) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function connect() {
    const epoch = generation;
    await exclusive(async () => {
        await catalogReady;
        const typed = ui.key.value.trim();
        const key = typed || sessionKey;
        status('Connecting…');
        if (key) {
            const [modelResponse, balanceResponse] = await Promise.allSettled([accountJSON('models', key), accountJSON('balance', key)]);
            if (!enabled || epoch !== generation) throw new Error('Connection was cancelled.');
            if (modelResponse.status === 'rejected') throw modelResponse.reason;
            if (typed) { ui.balance.textContent = 'Balance not checked'; ui.balanceDetails.textContent = ''; }
            const available = availableModels(modelResponse.value, catalog);
            if (!available.length) throw new Error('This key has no available models.');
            authorizedIds = available.map(item => item.id);
            models = available;
            settings().model = selectedModel(models, settings().model).id;
            try {
                if (balanceResponse.status === 'fulfilled') showFunds(parseFunds(balanceResponse.value));
                else ui.balanceDetails.textContent = 'Balance could not be refreshed. You can still connect.';
            } catch { ui.balanceDetails.textContent = 'Balance could not be refreshed. You can still connect.'; }
        }
        const current = model();
        if (!current) throw new Error('Choose a model.');
        const managed = reasoningBody(bridge.currentBody(), current, choice(), settings().managedReasoning, SillyTavern.libs.yaml);
        await connectConfiguration(bridge, {
            settings: settings(), model: current, body: managed.body, managed: managed.managed,
            params: settings().applyRecommended ? recommendedSettings(current) : null,
            typedKey: typed || sessionKey, keyHash: key ? await hashKey(key) : null,
            active: () => enabled && epoch === generation,
        });
        if (!enabled || epoch !== generation) return;
        sessionKey = key;
        ui.key.value = '';
        ui.key.placeholder = 'Saved key selected';
        save();
        status(`Connected · ${current.name}`);
    }).finally(save);
}

async function restore() {
    await exclusive(async () => {
        status('Restoring previous connection…');
        await restoreConfiguration(bridge, settings());
        save(); status('Previous connection restored');
    });
}

async function refreshBalance() {
    await exclusive(async () => {
        const key = ui.key.value.trim() || sessionKey;
        if (!key) { ui.balanceDetails.textContent = 'Paste your key to refresh the balance. Connect can reuse your saved key.'; return; }
        try { showFunds(parseFunds(await accountJSON('balance', key))); }
        catch (error) { if (ui) ui.balanceDetails.textContent = error.message; }
    });
}

function onRequest(request, requestContext) {
    if (!enabled || !isOurEndpoint(request?.custom_url) || request.chat_completion_source !== 'custom') return;
    if (requestContext?.customProviderId && registration && requestContext.customProviderId !== registration.id) return;
    const current = models.find(item => item.id === request.model) ?? catalog.models.find(item => item.id === request.model);
    const value = reasoningBody(request.custom_include_body, current, settings().efforts?.[request.model] ?? 'auto', settings().managedReasoning, SillyTavern.libs.yaml);
    request.custom_include_body = value.body;
}

export function onActivate() {
    if (enabled) return;
    enabled = true; const epoch = ++generation;
    const ctx = context();
    const stored = settings(); stored.efforts ??= {}; stored.keys ??= {};
    if (ctx.customProviders?.apiVersion === 1) registration = ctx.customProviders.register(PROVIDER_ID, createProviderDefinition());
    bridge = createBridge(context, document, registration?.id ?? null);
    ui = mountPanel({
        connect, restore, refresh: refreshBalance,
        chooseModel: id => { settings().model = id; save(); render(); },
        chooseEffort: value => { if (model()) settings().efforts[model().id] = value; save(); },
        chooseRecommended: value => { settings().applyRecommended = value; save(); },
    });
    if (stored.keyId) ui.key.placeholder = 'Saved key selected. Paste a key to replace it.';
    render();
    const type = ctx.eventTypes.CHAT_COMPLETION_SETTINGS_READY;
    ctx.eventSource.on(type, onRequest); listeners.push([type, onRequest]);
    catalogReady = loadCatalog().then(value => {
        if (!enabled || epoch !== generation) return;
        catalog = value; models = value.models; render();
        void refreshCatalog().then(fresh => {
            if (!enabled || epoch !== generation) return;
            catalog = fresh;
            models = authorizedIds ? authorizedIds.map(id => fresh.models.find(item => item.id === id) ?? models.find(item => item.id === id)).filter(Boolean) : fresh.models;
            render();
        }).catch(() => {});
    }).catch(() => { status('Model details could not load. Reload the page and try again.', true); });
}

export function onDisable() {
    enabled = false; generation++;
    for (const [type, callback] of listeners) context().eventSource.removeListener(type, callback);
    listeners = [];
    registration?.unregister(); registration = null;
    document.getElementById(PANEL_ID)?.remove(); ui = null;
    sessionKey = ''; busy = false; authorizedIds = null;
}
