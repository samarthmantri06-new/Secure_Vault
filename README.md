<div align="center">

# 🔐 SecureVault

### Browser-encrypted file vault with 3-of-5 Shamir key sharding, PNG steganography, and multi-node dispersal

Plaintext files and AES-256-GCM keys never leave your browser. Keys are split into 5 Shamir shares, hidden inside PNG carriers with CRC32 framing, and routed across isolated storage nodes behind a PostgreSQL allowlist.

**Live demo:** [https://secure-vault-zw9s.onrender.com](https://secure-vault-zw9s.onrender.com/) *(hosted on Render's free tier — first request after inactivity may take ~30–60s to wake)*

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pg-4169E1?logo=postgresql&logoColor=white)
![Crypto](https://img.shields.io/badge/Web%20Crypto-AES--256--GCM-c0392b)
![Shamir](https://img.shields.io/badge/Key%20Sharing-3--of--5%20GF(256)-6c3483)
![Tests](https://img.shields.io/badge/Tests-16%2F16%20passing-16a34a)

[The problem](#the-problem) · [Screenshots](#screenshots) · [How it works](#how-it-works) · [Engineering decisions](#engineering-decisions) · [Security](#security) · [API](#api-overview) · [Run it locally](#run-it-locally)

</div>

---

## The problem

Most "encrypted" file-sharing web apps ask you to upload your plaintext file to a server, encrypt it server-side, and keep a single master key in one place. If that server or storage bucket is breached, everything is exposed—and if you rename a downloaded artifact or share it with a teammate, fragile filename-based ownership breaks.

## The solution

SecureVault moves all cryptography and steganography **into the web browser** and splits trust across 3 independent storage nodes:

- **Zero server-side plaintext:** Encryption, key generation, Shamir splitting, and PNG LSB embedding all happen locally in your browser using Web Crypto API and `<canvas>`.
- **Rename-safe `.enc` containers:** Vault metadata (`vaultId`, 12-byte `iv`, `createdAt`) lives inside a self-describing `SVLT` binary header authenticated via AES-256-GCM AAD—rename `.enc` files freely without breaking recovery.
- **Resilient 3-of-5 key sharding:** The 32-byte master key is split over GF(256) into 5 shares (threshold 3). Each share is wrapped in a CRC32-verified stego frame inside a PNG carrier and dispersed across Google Drive (`k1–k2`), Dropbox (`k3–k4`), and local node `storage_3/` (`k5`).
- **Owner-managed allowlists:** Vault owners can allow or disallow specific registered users per vault, or permanently delete a vault and all 5 cloud/local shards.

---

## Screenshots

| Dashboard | Encrypt |
|---|---|
| ![Dashboard](docs/screenshots/home.png) | ![Encrypt Files](docs/screenshots/encrypt.png) |

| My Vaults & Allowlist | Decrypt |
|---|---|
| ![My Vaults](docs/screenshots/vaults.png) | ![Decrypt Files](docs/screenshots/decrypt.png) |

<details>
<summary>Auth screens (Sign In &amp; Create Account)</summary>

| Sign In | Create Account |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Sign Up](docs/screenshots/signup.png) |

</details>

---

## Highlights

| | |
|---|---|
| **25+ browser ES modules** | Tiny, single-purpose modules for Web Crypto, `SVLT` containers, GF(256) Shamir, and RGBA LSB stego |
| **3-of-5 threshold recovery** | Any 3 valid carriers reconstruct the 256-bit AES key; CRC32 skips corrupted carriers automatically |
| **Multi-node dispersal** | Shards `k1–k2` → Google Drive, `k3–k4` → Dropbox, `k5` → `storage_3/` (or all local in `STORAGE_MODE=local`) |
| **PostgreSQL allowlist** | `users`, `vaults`, `vault_access`, and `history` tables with cascade deletion |
| **Zero-framework frontend** | Clean HTML, modular CSS (`tokens`, `layout`, `components`, `auth`, `effects`), and native ES modules |

---

## How it works

### Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (Client-Side ES Modules)"]
    F["File(s)"] --> AES["AES-256-GCM<br/>(Web Crypto API)"]
    AES --> ENC[".enc Container (SVLT)<br/>Downloaded to User"]
    AES -->|"32-byte key"| SSS["3-of-5 Shamir<br/>GF(256)"]
    SSS --> STEGO["PNG LSB + CRC32 Frame<br/>(&lt;canvas&gt; ImageData)"]
  end

  subgraph Server["Express API (Node.js)"]
    AUTH["scrypt Auth +<br/>Signed Sessions"]
    ACL["Allowlist Guard<br/>(owner or vault_access)"]
    ROUTER["3-Node Router"]
  end

  DB[("PostgreSQL")]
  GDRIVE["Node A: Google Drive<br/>(k1, k2)"]
  DBOX["Node B: Dropbox<br/>(k3, k4)"]
  LOCAL["Node C: storage_3/<br/>(k5)"]

  STEGO -->|"POST /api/shards (5 opaque PNGs)"| AUTH --> ROUTER
  ROUTER --> GDRIVE & DBOX & LOCAL
  AUTH & ACL <--> DB
```

### Container & Stego Frame Format

**`.enc` File (`SVLT` v1):**
```text
+---------------+---------+---------------+--------------------+------------------------+
| Magic (4B)    | Ver(1B) | HeaderLen(4B) | JSON Header (UTF8) | AES-256-GCM Ciphertext |
| "SVLT"        | 0x01    | uint32 BE     | { vaultId, iv }    | [name+type+data + tag] |
+---------------+---------+---------------+--------------------+------------------------+
                                                  ▲
                                                  └── Passed as AES-GCM Additional Authenticated Data (AAD)
```

**PNG LSB Stego Frame (`SH`):**
```text
[ Magic "SH" (2B) | ShareIndex (1B) | PayloadLen (2B) | CRC32 (4B) | ShareBytes (32B) ]
```

### Data model

```mermaid
erDiagram
  USERS ||--o{ VAULTS : owns
  USERS ||--o{ VAULT_ACCESS : granted
  VAULTS ||--o{ VAULT_ACCESS : allows
  USERS ||--o{ HISTORY : logs

  USERS {
    int id PK
    text username UK
    text password_hash
  }
  VAULTS {
    uuid vault_id PK
    int owner_id FK
    text label
  }
  VAULT_ACCESS {
    int id PK
    uuid vault_id FK
    int user_id FK
    int granted_by FK
  }
  HISTORY {
    int id PK
    int user_id FK
    uuid vault_id
    text action "Encrypt | Decrypt"
    text filename
  }
```

---

## Features

<details open>
<summary><b>🔒 Browser-Side Encryption &amp; Steganography</b></summary>

- Encrypts one or multiple files in a queue (`fileQueue.js`) using Web Crypto `AES-256-GCM` with a fresh 256-bit key and 12-byte IV per file
- Packs original filename and MIME type inside the encrypted payload so even filenames remain confidential
- Fetches 5 random base PNGs from `GET /api/carriers/random` (with a procedural `<canvas>` fallback if `photos/` is empty) and embeds each Shamir share into RGB pixel LSBs (preserving the alpha channel)
- Decrypts any `.enc` file regardless of what it was renamed to on disk
</details>

<details open>
<summary><b>🤝 Owner-Managed Allowlist &amp; Vault Deletion</b></summary>

- View all owned vaults on `vaults.html`
- **Allow / Disallow** any registered username per `vault_id`—disallowed users immediately receive `403` from `/api/shards/:vaultId` even if they hold a copy of the `.enc` file
- **Delete Vault** removes the 5 carrier PNGs from Google Drive, Dropbox, and `storage_3/` and cascades deletion in PostgreSQL, rendering `.enc` copies permanently unrecoverable
</details>

<details>
<summary><b>☁️ Dual Storage Modes (Local 3-Folder &amp; Cloud)</b></summary>

- `STORAGE_MODE=local` routes shards to `storage_1/`, `storage_2/`, and `storage_3/` for zero-credential local testing
- `STORAGE_MODE=cloud` routes `k1–k2` to Google Drive REST v3, `k3–k4` to Dropbox REST v2, and `k5` to `storage_3/` using OAuth2 refresh tokens
</details>

---

## Engineering decisions

| Decision | Why |
|---|---|
| **Browser-side Web Crypto + `<canvas>`** | Keeping key generation, AES-GCM, Shamir, and LSB embedding in the browser means the server never sees plaintext files or the reconstructed key. |
| **`SVLT` binary header + AES-GCM AAD** | Replacing `vaultid_username_file.enc` naming lets users rename `.enc` files freely while ensuring any header tampering fails GCM tag verification. |
| **CRC32 stego frame + 3-of-5 fallback** | Instead of hardcoding `520` bits and slicing `[:3]`, each PNG self-describes its share length and CRC32 so corrupted carriers are skipped automatically. |
| **Native `crypto.scrypt` + `timingSafeEqual`** | Memory-hard password hashing built directly into Node.js with zero native C++ build dependencies on Render. |
| **Zero-SDK REST clients for Drive & Dropbox** | Using native `fetch` against Drive v3 and Dropbox v2 keeps `node_modules` tiny and avoids 100 MB+ SDK bundles. |

---

## Security

| Concern | What's in place |
|---|---|
| Password storage | Per-user 16-byte random salt + `scrypt` (`64`-byte derived key), verified with `crypto.timingSafeEqual` |
| Sessions | `express-session` with `httpOnly`, `sameSite: 'lax'`, `secure` in production (`trust proxy` enabled) |
| SQL injection | 100% parameterized PostgreSQL queries (`$1`, `$2`, ...) across all repositories |
| Tamper resistance | AES-256-GCM authenticates both ciphertext and the `SVLT` header (AAD); CRC32 checks every PNG share |
| Access control | Every `/api/shards/:vaultId`, `/api/vaults/:vaultId/access`, and `DELETE /api/vaults/:vaultId` route checks session identity and ownership/allowlist in PostgreSQL |

---

## API overview

| Route | Access | Purpose |
|---|---|---|
| `POST /api/auth/signup`, `/login`, `/logout`, `GET /me` | public / session | Account registration, login, and session state |
| `GET /api/carriers/random` | authenticated | Returns 5 random base PNGs from `photos/` |
| `POST /api/shards` | authenticated | Stores 5 shard PNGs across the 3 nodes and logs `Encrypt` |
| `GET /api/shards/:vaultId` | owner or allowlist | Verifies access in PostgreSQL and returns carrier PNGs |
| `GET /api/vaults`, `DELETE /api/vaults/:vaultId` | owner | List owned vaults; delete vault + all 5 shards |
| `GET/POST/DELETE /api/vaults/:vaultId/access` | owner | View, allow, or disallow registered users for a vault |
| `GET /api/history`, `POST /api/history/decrypt`, `GET /api/profile` | authenticated | Audit history and per-user encrypt/decrypt counts |

---

## Run it locally

**Prerequisites:** Node.js 20+ and PostgreSQL.

```bash
git clone https://github.com/samarthmantri06-new/Secure_Vault.git
cd Secure_Vault
npm install
cp .env.example .env          # fill in SESSION_SECRET and DATABASE_URL
npm test                      # runs all 16 unit + E2E tests
npm start                     # http://127.0.0.1:3000
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `SESSION_SECRET` | ✅ | Random 64-char hex session signing key |
| `DATABASE_URL` | ✅ | PostgreSQL connection string (tables auto-created on boot) |
| `STORAGE_MODE` | | `local` (default, uses `storage_1–3/`) or `cloud` (Drive + Dropbox + `storage_3/`) |
| `PORT` | | Defaults to `3000` |
| `DRIVE_FOLDER_ID` | for `cloud` | Google Drive folder ID for shards `k1–k2` |
| `GOOGLE_CLIENT_SECRET_PATH` · `GOOGLE_TOKEN_PATH` | for `cloud` | Paths to gitignored Google OAuth `client_secret.json` and `token.json` |
| `DROPBOX_SECRETS_PATH` | for `cloud` | Path to gitignored `dropbox_secrets.json` (`APP_KEY`, `APP_SECRET`, `REFRESH_TOKEN`) |

---

## Project structure

```text
Secure_Vault/
├── client/
│   ├── api/                 # Fetch wrappers (auth, vault, access, history)
│   ├── container/           # SVLT binary header & payload packing
│   ├── crypto/              # Web Crypto AES-256-GCM micro-modules
│   ├── flows/               # Browser encryptFlow & decryptFlow
│   ├── pages/               # Page controllers, fileQueue & passwordToggle
│   ├── shamir/              # GF(256) 3-of-5 Shamir split & Lagrange combine
│   └── stego/               # CRC32 framing, Canvas bridge & RGBA LSB embed/extract
├── server/
│   ├── auth/                # scrypt hashing, timingSafeEqual & session guards
│   ├── config/              # Env validation
│   ├── db/                  # PostgreSQL pool, schema & parameterized repos
│   ├── routes/              # auth, carriers, shards, vaults, access, history
│   ├── storage/             # localNode, gdriveNode, dropboxNode & nodeRouter
│   └── validators/          # Username & password rules
├── public/                  # HTML pages + modular CSS (tokens, layout, components, auth, effects)
└── tests/                   # 16 unit, repository, route, cloud & E2E tests
```

---

## Known limitations and roadmap

- [ ] **Shared With Me view:** List vaults where you are on the allowlist on `vaults.html`
- [ ] **Rate limiting & CSRF tokens:** Add fixed-window rate limiting on `/api/auth/*` and CSRF protection
- [ ] **PostgreSQL session store:** Persist sessions across server restarts (`connect-pg-simple`)
- [ ] **Web Worker encryption:** Offload AES-GCM and `<canvas>` stego to a Web Worker for large files

---

## Author

**Samarth Mantri** · B.Tech Information Technology, NIT Karnataka, Surathkal

[GitHub](https://github.com/samarthmantri06-new) · [LinkedIn](https://www.linkedin.com/in/samarth-mantri-615118330/)
