# Updater manifest

`latest.json` is published here by the Windows release workflow after a **signed**
build (`TAURI_SIGNING_PRIVATE_KEY` GitHub Actions secret).

The desktop app reads:

`https://raw.githubusercontent.com/federicomosca/measure-twice/main/updater/latest.json`

(and falls back to the GitHub Releases `latest.json` asset).

For a **private** repo, set a fine-grained PAT (Contents: Read) in
Settings → Updates so the app can authorize those fetches.

Do **not** force `Accept: application/json` on updater requests: that header is
reused for the installer download, and GitHub’s `releases/assets/{id}` API then
returns metadata JSON instead of the binary (signature verification fails).
Send `Authorization` only; the plugin picks the correct `Accept` per request.
