import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { API_ROOT, DEFAULT_MODEL } from '../provider.js';

class Element {
    children = [];
    attributes = {};
    listeners = {};
    textContent = '';
    append(...children) {
        for (const child of children) {
            child.parent = this;
            this.children.push(child);
        }
    }
    remove() {
        this.parent.children = this.parent.children.filter(child => child !== this);
    }
    setAttribute(name, value) { this.attributes[name] = value; }
    addEventListener(name, handler) { this.listeners[name] = handler; }
    focus() { this.focused = true; }
    select() { this.selected = true; }
}

function descendants(element) {
    return [element, ...element.children.flatMap(descendants)];
}

let container;
let context;
let calls;
let copied;
let sequence = 0;
const savedGlobals = new Map();

beforeEach(() => {
    for (const name of ['document', 'navigator', 'SillyTavern', 'fetch']) {
        savedGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    }
    container = new Element();
    container.id = 'extensions_settings2';
    calls = [];
    copied = [];
    context = {
        customProviders: {
            apiVersion: 1,
            register(id, definition) {
                calls.push({ action: 'register', id, definition });
                return { unregister() { calls.push({ action: 'unregister' }); } };
            },
            select() { assert.fail('Activation must not select a connection.'); },
        },
        get secrets() { assert.fail('The extension must not read credentials.'); },
        saveSettingsDebounced() { assert.fail('Activation must not change connection settings.'); },
    };
    const globals = {
        document: {
            getElementById(id) { return descendants(container).find(element => element.id === id) ?? null; },
            createElement(tagName) { return Object.assign(new Element(), { tagName }); },
        },
        navigator: { clipboard: { async writeText(value) { copied.push(value); } } },
        SillyTavern: { getContext() { return context; } },
        fetch() { assert.fail('The extension must not send requests.'); },
    };
    for (const [name, value] of Object.entries(globals)) {
        Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    }
});

afterEach(() => {
    for (const [name, descriptor] of savedGlobals) {
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else delete globalThis[name];
    }
});

function load() {
    return import(`${new URL('../index.js', import.meta.url).href}?test=${++sequence}`);
}

test('activation exposes UncensoredAI without selecting, connecting, or reading credentials', async () => {
    const extension = await load();
    assert.equal(calls.length, 0, 'Importing the extension must not activate a connection.');
    extension.onActivate();
    assert.equal(calls.length, 1);
    const { id, definition } = calls[0];
    assert.equal(id, 'uncensoredai');
    assert.equal(definition.label, 'UncensoredAI');
    assert.equal(definition.defaults.custom_url, API_ROOT);
    assert.equal(definition.models.mode, 'discover');
    assert.deepEqual(definition.auth, { mode: 'bearer', required: true });
    assert.equal(container.children.length, 0);
});

test('activate and enable hooks can both run without duplicate providers', async () => {
    const extension = await load();
    extension.onActivate();
    extension.onActivate();
    assert.equal(calls.length, 1);
});

test('disable removes the provider once and allows a later enable', async () => {
    const extension = await load();
    extension.onActivate();
    extension.onDisable();
    extension.onDisable();
    extension.onActivate();
    assert.deepEqual(calls.map(call => call.action), ['register', 'unregister', 'register']);
});

test('the stable-version helper copies only public connection values on a user click', async () => {
    context.customProviders = undefined;
    const extension = await load();
    extension.onActivate();
    assert.equal(copied.length, 0);
    const inputs = descendants(container).filter(element => element.tagName === 'input');
    assert.deepEqual(inputs.map(input => input.value), [API_ROOT, DEFAULT_MODEL]);
    assert.ok(inputs.every(input => input.readOnly));
    const buttons = descendants(container).filter(element => element.tagName === 'button');
    await buttons[0].listeners.click();
    await buttons[1].listeners.click();
    assert.deepEqual(copied, [API_ROOT, DEFAULT_MODEL]);
    assert.equal(calls.length, 0);
});

test('a denied clipboard request leaves a selectable value and an explanation', async () => {
    context.customProviders = undefined;
    navigator.clipboard.writeText = async () => { throw new Error('Clipboard denied'); };
    const extension = await load();
    extension.onActivate();
    const button = descendants(container).find(element => element.tagName === 'button');
    await button.listeners.click();
    const input = descendants(container).find(element => element.tagName === 'input');
    assert.equal(input.selected, true);
    assert.ok(descendants(container).some(element => element.textContent === 'Select and copy the value above.'));
});

test('the manual setup panel is not duplicated and disappears on disable', async () => {
    context.customProviders = undefined;
    const extension = await load();
    extension.onActivate();
    extension.onActivate();
    assert.equal(container.children.length, 1);
    extension.onDisable();
    extension.onDisable();
    assert.equal(container.children.length, 0);
});

test('provider registration replaces a previously mounted manual setup panel', async () => {
    const api = context.customProviders;
    context.customProviders = undefined;
    const extension = await load();
    extension.onActivate();
    context.customProviders = api;
    extension.onActivate();
    assert.equal(container.children.length, 0);
    assert.equal(calls.length, 1);
});
