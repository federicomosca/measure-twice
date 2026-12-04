# Updater manifest

`latest.json` is published here by the Windows release workflow after a **signed**
build (`TAURI_SIGNING_PRIVATE_KEY` GitHub Actions secret).

The desktop app reads:

`https://raw.githubusercontent.com/federicomosca/mtco/main/updater/latest.json`

(and falls back to the GitHub Releases `latest.json` asset).

For a **private** repo, set a fine-grained PAT (Contents: Read) in
Settings → Updates so the app can authorize those fetches.
