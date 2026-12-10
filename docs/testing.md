# Test the extension in SillyTavern

Use Node.js 20 or newer and Git. Run these commands from the extension directory.

## Run the automated checks

```sh
npm run check
npm test
```

The lifecycle tests cover activation without an automatic connection, duplicate hooks, disable and enable, the manual helper, clipboard failure, and the transition to the Provider API.

## Start the local fixtures

Prepare a Git repository containing only the extension's public runtime files and their documentation:

```sh
npm run test:prepare-repo
```

In separate terminals, start the Git server and API provider:

```sh
npm run test:git
```

```sh
npm run test:provider
```

The Git server exposes one read-only repository on `127.0.0.1:18423`. It supports the shallow clones used by SillyTavern's installer. The API provider listens on `127.0.0.1:18422`, returns a fixed model list and response, and never forwards requests. All test installations and fixtures stay under `.test-output`.

## Install SillyTavern

For staging:

```sh
git clone --depth 1 --branch staging https://github.com/SillyTavern/SillyTavern.git .test-output/SillyTavern-staging
npm ci --prefix .test-output/SillyTavern-staging
cd .test-output/SillyTavern-staging
node server.js --port 18420 --listen false --browserLaunchEnabled false
```

For the release build, use another terminal from the extension directory:

```sh
git clone --depth 1 --branch release https://github.com/SillyTavern/SillyTavern.git .test-output/SillyTavern-release
npm ci --prefix .test-output/SillyTavern-release
cd .test-output/SillyTavern-release
node server.js --port 18421 --listen false --browserLaunchEnabled false
```

Open staging at `http://127.0.0.1:18420` and release at `http://localhost:18421`. Use these different hostnames when testing both instances in the same browser profile. Cookies are shared across ports on one hostname, which can make two SillyTavern instances overwrite each other's sessions.

## Test installation and connection

1. Complete SillyTavern's local onboarding.
2. Open **Extensions > Install extension**.
3. Install `http://127.0.0.1:18423/SillyTavern-UncensoredAI.git` for the current user.
4. On staging, confirm that **UncensoredAI** appears under **Chat Completion Source > Custom Providers**.
5. On release 1.19.1, confirm that **Extensions > UncensoredAI** displays the manual setup helper.
6. For connection tests, use `http://127.0.0.1:18422/v1` and the dummy key `uncensoredai-test-key`. On staging, the endpoint is under **Advanced**.
7. Click **Connect**. Confirm that DeepSeek and GLM appear in the fetched model list.
8. Select the DeepSeek model and click **Test Message**.
9. Send a chat message. Confirm that the streamed response reads `UncensoredAI integration test passed.`.
10. Refresh the page. Confirm that there is one registered provider or one helper.

The fixture keys are test strings, not real credentials. SillyTavern can ask for confirmation before sending them to the loopback HTTP endpoint.

## Test key isolation on staging

1. Connect UncensoredAI to the `/v1` fixture with `uncensoredai-test-key`.
2. Switch to **Custom (OpenAI-compatible)**.
3. Connect `http://127.0.0.1:18422/other/v1` with `other-provider-test-key`.
4. Switch back to **UncensoredAI**. Confirm that the original root and key selection are restored.
5. Send a Test Message.
6. Change the UncensoredAI endpoint to the other root without choosing a key. Confirm that the key picker is unbound and Test Message is blocked.
7. Inspect `http://127.0.0.1:18422/health`. The `/v1` requests must use the UncensoredAI test key. The `/other/v1` request must use the other key. The blocked request must not reach the fixture.

To test disable and enable, apply each change and close SillyTavern's management dialog before reopening it for the next change. SillyTavern can reload the page after applying a toggle.
