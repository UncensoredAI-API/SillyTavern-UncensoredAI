# UncensoredAI for SillyTavern

Connect SillyTavern to [UncensoredAI](https://uncensoredai.click) through its existing OpenAI-compatible Chat Completions connection.

On a SillyTavern build with Custom Providers API v1, the extension adds **UncensoredAI** to **API Connections > Chat Completion Source > Custom Providers**. On SillyTavern 1.19.1, it adds a manual setup helper under **Extensions**.

## Install

You need SillyTavern 1.19.1 or newer, an UncensoredAI account, and an [API key](https://uncensoredai.click/dashboard).

1. Open **Extensions > Install extension** in SillyTavern.
2. Enter `https://github.com/UncensoredAI-API/SillyTavern-UncensoredAI`.
3. Confirm the installation.

The named provider requires Custom Providers API v1, documented for SillyTavern 1.20.0. Until that version is released, use a supporting `staging` build. See [compatibility and data handling](docs/compatibility.md).

## Connect with the named provider

1. Open **API Connections**.
2. Set **API** to **Chat Completion**.
3. Under **Chat Completion Source > Custom Providers**, select **UncensoredAI**.
4. Enter your UncensoredAI API key, or select a saved key.
5. Click **Connect** to load the models available to your account.
6. Choose a model, then click **Test Message**.
7. Save a Connection Profile if you want to return to this connection later.

Selecting the provider does not connect automatically. SillyTavern stores and binds the chosen key to the exact API endpoint.

## Connect on SillyTavern 1.19.1

1. Open **Extensions > UncensoredAI**.
2. Copy the API endpoint.
3. Open **API Connections** and select **Chat Completion**, then **Custom (OpenAI-compatible)**.
4. Paste the endpoint and enter your UncensoredAI API key. If you previously used another Custom service, choose the UncensoredAI key in SillyTavern's key manager.
5. Click **Connect** and select a returned model, or copy the suggested model from the helper.
6. Click **Test Message**.

The helper copies public connection information. It does not change your existing connection or its selected key. Version 1.19.1 does not have the API needed to add a named provider to the source list.

## Connection values

| Field | Value |
| --- | --- |
| API root | `https://uncensoredai.click/v1` |
| Authentication | `Authorization: Bearer <your API key>` |
| Model discovery | `GET /v1/models`, performed by SillyTavern after connection |
| Suggested model | `DeepSeek_V4.1_Flash_1017_Fast_Uncensored` |

Use the API root ending in `/v1`. SillyTavern adds `/chat/completions` to completion requests.

The suggested models are shortcuts. The fetched list reflects your current account access. Check [models and pricing](https://uncensoredai.click/models) for current availability, prices, and model limits.

## Troubleshoot a connection

- **UncensoredAI is missing from the source list:** On 1.19.1, use the Extensions helper. On a supporting build, confirm the extension is enabled.
- **401:** Select an UncensoredAI key and check for spaces around a pasted key.
- **403:** Check account balance and the selected model's access requirements.
- **404:** Use an endpoint ending in `/v1`, without `/chat/completions`.
- **429:** Check account concurrency and rate limits, then retry.
- **Replies stop early:** Increase **Max Response Length**. Reasoning tokens can share the output budget.
- **A model rejects a setting:** Check that model's capabilities in the [API documentation](https://uncensoredai.click/docs). Sampling, tools, vision, and reasoning support vary by model.

## Support

UncensoredAI maintains this extension. For extension, account, billing, API availability, and model questions, use [UncensoredAI support](https://uncensoredai.click/feedback). Report provider-neutral SillyTavern bugs to [SillyTavern](https://github.com/SillyTavern/SillyTavern/issues).

The extension does not read or store API keys and does not send requests itself. SillyTavern sends chat messages and the chosen key to your configured API endpoint. See [compatibility and data handling](docs/compatibility.md) and [UncensoredAI's privacy policy](https://uncensoredai.click/privacy).

## Develop and verify

Copy or symlink this directory to `public/scripts/extensions/third-party/SillyTavern-UncensoredAI` in a local SillyTavern installation. No build step or runtime package installation is required for the extension.

Run the local checks with Node.js 20 or newer:

```sh
npm run check
npm test
```

For the local test provider, run `npm run test:provider`. Its API root is `http://127.0.0.1:18422/v1` and its dummy key is `uncensoredai-test-key`. It only listens on loopback and never forwards requests. See [local integration tests](docs/testing.md) to reproduce the browser checks, [verification](docs/verification.md) for their results, and [releasing](docs/releasing.md) for publication steps.

## License

[GNU AGPL v3 or later](LICENSE). See [NOTICE](NOTICE) for the upstream template attribution. This is a third-party extension, not an endorsement by the SillyTavern team.
