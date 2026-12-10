# Changelog

## 0.2.1 — 2026-12-10

- Reconnect the restored API through its native connection handler, including APIs outside Chat Completion.

## 0.2.0 — 2026-12-10

- Connect from one panel on SillyTavern 1.19.1 and Provider API v1 builds.
- Save an UncensoredAI Connection Profile and restore the previous connection and reply settings.
- Display published model prices, context and output limits, and image-input support.
- Apply optional recommended context, reply length, and streaming settings.
- Remember native thinking choices per model, including saved-profile parameters.
- Query available balance and fund categories.
- Reuse saved keys without duplicate entries, roll back failed setup, and preserve the current connection on invalid-key errors.
- Use the canonical `https://api.uncensoredai.click/v1` endpoint.

## 0.1.0 — 2026-12-10

- Register a named UncensoredAI provider on Custom Providers API v1 builds.
- Provide a manual setup helper on SillyTavern 1.19.1.
