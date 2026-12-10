## Add UncensoredAI

Disclosure: this extension is maintained by UncensoredAI.

Adds `UncensoredAI-API/SillyTavern-UncensoredAI` to `extensions.json` and regenerates `index.json`.

Version 0.2.0 provides a one-click setup panel on SillyTavern release 1.19.1 and staging: paste a key, choose a model, and connect. Builds with Custom Providers API v1 also register UncensoredAI in the Chat Completion Source list. It uses the existing Custom connection without core changes, a server plugin, or Extras.

The panel preserves the prior connection and parameters, saves an UncensoredAI Connection Profile, shows published model prices and limits, applies optional recommended budgets, adapts native thinking choices, and queries account balance. Keys are saved through SillyTavern's native key store. The extension queries UncensoredAI models and balance on explicit actions and refreshes public model metadata from its repository.

Validation:

- [x] Public Git URL installation verified on release 1.19.1 and staging.
- [x] Live one-click setup and streamed chat verified on both builds.
- [x] DeepSeek Fast Low and GLM Flash Max returned the requested short replies.
- [x] Previous endpoint, key selection, and parameters restored on release; API switching and restoration checked on staging.
- [x] Saved-key connection after reload, repeated setup, invalid-key handling, and live balance refresh verified.
- [x] 27 behavior tests and syntax/catalog checks pass.
- [x] Verification record names the tested commits and dates.
- [x] `generate_index_json.py` has been run and the generated diff is included.

License: AGPL-3.0-or-later. [Support](https://uncensoredai.click/feedback). [Full verification record](https://github.com/UncensoredAI-API/SillyTavern-UncensoredAI/blob/main/docs/verification.md).
