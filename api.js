// SPDX-License-Identifier: AGPL-3.0-or-later
import { API_ROOT, CATALOG_URL } from './provider.js';
import { parseCatalog } from './domain.js';

export async function getJSON(url, { key, fetcher = fetch, timeout = 15000, credentials = 'omit' } = {}) {
    const headers = { Accept: 'application/json' };
    if (key) {
        if (!url.startsWith(`${API_ROOT}/`)) throw new Error('The account request has an invalid endpoint.');
        headers.Authorization = `Bearer ${key}`;
    }
    let response;
    try {
        response = await fetcher(url, { headers, credentials, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(timeout) });
    } catch {
        throw new Error('Cannot reach UncensoredAI. Check your connection and try again.');
    }
    if (!response.ok) {
        const messages = { 401: 'This API key was not accepted.', 403: 'This key does not have access to the requested resource.', 429: 'Too many requests. Wait a moment and try again.' };
        throw new Error(messages[response.status] ?? `UncensoredAI returned HTTP ${response.status}. Try again or contact support.`);
    }
    try { return await response.json(); }
    catch { throw new Error('UncensoredAI returned an unreadable response.'); }
}

export async function loadCatalog(fetcher = fetch) {
    return parseCatalog(await getJSON(new URL('./catalog.json', import.meta.url).href, { fetcher, credentials: 'same-origin' }));
}

export async function refreshCatalog(fetcher = fetch) {
    return parseCatalog(await getJSON(CATALOG_URL, { fetcher, timeout: 5000 }));
}

export function accountJSON(path, key) {
    return getJSON(`${API_ROOT}/${path}`, { key });
}
