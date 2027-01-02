# HAVEN — Every Life Matters

Privacy-first digital safety. [Haven Care](https://haven-every-life-matters.vercel.app/) · [Security policy](SECURITY.md) · [Release readiness](docs/release-readiness.md)

**Haven Shield 0.2.0 is a development MVP, not an official signed release.** Care is the separate public website. Sentinel remains future endpoint work. No public installers exist yet; do not use this preview as the sole safeguard for sensitive evidence.

## Implemented source

- EN/AR and RTL, desktop sidebar/mobile navigation, light/dark themes and reduced motion.
- Local message indicators, URL parsing without contacting destinations, file headers/hashes, bounded PDF text extraction and bundled OCR.
- Four-level incident questionnaire, immediate Care access and protective checklist.
- AES-256-GCM evidence vault, passphrase wrapping, optional native OS key wrapping, idle/background locking, encrypted backup/import, original hashes and derived-copy relationships.
- Editable JSON/PDF reports with selected evidence metadata and deliberate exports; no automatic submissions.
- Read-only Windows/macOS adapters, manual integrity comparison, limited offline CVE example and separate optional YARA/Volatility adapters.
- Optional release notices, signed-rule verification, narrow Tauri ACL, pinned locks/assets/actions, platform candidate workflows and fail-closed release preflight.

Findings are indicators, not proof or guarantees. Automatic monitoring, biometric/PIN unlock, Android Keystore, complete antivirus coverage and an operational signed automatic updater are **not implemented**. See the [platform matrix](docs/platforms.md).

## Run locally

Node 24, pinned Rust and [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) are required.

```sh
npm ci --ignore-scripts
npm run assets
npm test
npm run check
npm run build
npm run dev
```

The browser preview has no native device checks or OS key binding. Run the native desktop app with `npm run tauri -- dev`. [Build instructions](docs/building.md) explain platform toolchains and unreleased candidates.

```sh
cargo test -p haven-native --locked
cargo clippy -p haven-native --locked -- -D warnings
npm run test:archive
```

The asset script verifies pinned public OCR models/fonts and bundles them locally; there is no runtime OCR cloud API.

| Path | Responsibility |
| --- | --- |
| `apps/care/public` | Preserved Care website and distribution hub |
| `apps/shield` | Separate Tauri 2 app and browser preview |
| `packages/core` | Local analysis, response, vault and verification |
| `packages/design` | Shared visual tokens |
| `crates/shield-native` | Standard crypto integrations and fixed native checks |
| `tools/forensics.py`, `rules` | Explicit offline desktop analysis |
| `.github/workflows` | Security checks, candidates and release preflight |
| `prototypes/web-v0.1` | Preserved archival module |

Read the [architecture](docs/architecture.md), [threat model](docs/threat-model.md), [vault/recovery design](docs/vault.md), [update design](docs/updates.md), [audit](docs/audit.md) and [validation](docs/validation.md).

No mandatory accounts, paid APIs, ads, evidence uploads or cloud evidence storage. Optional release checks reveal normal network metadata to GitHub. User-opened support links leave the app. Encryption cannot protect an unlocked compromised device against malware, screenshots, privileged memory access or coercion.

Development uses free/open-source tools. Production certificates, Apple memberships/notarization and store distribution can incur fees. Signing secrets belong in protected secure stores or GitHub environment secrets, never source or binaries. Public release stays blocked until signing, platform acceptance and independent review are complete.
