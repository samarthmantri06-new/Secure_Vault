# SecureVault v2 (Node.js + Browser Crypto)

A modular, browser-encrypted file vault using **AES-256-GCM**, **3-of-5 Shamir's Secret Sharing**, **PNG LSB steganography**, and **PostgreSQL** allowlist access control.

## Architecture

- **Browser (`client/`):** Generates the 256-bit AES-GCM key, encrypts the file + original filename into a self-describing `.enc` container (`SVLT` header + AAD), splits the key into 5 shares (threshold 3), embeds each share into a carrier PNG via `<canvas>`, and sends the 5 opaque PNGs to the server. Plaintext and keys never leave the browser.
- **Node.js Server (`server/`):** Handles authentication, PostgreSQL vault ownership & per-vault user allowlists (allow / disallow / delete), and routes the 5 PNG carriers across storage nodes (`storage_1/`, `storage_2/`, `storage_3/` in `STORAGE_MODE=local`, or Google Drive + Dropbox + `storage_3/` in `STORAGE_MODE=cloud`).

## Setup (Local)

1. Install Node.js 20+ and PostgreSQL.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill in your local PostgreSQL `DATABASE_URL` and `SESSION_SECRET`.
4. Run tests:
   ```bash
   npm test
   ```
5. Start the server:
   ```bash
   npm start
   ```
