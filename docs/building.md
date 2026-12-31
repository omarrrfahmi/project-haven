# Build and installation

No official public installer exists yet. Do not bypass SmartScreen, Gatekeeper or certificate warnings for an unverified file.

Install Node 24, the Rust toolchain pinned in `rust-toolchain.toml`, and [Tauri platform prerequisites](https://v2.tauri.app/start/prerequisites/): MSVC/WebView2 on Windows, Xcode on Mac, JDK/SDK/NDK on Android and Xcode on Mac for iOS.

```sh
npm ci --ignore-scripts
npm run assets
npm test
npm run check
npm run build
npm run tauri -- dev
```

`npm run dev` is a browser preview without native checks/OS key binding. Native candidate commands:

```sh
npm run tauri -- build --bundles nsis,msi
# macOS, with the appropriate Rust target installed:
npm run tauri -- build --target aarch64-apple-darwin --bundles app,dmg
# Android, with JAVA_HOME / ANDROID_HOME / NDK_HOME configured:
npm run tauri -- android init --ci
npm run tauri -- android build --debug --apk --aab
# iOS: Mac only; physical-device archives require Apple provisioning:
npm run tauri -- ios init --ci
```

Generated mobile projects are initialized by the pinned CLI and excluded from version control. Candidate workflows require actual execution and device acceptance. Debug/unsigned artifacts are not official packages. Native artifacts live under workspace `target/`.

The asset script downloads models/fonts from immutable official commits and verifies `tools/assets.lock.json`. Never refresh hashes merely to silence a mismatch. Runtime OCR, PDF parsing and fonts are bundled locally. Licenses are included. Icons derive from HAVEN's local SVG logo. Shared design tokens are copied into Care by the asset script.

Troubleshooting: browser native checks being unavailable is expected; denied native queries remain unknown without elevation; asset hash mismatch must stop the build; encrypted pending saves require the preservation-first recovery in `vault.md`; moved native-bound vaults require an exported portable backup; GNU compile success does not replace Windows MSVC installer tests.

Care deploys separately. Root `vercel.json` serves only `apps/care/public` with restrictive CSP, anti-framing and no-referrer headers. There is no evidence upload endpoint/backend. Do not copy the native app into the Care public directory.

Asset hashes authenticate raw upstream files before optional gzip compression, avoiding platform/zlib differences. Arabic report exports use the bundled OFL-licensed Amiri font for Latin and Arabic coverage; the interface retains Noto Naskh Arabic.
