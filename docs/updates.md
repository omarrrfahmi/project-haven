# Update trust

Optional startup/daily/weekly release notices contact only the official repository's GitHub Releases API, omit credentials/referrer and contain no incident content or device identifiers. Checks default off. GitHub still sees ordinary IP/network metadata and request headers. No software is installed by release notices.

The desktop Tauri updater dependency/capability is present, but its key and endpoint are deliberately unconfigured; installation is disabled. Do not insert dummy keys or disable signature verification. An operational signed automatic updater remains a release blocker.

Before enabling it: generate real Tauri signing keys offline, protect private keys/passwords in a reviewed `official-release` environment, provision the public key in the signed app, publish tested matching-platform signed artifacts/manifests, reject other owners/schemes/version downgrades, display notes/critical notices, and require user-controlled installation. Test interrupted installation, disk exhaustion, wrong keys, corruption, rollback and encrypted-data migrations/recovery. Windows publisher signing and Apple signing/notarization are separate.

Independent rule import verifies Ed25519 before parsing, limits payloads to 64 KB, accepts bounded literal rules (no supplied code/regex), rejects expiry and same/older numeric versions. Tests cover these failures. `VITE_HAVEN_RULE_PUBLIC_KEY` is a public trust anchor and absent by default; imports are then disabled. Imported rules are session-only. Persistent authenticated version floors and operational key rotation/revocation are pending before automatic rule downloads.

Android must follow authorized install/store mechanisms; iOS must use TestFlight/App Store. No policy bypass exists. Release preflight requires real keys and all `release-status.json` controls and intentionally has no publishing step. Candidate artifacts are explicitly unreleased. Before publication configure protected branches/release-environment reviewers, produce npm/Cargo SBOMs, attach build provenance and validate platform signing. Current builds are not claimed byte-identical reproducible or attested official releases.
