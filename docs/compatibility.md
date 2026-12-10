# Compatibility and data handling

## Supported SillyTavern versions

| Build | Behavior |
| --- | --- |
| 1.19.1 release | Manual setup helper under Extensions |
| A staging build with Custom Providers API v1 | Named UncensoredAI source and SillyTavern's provider card, key picker, and model picker |
| 1.20.0 or newer | Named provider when Custom Providers API v1 is available |
| Older than 1.19.1 | Blocked by `minimum_client_version` |

The extension detects `SillyTavern.getContext().customProviders.apiVersion === 1`. A version string alone does not enable the named provider. The tested commits are listed in [verification](verification.md).

## Request behavior

The named provider uses SillyTavern's Custom Chat Completion connection. It provides the API root, a suggested model, model discovery, required bearer authentication, and support links.

The extension does not rename `max_tokens`, inject OpenAI-specific parameters, change sampling settings, or install a per-request event handler. Requests from Connection Profiles therefore use the same declared connection defaults.

Streaming, tool calling, image input, structured output, reasoning, and sampling controls depend on both SillyTavern's Custom connection and the selected model. Registration does not assert support for every model or setting. The extension does not infer or set context limits from a model ID.

## Credentials and network requests

The extension itself makes no HTTP requests. On builds with the Provider API, SillyTavern manages the user's API key and binds it to the selected API root. Changing the root requires the user to choose a key again.

The 1.19.1 helper displays public values and copies a value only when the user clicks Copy. It has no API key field and does not alter the existing Custom connection. SillyTavern 1.19.1 manages Custom keys globally, so users select their UncensoredAI key in SillyTavern before connecting to the service.

Chat content and authentication leave the user's installation when SillyTavern sends a request to the configured endpoint. External dashboard, documentation, and support links open only when clicked. The extension has no analytics, balance polling, automatic connection, server plugin, or Extras dependency.

## Disable or remove the extension

Disabling the extension unregisters the named provider or removes the manual helper. Re-enabling it registers or renders the extension again.

For Provider API v1, SillyTavern retains saved connection values when the extension is removed. The provider is marked unavailable, and the saved Custom connection can still be used. This extension has no per-request adjustments that need to remain enabled.
