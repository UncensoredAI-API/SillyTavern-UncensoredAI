// SPDX-License-Identifier: AGPL-3.0-or-later
/* global SillyTavern */

import { API_ROOT, DEFAULT_MODEL, LINKS, PROVIDER_ID, createProviderDefinition } from './provider.js';

const PANEL_ID = 'uncensoredai-provider-setup';
let registration = null;

function externalLink(url, text) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = text;
    return link;
}

function copyField(labelText, value) {
    const row = document.createElement('div');
    row.className = 'uncensoredai-copy-field';

    const label = document.createElement('label');
    label.textContent = labelText;
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'text_pole';
    input.value = value;
    input.readOnly = true;
    label.append(input);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'menu_button';
    button.textContent = 'Copy';
    button.setAttribute('aria-label', `Copy ${labelText}`);

    const status = document.createElement('span');
    status.className = 'uncensoredai-copy-status';
    status.setAttribute('role', 'status');
    button.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(value);
            status.textContent = 'Copied';
        } catch {
            input.focus();
            input.select();
            status.textContent = 'Select and copy the value above.';
        }
    });

    row.append(label, button, status);
    return row;
}

function showManualSetup() {
    if (document.getElementById(PANEL_ID)) return;
    const container = document.getElementById('extensions_settings2')
        ?? document.getElementById('extensions_settings');
    if (!container) throw new Error('UncensoredAI could not find the extension settings panel.');

    const panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.className = 'inline-drawer';

    const header = document.createElement('div');
    header.className = 'inline-drawer-toggle inline-drawer-header';
    const title = document.createElement('b');
    title.textContent = 'UncensoredAI';
    const icon = document.createElement('div');
    icon.className = 'inline-drawer-icon fa-solid fa-circle-chevron-down down';
    header.append(title, icon);

    const content = document.createElement('div');
    content.className = 'inline-drawer-content uncensoredai-setup';
    const explanation = document.createElement('p');
    explanation.textContent = 'This SillyTavern version uses manual setup. In API Connections, choose Chat Completion, then Custom (OpenAI-compatible). Paste the endpoint below and enter your UncensoredAI API key. Click Connect, choose a model, then use Test Message.';
    const upgrade = document.createElement('p');
    upgrade.textContent = 'SillyTavern 1.20.0 or a supporting staging build adds UncensoredAI to the Chat Completion Source list automatically.';
    const links = document.createElement('div');
    links.className = 'uncensoredai-links';
    links.append(
        externalLink(LINKS.keys, 'Get an API key'),
        externalLink(LINKS.documentation, 'Setup guide'),
        externalLink(LINKS.support, 'Support'),
    );
    content.append(
        explanation,
        copyField('API endpoint', API_ROOT),
        copyField('Suggested model', DEFAULT_MODEL),
        upgrade,
        links,
    );
    panel.append(header, content);
    container.append(panel);
}

export function onActivate() {
    if (registration) return;
    const { customProviders } = SillyTavern.getContext();
    if (customProviders?.apiVersion === 1) {
        registration = customProviders.register(PROVIDER_ID, createProviderDefinition());
        document.getElementById(PANEL_ID)?.remove();
    } else {
        showManualSetup();
    }
}

export function onDisable() {
    registration?.unregister();
    registration = null;
    document.getElementById(PANEL_ID)?.remove();
}
