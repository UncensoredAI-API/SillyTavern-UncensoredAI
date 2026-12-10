# UncensoredAI for SillyTavern

Connect to [UncensoredAI](https://uncensoredai.click) from one panel: paste a key, choose a model, and click **Connect**. The extension saves your previous connection so you can restore it later.

Works on SillyTavern **1.19.1 or newer**, without a server plugin, Extras, or a build step. Builds with Custom Providers API v1 also show **UncensoredAI** in the Chat Completion Source list.

## Install and connect

1. Open **Extensions > Install extension** in SillyTavern.
2. Enter `https://github.com/UncensoredAI-API/SillyTavern-UncensoredAI` and install.
3. Open **Extensions > UncensoredAI**.
4. Paste an [UncensoredAI API key](https://uncensoredai.click/dashboard), choose a model, and click **Connect**.
5. Start chatting.

The default model is **DeepSeek V4.1 Flash 1017 Fast**. **Thinking** starts on **Auto**. **Use recommended chat settings** starts checked: the panel shows the context and reply limits it will apply, with streaming on. Other sampling and prompt settings stay as configured.

Once the key is saved in SillyTavern, **Connect** can reuse it after a page reload. To use another key, paste it into the same field and connect again.

中文快速使用：安装后打开 **扩展程序 > UncensoredAI**，粘贴 Key、选择模型，点击 **Connect**。点击 **Restore previous** 可恢复之前的连接。

## What the panel does

| Feature | Behavior |
| --- | --- |
| One-click connection | Checks model access, sets the API address, selects the saved key and model, and connects through SillyTavern |
| Save and restore | Saves an UncensoredAI Connection Profile and preserves the prior API, model, Custom settings, key selection, context, reply length, streaming setting, and profile selection |
| Model details | Shows published input, cached-input, and output prices in USD per million tokens, context and output limits, and image-input support |
| Recommended settings | Applies the displayed context and reply limits with streaming on; uncheck the option to keep your existing values |
| Thinking | Offers only the native effort levels documented for the selected model and remembers the choice per model |
| Balance | Queries available funds on connection with a pasted key and when you click **Refresh balance** |

**Restore previous** returns to the connection active before you switched to UncensoredAI. Existing profiles are preserved; the extension updates its own profile on later connections. It also attempts to reconnect a previously connected API. That service must still be reachable and its saved credentials must still exist.

Prices are a published catalog with an update date. The extension loads its bundled copy immediately, then checks this repository for a newer copy. Model access is checked against `/v1/models` when you connect with a pasted key. See [current models and pricing](https://uncensoredai.click/models) for the latest published details. Unpublished values appear as **Not published**.

## Thinking and recommended limits

| Model family | Thinking choices | Recommended reply tokens |
| --- | --- | --- |
| DeepSeek | Auto, Low, High | 4,096 |
| GLM | Auto, Low, High, Max | 4,096 |
| Kimi | Auto, Low, High | 16,000 |
| Gemma | Auto | 32,768 |
| MiMo, Qwen | Auto | 4,096 |

Auto leaves the model default in place. The extension does not create synthetic thinking levels. An explicit `reasoning_effort` in SillyTavern's Advanced body parameters takes precedence over the panel unless it is the value previously managed by the extension.

Recommended context is 32,768 tokens, or twice the recommended reply budget if larger, bounded by the model's published context limit. A model's maximum supported context is shown separately. Reasoning and the visible answer can share the output budget.

## Balance and saved keys

The balance view shows available funds plus paid, promotional, and converted-credit balances. It is refreshed on request rather than polled.

The extension uses SillyTavern's native key store. Its own saved settings contain key references, model preferences, and the previous configuration. The pasted key stays in memory for the current page session and is cleared from the input after connecting. After reloading, **Connect** can reuse the saved key; **Refresh balance** asks you to paste it again because the native key store does not expose the saved plaintext to the panel.

API root: `https://api.uncensoredai.click/v1`. SillyTavern sends chat requests through its existing Custom Chat Completion connection. The extension queries `/v1/models` and `/v1/balance` directly for setup and balance display. See [compatibility and request behavior](docs/compatibility.md).

## Troubleshooting

- **UncensoredAI is missing from the source list:** Use **Extensions > UncensoredAI**. The named source also requires Custom Providers API v1; release 1.19.1 uses the same panel with the standard Custom source.
- **This API key was not accepted:** Check the key or select a replacement in your dashboard. A failed access check leaves the current connection in place.
- **Save or clear the unsaved key in API Connections first:** Finish the native key entry, then return to the extension panel.
- **Replies stop early:** Increase **Max Response Length**, accounting for reasoning tokens. Uncheck recommended settings if you want to preserve a custom budget on later connections.
- **A model rejects a setting:** Check the model's [configuration reference](https://uncensoredai.click/docs#configuration). Tools, images, structured output, and sampling support vary by model.
- **Cannot reach UncensoredAI:** Check connectivity from both your browser and SillyTavern server. The panel and chat use those different network paths.

## Support and development

UncensoredAI maintains this extension. Use [UncensoredAI support](https://uncensoredai.click/feedback) for extension, account, billing, and model questions. Report provider-neutral SillyTavern bugs to [SillyTavern](https://github.com/SillyTavern/SillyTavern/issues).

For local checks, use Node.js 20 or newer:

```sh
npm ci
npm run check
npm test
```

There are no runtime package dependencies. Development dependencies are used by the tests only. Refresh published catalog prices with `npm run catalog:update`; review model limits and thinking support against the website documentation before releasing.

See [test instructions](docs/testing.md), [verified results](docs/verification.md), and [publication steps](docs/releasing.md). The [official directory submission](https://github.com/SillyTavern/SillyTavern-Content/pull/83) is open. You can install the Git URL above while the listing is under review.

## License

[GNU AGPL v3 or later](LICENSE). See [NOTICE](NOTICE) for the upstream template attribution. This is a third-party extension maintained by UncensoredAI.
