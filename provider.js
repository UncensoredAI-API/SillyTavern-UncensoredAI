// SPDX-License-Identifier: AGPL-3.0-or-later

export const PROVIDER_ID = 'uncensoredai';
export const PROVIDER_LABEL = 'UncensoredAI';
export const API_ROOT = 'https://uncensoredai.click/v1';
export const DEFAULT_MODEL = 'DeepSeek_V4.1_Flash_1017_Fast_Uncensored';

export const LINKS = {
    keys: 'https://uncensoredai.click/dashboard',
    documentation: 'https://uncensoredai.click/guides/sillytavern',
    support: 'https://uncensoredai.click/feedback',
};

export function createProviderDefinition() {
    return {
        label: PROVIDER_LABEL,
        defaults: {
            custom_url: API_ROOT,
            custom_model: DEFAULT_MODEL,
            custom_include_headers: '',
            custom_include_body: '',
            custom_exclude_body: '',
            custom_prompt_post_processing: '',
        },
        models: {
            mode: 'discover',
            suggestions: [
                { id: DEFAULT_MODEL, label: 'DeepSeek V4.1 Flash 1017 Fast' },
                { id: 'GLM_5.3_Flash_Uncensored', label: 'GLM 5.3 Flash' },
                { id: 'Kimi-K3.1-Pro-Uncensored', label: 'Kimi K3.1 Pro' },
            ],
        },
        auth: { mode: 'bearer', required: true },
        documentationUrl: LINKS.documentation,
        supportUrl: LINKS.support,
        note: 'Create an API key in your UncensoredAI dashboard. Choose that key, then click Connect to load your available models.',
    };
}
