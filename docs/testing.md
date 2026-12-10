# Test the extension in SillyTavern

Use Node.js 20 or newer and Git. Run these commands from the extension directory.

## Automated checks

```sh
npm ci
npm run check
npm test
```

The behavior tests use dummy values. They cover setup and rollback, saved-key reuse, restoration, model metadata, thinking adaptation, recommendations, and balance/account parsing without live credentials.

## Local installations

For staging:

```sh
git clone --depth 1 --branch staging https://github.com/SillyTavern/SillyTavern.git .test-output/SillyTavern-staging
npm ci --prefix .test-output/SillyTavern-staging
cd .test-output/SillyTavern-staging
node server.js --port 18420 --listen false --browserLaunchEnabled false
```

For release, run the same steps in another terminal using branch `release`, directory `.test-output/SillyTavern-release`, and port `18421`.

Open staging at `http://127.0.0.1:18420` and release at `http://localhost:18421`. Different hostnames prevent the two instances from overwriting each other's session cookies.

Install `https://github.com/UncensoredAI-API/SillyTavern-UncensoredAI` through **Extensions > Install extension** on each build. For an unpublished candidate, `npm run test:prepare-repo` and `npm run test:git` expose a read-only local Git fixture at `http://127.0.0.1:18423/SillyTavern-UncensoredAI.git`.

## Live one-click flow

Use an authorized UncensoredAI test account in the local installations.

1. Note the existing API, model, endpoint, saved key selection, context, reply length, streaming state, and profile.
2. Open **Extensions > UncensoredAI**. Confirm that model prices and limits load before connecting.
3. Paste the key, select DeepSeek Fast and Low thinking, and click **Connect**.
4. Confirm the successful panel status and native model selection. On Provider API v1, confirm the source is named UncensoredAI.
5. Send a short chat prompt and verify a streamed model reply.
6. Click **Refresh balance** and confirm the fund categories.
7. Click **Restore previous**. Check the prior connection fields and parameters, then use its native Test Message if reachable.
8. Reconnect, reload, and connect using the saved key with the input empty. Verify that another saved key or profile was not created.
9. Confirm that Refresh balance after reload shows a paste-key hint. Paste the key and verify refresh succeeds.
10. Enter a deliberately invalid value and connect. Verify the inline error and unchanged native key selection.
11. Check GLM's Auto, Low, High, Max options and Gemma's disabled Auto. Check that Kimi's recommended reply budget is 16,000.
12. Uncheck recommended settings, change native context and reply limits, and reconnect. Confirm the custom values remain.
13. Disable and re-enable the extension, applying any required reload. Confirm one panel and, where supported, one provider entry.

Keep account receipts in the ignored `.test-output` directory. Publish only the observed behavior and tested commits in [verification](verification.md).

## Controlled native Custom fixture

`npm run test:provider` starts a loopback-only OpenAI-compatible fixture on port 18422. The API root `http://127.0.0.1:18422/v1` accepts `uncensoredai-test-key`; `/other/v1` accepts `other-provider-test-key`. It returns a fixed model list and streamed text and never forwards requests.

Use this fixture through SillyTavern's native Custom connection to establish a previous configuration and verify restoration. The extension's one-click panel deliberately uses the canonical UncensoredAI endpoint, so it is tested live separately. Inspect `/health` for sanitized request records; the fixture identifies known dummy keys by label rather than recording raw credentials.
