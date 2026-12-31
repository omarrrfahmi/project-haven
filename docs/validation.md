# Validation record

Executed locally on Windows using synthetic/authorized development data:

- 38 Node tests passed: preserved Care behavior plus Shield indicators, Arabic normalization, all 16,384 questionnaire combinations, header/size/dimension bounds, integrity, encrypted roundtrip/tamper/wrong-passphrase/native-binding behavior, unlock backoff and signed-rule expiry/tamper/rollback rejection.
- 17 archived routing checks passed after isolating its CommonJS package scope.
- 5 native Rust tests passed for authenticated wrapping/tamper, distinct nonces, strict envelope rejection and unsupported/failure handling.
- Native crate Clippy with warnings denied passed; Tauri Windows GNU compile check passed before the final opener API portability adjustment. Full GNU development linking failed with an export-ordinal limit. No executable/installer acceptance is claimed; the MSVC CI build is configured.
- Vite production build passed, main bundle approximately 90 KB uncompressed after lazy PDF export loading.
- npm audit returned zero known advisories for the pinned dependency graph at the time checked; this is not a security guarantee.
- CSP/native-permission/download-status/asset-source boundary checks passed.
- Chrome UI: synthetic blackmail produced explained High indicators; uncertain immediate danger produced Critical with immediate Care; 390×844 Arabic RTL navigation rendered; synthetic vault create/save/lock removed decrypted content; no preview console errors observed.

Not executed/accepted: Mac/Android/iOS runtime; official installer signing; operational updater install/recovery; real forensic memory analysis; full fuzzing; independent crypto review; complete accessibility or detection-accuracy evaluation. Bundled OCR extracted a synthetic image locally, English/Arabic PDF downloads succeeded, and local PDF extraction read the generated English report. Arabic visual/ordering checks and wider platform acceptance remain pending. The optional YARA adapter matched the synthetic test-marker rule without changing input bytes. Native dependency audit was moved to CI after stopping a resource-heavy local auditor installation; no local Rust audit pass is claimed. Build workflows are configuration, not evidence they have run. All release blockers remain explicit.
