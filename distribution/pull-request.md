## Add UncensoredAI

Disclosure: this extension is maintained by UncensoredAI.

Adds `UncensoredAI-API/SillyTavern-UncensoredAI` to `extensions.json` and regenerates `index.json`.

On a build with Custom Providers API v1, the extension registers UncensoredAI in the Chat Completion Source list. On release 1.19.1, it provides a manual setup helper under Extensions. It uses the existing Custom connection and makes no core changes.

The extension does not read or store API keys, connect automatically, or send HTTP requests. SillyTavern manages authentication and model discovery. There is no server plugin or Extras requirement.

Validation:

- [x] The public repository URL installs in SillyTavern release 1.19.1.
- [x] The public repository URL installs in staging `c96a1d0`.
- [x] The verification record names the tested commits and dates.
- [x] Connect, model discovery, Test Message, and streaming chat pass with the local OpenAI-compatible fixture.
- [x] Provider API v1 restores each connection's own key and clears the binding when its endpoint changes.
- [x] Disable, enable, and reload checks leave one provider or helper.
- [ ] `generate_index_json.py` has been run, and the generated diff is included.

License: AGPL-3.0-or-later. Support: https://uncensoredai.click/feedback.

Browser tests use real SillyTavern installations and a local API fixture with dummy keys. No paid live model request was made. Full results: https://github.com/UncensoredAI-API/SillyTavern-UncensoredAI/blob/main/docs/verification.md.
