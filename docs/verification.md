# Verification record

Verified on 2026-12-10 in Google Chrome on macOS, using Node.js 24.22.1.

## Tested artifacts

| Artifact | Version or commit |
| --- | --- |
| Extension | 0.2.0 |
| Public runtime tested through native extension update | `6f51468b9b5343c8c3c2d63ab258166bc3db39d6` |
| SillyTavern release | 1.19.1, `82b64a45c34facbc98ff4b9f33c067d3ccab6a17` |
| SillyTavern staging | `c96a1d0c6a8fccf458591829146f9df4acea4d9f` |

The staging build reports package version 1.19.1 and exposes Custom Providers API v1. These results describe that commit rather than a released SillyTavern 1.20.0.

## Automated results

`npm run check` passes JavaScript syntax, version consistency, and catalog checks. `npm test` passes 27 behavior tests covering connection setup, rollback, restoration, key reuse after reload and failure, model availability, published-price units, recommendations, native thinking choices, Advanced parameter preservation, balance parsing, request scope, and account-request behavior.

The release 1.19.1 Additional Parameters dialog creates some controls only when opened. A regression test reproduced the resulting setup failure, then passed after the bridge was corrected to use native settings when those controls are absent.

## Live API and browser results

Both installed SillyTavern builds were tested with an authorized real UncensoredAI account. Live account responses and local credentials remain in the ignored test directory.

| Check | Result |
| --- | --- |
| One-click setup on release 1.19.1 | Passed; selected the saved key, canonical API root, and DeepSeek Fast model |
| One-click setup with Provider API v1 | Passed; retained UncensoredAI as the named source |
| Native model discovery | Both builds connected; account query returned nine model IDs |
| Live streamed chat on release | DeepSeek Fast with Low thinking returned the requested `PLUGIN_OK` |
| Live streamed chat on staging | GLM 5.3 Flash with Max thinking returned the requested `THINKING_OK` |
| Direct API stream check | DeepSeek Fast returned content, stop reason, final usage, and `[DONE]` |
| Recommended parameters | Native settings adopted 32,768 context, 4,096 reply tokens, and streaming |
| Restore on release | Restored the previous fixture endpoint, key selection, 4,095 context, and 300 reply tokens; native Test Message passed |
| Switch API and restore on staging | Returned to AI Horde, then reconnected to the named UncensoredAI source |
| Reload and saved key | Connect succeeded without re-entering the key |
| Repeated setup | One saved UncensoredAI key and two connection profiles remained on each build |
| Invalid key | Inline access error; working native credential selection remained unchanged |
| Balance refresh | Live available funds and fund categories rendered; reload without plaintext showed the paste-key hint |
| Thinking choices | Gemma showed disabled Auto; GLM offered Auto, Low, High, Max |
| Final desktop panel | Key, model facts, thinking, recommended-settings checkbox, actions, balance, and links rendered without wrapped action text |
| Public GitHub update | Both builds updated through SillyTavern's extension manager to `6f51468`; installed runtime files matched the published source |
| Public version after reload | Both builds connected using saved keys; staging disable and re-enable left one panel and one named source |

Published catalog prices were read from the public website catalog; limits and reasoning profiles were checked against the website configuration reference. Price refresh from this repository falls back to the bundled catalog if unavailable.

## Publication and scope

The source repository is [UncensoredAI-API/SillyTavern-UncensoredAI](https://github.com/UncensoredAI-API/SillyTavern-UncensoredAI). Both builds were installed from its public Git URL and updated to 0.2.0 through the native extension manager. The public installations were clean at `6f51468`, and their runtime files matched the tested workspace. [GitHub Actions passed](https://github.com/UncensoredAI-API/SillyTavern-UncensoredAI/actions/runs/48477397838) for that commit. Subsequent publication-record changes do not change those runtime files.

These checks verify the integration and named examples. They do not establish model quality, performance, or every model capability. A [draft official directory request](https://github.com/SillyTavern/SillyTavern-Content/pull/83) is open; directory acceptance remains pending.

Reproduce the checks with [the testing instructions](testing.md). Test installations, account receipts, and runtime data stay under `.test-output` and are excluded from publication.
