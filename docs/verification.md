# Verification record

Verified on 2026-12-10 in Google Chrome on macOS, using Node.js 24.22.1.

## Tested artifacts

| Artifact | Version or commit |
| --- | --- |
| Extension | 0.1.0 |
| SillyTavern release | 1.19.1, `82b64a45c34facbc98ff4b9f33c067d3ccab6a17` |
| SillyTavern staging | `c96a1d0c6a8fccf458591829146f9df4acea4d9f` |
| Local Git installation fixture | `a6aafdce0e5df4807f9224a0594e493f4691de37` |
| Public GitHub installation | `6f950496cfb69ff74db64480a7bfbce88f6b2c6b` |

The tested staging build reports package version 1.19.1 and exposes Custom Providers API v1. It was tested as a staging commit, not as a released SillyTavern 1.20.0.

## Automated results

`npm run check` passes for the runtime files and local fixture scripts. `npm test` passes all 7 lifecycle tests. The extension has no runtime package dependencies.

## Browser results

| Check | Result |
| --- | --- |
| Install with SillyTavern's Git URL dialog | Passed on release and staging, using the local read-only Git fixture |
| Activate immediately after installation | Named provider on staging; helper on release |
| Production defaults | Staging provider shows `https://uncensoredai.click/v1` and the DeepSeek model before test overrides |
| Model discovery | Both builds load the fixture's two model IDs through SillyTavern |
| Test Message | Both builds show the success notification |
| Streamed chat | Both builds display `UncensoredAI integration test passed.` |
| Switch between providers | Staging restores UncensoredAI's endpoint and its own selected key |
| Change the endpoint without selecting a key | Staging clears the binding and blocks Test Message before any upstream request |
| Disable and enable | Staging shows an unavailable provider while disabled and one provider after enabling and applying the reload |
| Reload after Git installation | Staging retains one named provider; release retains one helper |
| Manual helper | Public fields, support links, and copy feedback render in the release UI |
| Clipboard denial | Automated test verifies the selectable-field fallback |
| Plugin load errors after completed installation | No extension-specific errors observed |

The fixture recorded 9 authorized requests: four model-list requests, three non-streaming Test Messages, and two streaming chat requests. The `/other/v1/models` request used the other provider's dummy key. All eight `/v1` requests used the UncensoredAI dummy key. No request from the unbound-endpoint check reached the fixture.

The completion requests preserved `max_tokens: 300`. Streaming requests used `stream: true`; the fixture sent content chunks, a stop reason, usage, and `[DONE]`.

The helper's browser copy action showed `Copied`. The automated test checks the exact values passed to the clipboard and the permission-denied fallback. Physical OS clipboard readback was not verified because the browser automation clipboard is separate from the webpage clipboard.

## Scope

The browser tests use real SillyTavern installations, the extension, and a controlled local OpenAI-compatible provider. They do not make paid model requests, verify production account access, or measure live model quality, latency, or capabilities.

The source repository is published at https://github.com/UncensoredAI-API/SillyTavern-UncensoredAI. On 2026-12-10, the public URL was installed through SillyTavern's Git URL dialog on both tested builds. Staging registered one UncensoredAI source, connected to the fixture, fetched its models, and passed Test Message. Release 1.19.1 loaded one manual setup helper. The installed runtime files matched the published source. GitHub Actions passed the syntax checks and all 7 tests for the public installation commit.

A [draft official directory request](https://github.com/SillyTavern/SillyTavern-Content/pull/83) is open. Directory acceptance and testing a released SillyTavern 1.20.0 remain pending.

Reproduce the tests with [the local integration instructions](testing.md). Local installations and the request receipt are retained in `.test-output` and excluded from publication.
