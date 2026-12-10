// SPDX-License-Identifier: AGPL-3.0-or-later
import { LINKS } from './provider.js';

export const PANEL_ID = 'uncensoredai-provider-setup';

export function mountPanel({ connect, restore, refresh, chooseModel, chooseEffort, chooseRecommended }) {
    const container = document.getElementById('extensions_settings2') ?? document.getElementById('extensions_settings');
    if (!container) throw new Error('The extension settings panel is unavailable.');
    const make = (tag, text, className) => {
        const element = document.createElement(tag);
        if (text) element.textContent = text;
        if (className) element.className = className;
        return element;
    };
    const panel = make('div', '', 'inline-drawer'); panel.id = PANEL_ID;
    const header = make('div', '', 'inline-drawer-toggle inline-drawer-header');
    header.append(make('b', 'UncensoredAI'), make('div', '', 'inline-drawer-icon fa-solid fa-circle-chevron-down down'));
    const content = make('div', '', 'inline-drawer-content uncensoredai-setup');
    const status = make('p', 'Ready to connect', 'uncensoredai-status'); status.setAttribute('role', 'status');
    const keyLabel = make('label', 'API key');
    const key = make('input', '', 'text_pole'); key.type = 'password'; key.autocomplete = 'off'; key.placeholder = 'Paste your UncensoredAI API key';
    keyLabel.append(key);
    const modelLabel = make('label', 'Model');
    const model = make('select', '', 'text_pole'); model.setAttribute('aria-label', 'Model'); modelLabel.append(model); model.addEventListener('change', () => chooseModel(model.value));
    const information = make('div', '', 'uncensoredai-model-info');
    const limits = make('p'); const prices = make('p'); const dated = make('small'); information.append(limits, prices, dated);
    const thinkingLabel = make('label', 'Thinking');
    const thinking = make('select', '', 'text_pole'); thinking.setAttribute('aria-label', 'Thinking'); thinkingLabel.append(thinking); thinking.addEventListener('change', () => chooseEffort(thinking.value));
    const recommendationLabel = make('label', '', 'checkbox_label');
    const recommendation = make('input'); recommendation.type = 'checkbox'; recommendation.addEventListener('change', () => chooseRecommended(recommendation.checked));
    recommendationLabel.append(recommendation, make('span', 'Use recommended chat settings'));
    const settingsNote = make('small', '', 'uncensoredai-recommendation');
    const actions = make('div', '', 'uncensoredai-actions');
    const connectButton = make('button', 'Connect', 'menu_button'); connectButton.type = 'button'; connectButton.addEventListener('click', connect);
    const restoreButton = make('button', 'Restore previous', 'menu_button'); restoreButton.type = 'button'; restoreButton.addEventListener('click', restore);
    actions.append(connectButton, restoreButton);
    const balanceRow = make('div', '', 'uncensoredai-balance-row');
    const balance = make('span', 'Balance not checked');
    const refreshButton = make('button', 'Refresh balance', 'menu_button'); refreshButton.type = 'button'; refreshButton.addEventListener('click', refresh);
    balanceRow.append(balance, refreshButton);
    const balanceDetails = make('small', '', 'uncensoredai-balance-details');
    const links = make('div', '', 'uncensoredai-links');
    for (const [url, text] of [[LINKS.keys, 'Get API key'], [LINKS.documentation, 'Guide'], [LINKS.support, 'Support']]) {
        const link = make('a', text); link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; links.append(link);
    }
    content.append(status, keyLabel, modelLabel, information, thinkingLabel, recommendationLabel, settingsNote, actions, balanceRow, balanceDetails, links);
    panel.append(header, content); container.append(panel);
    return { panel, status, key, model, limits, prices, dated, thinkingLabel, thinking, recommendation, settingsNote, connectButton, restoreButton, refreshButton, balance, balanceDetails };
}

export function renderModels(ui, models, selected) {
    ui.model.replaceChildren(...models.map(model => {
        const option = document.createElement('option'); option.value = model.id; option.textContent = model.name; return option;
    }));
    ui.model.value = selected?.id ?? '';
}

export function renderThinking(ui, model, selected) {
    const efforts = model?.efforts ?? [];
    ui.thinking.replaceChildren(...['auto', ...efforts].map(value => {
        const option = document.createElement('option'); option.value = value; option.textContent = value === 'auto' ? 'Auto (model default)' : value[0].toUpperCase() + value.slice(1); return option;
    }));
    ui.thinking.value = efforts.includes(selected) ? selected : 'auto';
    ui.thinking.disabled = !efforts.length;
}

export const money = value => value === null || value === undefined ? 'Not published' : `$${value.toLocaleString('en-US', { maximumFractionDigits: 6 })}`;
export const balanceMoney = value => value === null || value === undefined ? 'Not checked' : `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: Math.abs(value) > 0 && Math.abs(value) < 0.01 ? 6 : 2 })}`;
export const tokens = value => value === null ? 'Not published' : value.toLocaleString('en-US');
