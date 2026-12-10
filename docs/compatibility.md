# Compatibility and request behavior

## Supported builds

| Build | Behavior |
| --- | --- |
| SillyTavern 1.19.1 release | Full one-click panel under Extensions; uses the standard Custom source |
| Build with Custom Providers API v1 | The same panel, plus UncensoredAI in Chat Completion Source > Custom Providers |
| Older than 1.19.1 | Blocked by the manifest's minimum client version |

The extension detects `SillyTavern.getContext().customProviders.apiVersion === 1`. A version string alone does not enable the named provider. Tested commits are listed in [verification](verification.md).

## Connection and restoration

Connect validates model access before changing the native connection when a key is pasted. It uses SillyTavern's native key store, connection commands, and Connection Profiles. Provider API builds use atomic Custom connection snapshots and credential binding. Release 1.19.1 restores the Custom fields and native key selection through the corresponding native controls and settings.

The previous configuration includes the main API and model, Custom endpoint and Advanced fields, saved Custom key reference, context and output budgets, streaming choice, and selected profile. The extension preserves existing profiles and owns a separate UncensoredAI profile. A failed setup attempts to restore the configuration that was active when Connect was clicked.

The recommended-settings checkbox changes context, reply tokens, and streaming only. Thinking choices are written to Additional Parameters so that the saved profile also carries them. A request event handler adapts the extension-managed `reasoning_effort` when the active UncensoredAI model changes. It is scoped to the exact UncensoredAI HTTPS API roots and Custom Chat Completion requests; explicit Advanced body parameters take precedence.

## Network requests and stored state

| Request | When | Authentication |
| --- | --- | --- |
| Bundled `catalog.json` | Panel activation | Existing SillyTavern session |
| This repository's public `catalog.json` on raw.githubusercontent.com | Background catalog refresh on activation | None |
| `https://api.uncensoredai.click/v1/models` | Connect with a pasted or current-session key | The entered UncensoredAI key |
| `https://api.uncensoredai.click/v1/balance` | The same connection attempt, or Refresh balance | The entered UncensoredAI key |
| Native model discovery and `/chat/completions` | Native connection and chat actions | SillyTavern's selected saved key |

Account queries use bearer headers and omit cookies. They do not follow redirects. Chat messages are sent by SillyTavern, through its existing Custom Chat Completion server route.

The extension stores model and thinking preferences, recommended-settings choice, saved key references and fingerprints, its profile name, and the previous configuration in SillyTavern settings. Plaintext keys are saved through SillyTavern's native key store; the panel keeps a pasted key in memory until reload or disable. There is no analytics service, balance polling, connection on activation, server plugin, or Extras requirement.

## Disable or remove

Disabling removes the panel, unregisters the named provider if present, removes the request handler, and clears the in-memory key. Re-enabling creates one panel and one provider registration.

SillyTavern retains saved keys and profiles. Its provider-API builds mark an unregistered provider unavailable while retaining the Custom connection snapshot. A profile saved by the extension carries the Additional Parameters already applied when it was saved.
