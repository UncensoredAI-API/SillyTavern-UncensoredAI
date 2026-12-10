// SPDX-License-Identifier: AGPL-3.0-or-later
import { createProviderDefinition } from './provider.js';
import { CUSTOM_FIELDS, CUSTOM_SELECTORS, PARAM_FIELDS, isOurEndpoint, uniqueProfileName } from './domain.js';

export function createBridge(getContext, document, providerId, loadModules = () => Promise.all([import('/scripts/secrets.js'), import('/scripts/openai.js')])) {
    let modules;
    const ctx = () => getContext();
    const field = selector => document.querySelector(selector);
    const set = (selector, value, event = 'input') => {
        const element = field(selector);
        if (!element) throw new Error('A SillyTavern connection control is missing. Reload the page and try again.');
        if (element.type === 'checkbox') element.checked = Boolean(value);
        else element.value = String(value ?? '');
        element.dispatchEvent(new Event(event, { bubbles: true }));
    };
    const command = async (name, value = '', args = {}) => {
        const callback = ctx().SlashCommandParser?.commands?.[name]?.callback;
        if (!callback) throw new Error(`SillyTavern's ${name} command is unavailable.`);
        return String(await callback({ quiet: 'true', ...args }, value) ?? '');
    };
    const setCustom = values => {
        for (const name of CUSTOM_FIELDS) {
            if (field(CUSTOM_SELECTORS[name])) set(CUSTOM_SELECTORS[name], values[name], name === 'custom_prompt_post_processing' ? 'change' : 'input');
            else ctx().chatCompletionSettings[name] = values[name];
        }
        ctx().saveSettingsDebounced();
    };
    const load = async () => {
        modules ??= loadModules();
        const [secrets, openai] = await modules;
        return { secrets, openai, key: secrets.SECRET_KEYS.CUSTOM };
    };
    const profiles = () => ctx().extensionSettings.connectionManager?.profiles ?? [];
    const isUs = () => ctx().mainApi === 'openai' && ctx().chatCompletionSettings.chat_completion_source === 'custom'
        && isOurEndpoint(ctx().chatCompletionSettings.custom_url);
    const setSelectedProfile = id => {
        const manager = ctx().extensionSettings.connectionManager;
        if (!manager || !profiles().some(profile => profile.id === id)) return;
        manager.selectedProfile = id;
        const select = field('#connection_profiles');
        if (select) select.value = id;
        ctx().saveSettingsDebounced();
    };

    return {
        isUs,
        async capture() {
            const { secrets, openai, key } = await load();
            await secrets.readSecretState();
            const settings = ctx().chatCompletionSettings;
            return {
                api: await command('api'), model: await command('model'),
                connected: ctx().onlineStatus !== 'no_connection',
                custom: Object.fromEntries(CUSTOM_FIELDS.map(name => [name, settings[name] ?? ''])),
                params: Object.fromEntries(Object.keys(PARAM_FIELDS).map(name => [name, settings[name]])),
                customKeyId: secrets.secret_state[key]?.find(entry => entry.active)?.id ?? null,
                atomic: openai.captureCurrentCustomConnection ? openai.captureCurrentCustomConnection() : null,
                profileId: ctx().extensionSettings.connectionManager?.selectedProfile ?? null,
            };
        },
        async preserveProfile(snapshot) {
            if (!ctx().SlashCommandParser?.commands?.['profile-create']) return;
            if (snapshot.profileId && profiles().some(profile => profile.id === snapshot.profileId)) return;
            const name = uniqueProfileName('Before UncensoredAI', profiles());
            if (await command('profile-create', name)) snapshot.profileId = profiles().find(profile => profile.name === name)?.id ?? null;
        },
        pauseAutoConnect() {
            const element = field('#auto-connect-checkbox');
            const enabled = element?.checked === true;
            if (enabled) set('#auto-connect-checkbox', false, 'change');
            return () => { if (enabled) set('#auto-connect-checkbox', true, 'change'); };
        },
        assertReady() {
            if (field('#api_key_custom')?.value?.trim()) throw new Error('Save or clear the unsaved key in API Connections first.');
        },
        async keyExists(id) {
            const { secrets, key } = await load();
            await secrets.readSecretState();
            return Boolean(id && secrets.secret_state[key]?.some(entry => entry.id === id));
        },
        async prepare(model, body) {
            const { openai } = await load();
            const values = { ...createProviderDefinition().defaults, custom_model: model.id, custom_include_body: body };
            if (ctx().customProviders?.apiVersion === 1 && openai.restoreCustomConnection) {
                openai.restoreCustomConnection({
                    version: 1, settings: values, provider: { id: providerId, label: 'UncensoredAI' },
                    models: createProviderDefinition().models, auth: { mode: 'bearer', required: true }, credential: { mode: 'unbound' },
                }, 'UncensoredAI setup');
            } else {
                setCustom(values);
            }
        },
        async saveKey(typedKey, reuseId) {
            const { secrets, key } = await load();
            if (reuseId) return reuseId;
            const id = await secrets.writeSecret(key, typedKey, 'UncensoredAI');
            if (!id) throw new Error('SillyTavern could not save this key.');
            return id;
        },
        async bind(id) {
            const { secrets, openai, key } = await load();
            if (ctx().customProviders?.apiVersion === 1 && openai.bindCustomCredential) await openai.bindCustomCredential(key, id);
            else {
                await secrets.rotateSecret(key, id);
                if (!secrets.secret_state[key]?.some(entry => entry.id === id && entry.active)) throw new Error('SillyTavern could not select the saved key.');
            }
        },
        async activate(model, params) {
            await command('api', 'custom');
            await command('model', model.id);
            if (params) {
                set('#openai_max_context', params.context);
                set('#openai_max_tokens', params.output);
                set('#stream_toggle', params.stream, 'change');
                const after = ctx().chatCompletionSettings;
                if (Number(after.openai_max_context) !== params.context || Number(after.openai_max_tokens) !== params.output) {
                    throw new Error('SillyTavern did not accept the recommended limits. Turn off recommended settings and try again.');
                }
            }
        },
        async connect() {
            const { openai } = await load();
            if (ctx().mainApi === 'openai' && openai.connectChatCompletion) await openai.connectChatCompletion();
            else {
                const button = ctx().CONNECT_API_MAP?.[await command('api')]?.button;
                if (!button) throw new Error('The connection button is unavailable.');
                field(button).click();
                await new Promise(resolve => setTimeout(resolve, 150));
                const start = Date.now();
                while (field(button)?.classList.contains('disabled') && Date.now() - start < 20000) await new Promise(resolve => setTimeout(resolve, 150));
            }
            if (ctx().onlineStatus === 'no_connection') throw new Error('SillyTavern could not connect. Check that its server can reach the API.');
        },
        async saveOwnProfile(name) {
            if (!ctx().SlashCommandParser?.commands?.['profile-create']) return null;
            const existing = name && profiles().find(profile => profile.name === name);
            if (existing) {
                setSelectedProfile(existing.id);
                await command('profile-update');
                return existing.name;
            }
            const next = uniqueProfileName('UncensoredAI', profiles());
            return await command('profile-create', next) || null;
        },
        async restore(snapshot) {
            const { secrets, openai, key } = await load();
            if (snapshot.atomic && openai.restoreCustomConnection) {
                openai.restoreCustomConnection(snapshot.atomic, 'UncensoredAI restore');
            } else {
                setCustom(snapshot.custom);
                {
                    let id = snapshot.customKeyId;
                    if (!id) id = await secrets.writeSecret(key, '', 'Previous connection (no key)', { allowEmpty: true });
                    if (!id) throw new Error('The previous key selection could not be restored.');
                    await secrets.readSecretState();
                    if (!secrets.secret_state[key]?.some(entry => entry.id === id)) throw new Error('The previous key no longer exists. Choose its key in API Connections.');
                    await secrets.rotateSecret(key, id);
                    snapshot.customKeyId = id;
                }
            }
            await command('api', snapshot.api);
            if (snapshot.model) await command('model', snapshot.model);
            for (const [name, selector] of Object.entries(PARAM_FIELDS)) {
                if (snapshot.params[name] !== undefined) set(selector, snapshot.params[name], name === 'stream_openai' ? 'change' : 'input');
            }
            setSelectedProfile(snapshot.profileId);
            if (snapshot.connected) {
                try { await this.connect(); }
                catch { return { reconnected: false }; }
            }
            return { reconnected: snapshot.connected };
        },
        currentBody() { return isUs() ? ctx().chatCompletionSettings.custom_include_body ?? '' : ''; },
    };
}

export async function connectConfiguration(bridge, { settings, model, body, managed, params, typedKey, keyHash, active = () => true }) {
    const check = () => { if (!active()) throw new Error('Connection was cancelled.'); };
    bridge.assertReady();
    settings.keys ??= {};
    const candidate = typedKey ? settings.keys[keyHash] ?? (settings.keyHash === keyHash ? settings.keyId : null) : settings.keyId;
    const reuse = await bridge.keyExists(candidate) ? candidate : null;
    if (!typedKey && !reuse) throw new Error('Enter your UncensoredAI API key.');
    const before = await bridge.capture();
    check();
    if (!bridge.isUs()) {
        await bridge.preserveProfile(before);
        settings.previous = before;
    }
    const resume = bridge.pauseAutoConnect();
    let changed = false;
    let canResume = true;
    try {
        check();
        changed = true;
        await bridge.prepare(model, body);
        check();
        const id = await bridge.saveKey(typedKey, reuse);
        if (typedKey) settings.keys[keyHash] = id;
        check();
        await bridge.bind(id);
        check();
        await bridge.activate(model, params);
        await bridge.connect();
        check();
        settings.keyId = id;
        if (typedKey) settings.keyHash = keyHash;
        settings.managedReasoning = managed;
        settings.profileName = await bridge.saveOwnProfile(settings.profileName);
    } catch (error) {
        if (changed) {
            try { await bridge.restore(before); }
            catch { canResume = false; throw new Error(`${error.message} Previous setup could not be fully restored. Open API Connections.`); }
        }
        throw error;
    } finally { if (canResume) resume(); }
}

export async function restoreConfiguration(bridge, settings) {
    if (!settings.previous) throw new Error('There is no previous connection to restore.');
    bridge.assertReady();
    const resume = bridge.pauseAutoConnect();
    await bridge.restore(settings.previous);
    resume();
}
