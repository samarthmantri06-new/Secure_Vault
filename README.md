# SecureVault v2 (Node.js + Browser Crypto)

A modular, browser-encrypted file vault using **AES-256-GCM**, **3-of-5 Shamir's Secret Sharing**, **PNG LSB steganography**, and **PostgreSQL** allowlist access control.

## Architecture

- **Browser (`client/`):** Generates the 256-bit AES-GCM key, encrypts the file + original filename into a self-describing `.enc` container (`SVLT` header + AAD), splits the key into 5 shares (threshold 3), embeds each share into a carrier PNG via `<canvas>`, and sends the 5 opaque PNGs to the server. Plaintext and keys never leave the browser.
- **Node.js Server (`server/`):** Handles authentication, PostgreSQL vault ownership & per-vault user allowlists (allow / disallow / delete), and routes the 5 PNG carriers across storage nodes (`storage_1/`, `storage_2/`, `storage_3/` in `STORAGE_MODE=local`, or Google Drive + Dropbox + `storage_3/` in `STORAGE_MODE=cloud`).

## Setup (Local Testing Mode)

1. Install Node.js 20+ and PostgreSQL.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and set:
   - `SESSION_SECRET` (random 64-char hex)
   - `DATABASE_URL` (`postgres://user:pass@localhost:5432/securevault`)
   - `STORAGE_MODE=local`
4. Run tests:
   ```bash
   npm test
   ```
5. Start the server:
   ```bash
   npm start
   ```

## Switching to Cloud Nodes (`STORAGE_MODE=cloud`) — API Key & Token Guide

### 1. Google Drive (Node A — Shards `k1`, `k2`)
1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **Enable APIs & Services** → enable **Google Drive API**.
2. Go to **Credentials** → **Create Credentials** → **OAuth client ID** (Desktop App) → download JSON and save locally as `client_secret.json` (gitignored).
3. Under **OAuth consent screen**, add your Google account as a Test User if the app is in Testing mode (Note: tokens for Testing-mode apps expire every 7 days unless published to Production).
4. Generate a fresh `token.json` containing `refresh_token` via Google OAuth Playground (`https://developers.google.com/oauthplayground/`, scope `https://www.googleapis.com/auth/drive.file` or `drive`, using your own OAuth client ID/secret) and save it locally as `token.json`.
5. Copy the target Google Drive folder ID from its URL (`https://drive.google.com/drive/folders/<DRIVE_FOLDER_ID>`) into `.env` as `DRIVE_FOLDER_ID=...`.

### 2. Dropbox (Node B — Shards `k3`, `k4`)
1. Open [Dropbox App Console](https://www.dropbox.com/developers/apps) → select or create a **Scoped access** app (`Full Dropbox` or `App folder`).
2. Under **Permissions**, enable `files.content.write`, `files.content.read`, and `files.metadata.read` (click **Submit**).
3. Copy **App key** and **App secret** from the **Settings** tab.
4. Generate an offline **refresh token** via OAuth (`token_access_type=offline`) and save locally in `dropbox_secrets.json` (gitignored):
   ```json
   {
     "APP_KEY": "your_app_key",
     "APP_SECRET": "your_app_secret",
     "REFRESH_TOKEN": "your_refresh_token"
   }
   ```
5. Set `STORAGE_MODE=cloud` in `.env` and restart the server.
