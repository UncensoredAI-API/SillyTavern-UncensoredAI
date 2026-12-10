# Publish the extension and request a directory listing

The source repository is [UncensoredAI-API/SillyTavern-UncensoredAI](https://github.com/UncensoredAI-API/SillyTavern-UncensoredAI). A [draft directory request](https://github.com/SillyTavern/SillyTavern-Content/pull/83) is open. It has not been merged, and the extension is not yet in the official directory.

## Publish a release

1. Keep `manifest.json` at the repository root. Confirm that `README.md`, `LICENSE`, `NOTICE`, and the support links are present.
2. Exclude `.test-output`, API keys, local configuration, and any surrounding private application repository. The extension's `.gitignore` excludes test installations and their data.
3. Run `npm ci`, `npm run check`, and `npm test`.
4. Install the public repository URL in the current SillyTavern release and a supporting staging build. Record the tested commits and results in `docs/verification.md`.
5. Confirm that the GitHub Actions checks pass.
6. Tag the version matching `manifest.json` and publish the release after the installation checks pass. Version 0.2.0 uses tag `v0.2.0`.

## Request the official listing

Read the current [SillyTavern-Content submission requirements](https://github.com/SillyTavern/SillyTavern-Content#extension-submissions) before submitting. The directory requires an open-source libre license, compatibility with the latest release, installation and usage documentation, and no server plugin requirement.

1. Contact the SillyTavern team through the contact link in those requirements.
2. Fork `SillyTavern/SillyTavern-Content`.
3. Append the object in `distribution/extensions-entry.json` to `extensions.json`.
4. Run `python3 generate_index_json.py` in the content repository.
5. Review the diff. It should add the extension record and its generated index entry.
6. Open a draft pull request using `distribution/pull-request.md` as its description. Complete its validation checklist with actual results before requesting review.

The extension does not register function tools, so its entry has no `tool` flag. Directory approval and review timing are controlled by the SillyTavern maintainers. The public repository URL can be used for installation before directory approval.

## Update a published release

1. Update the version in `manifest.json` and `package.json` together.
2. Test the current stable release and a supporting staging build.
3. Update the verification record and README if behavior changes.
4. Publish the changes and a matching tag.

To update published prices, run `npm run catalog:update`. This reads the public website catalog. Review the resulting prices and independently check limits and native thinking choices against the website configuration reference; the script preserves those documented facts rather than inferring new capabilities.

Keep the `uncensoredai` provider ID and the repository folder name stable. Saved SillyTavern connections refer to that identity.
