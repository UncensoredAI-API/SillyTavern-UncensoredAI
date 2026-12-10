## Add UncensoredAI

Disclosure: this extension is maintained by UncensoredAI.

Adds `UncensoredAI-API/SillyTavern-UncensoredAI` to `extensions.json` and regenerates `index.json`.

On a build with Custom Providers API v1, the extension registers UncensoredAI in the Chat Completion Source list. On release 1.19.1, it provides a manual setup helper under Extensions. It uses the existing Custom connection and makes no core changes.

The extension does not read or store API keys, connect automatically, or send HTTP requests. SillyTavern manages authentication and model discovery. There is no server plugin or Extras requirement.

Validation before submission:

- [ ] The public repository URL installs in the latest SillyTavern release.
- [ ] The public repository URL installs in a supporting staging build.
- [ ] The verification record names the tested commits and dates.
- [ ] Connect, model discovery, Test Message, and streaming chat pass.
- [ ] Provider switching and endpoint changes do not reuse an unrelated key.
- [ ] Disable, enable, and reload leave one provider or helper.
- [ ] `generate_index_json.py` has been run, and the generated diff is included.

License: AGPL-3.0-or-later. Support: https://uncensoredai.click/feedback.
