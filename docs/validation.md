# Validation record

Executed locally on Windows using synthetic/authorized development data:

- 37 Node tests passed: preserved Care behavior plus Shield indicators, Arabic normalization, all 16,384 questionnaire combinations, header/size/dimension bounds, integrity, encrypted roundtrip/tamper/wrong-passphrase/native-binding behavior, unlock backoff and signed-rule expiry/tamper/rollback rejection.
- 17 archived routing checks passed after isolating its CommonJS package scope.
- 5 native Rust tests passed for authenticated wrapping/tamper, distinct nonces, strict envelope rejection and unsupported/failure handling.
- Native crate Clippy with warnings denied passed; Tauri Windows GNU compile check passed before the final opener API portability adjustment. Full development build is being checked separately; do not infer installer acceptance.
- Vite production build passed, main bundle approximately 90 KB uncompressed after lazy PDF export loading.
- npm audit returned zero known advisories for the pinned dependency graph at the time checked; this is not a security guarantee.
- CSP/native-permission/download-status/asset-source boundary checks passed.
- Chrome UI: synthetic blackmail produced explained High indicators; uncertain immediate danger produced Critical with immediate Care; 390×844 Arabic RTL navigation rendered; synthetic vault create/save/lock removed decrypted content; no preview console errors observed.

Not executed/accepted: Mac/Android/iOS runtime; official installer signing; operational updater install/recovery; real forensic memory analysis; full fuzzing; independent crypto review; complete accessibility or detection-accuracy evaluation. PDF/OCR runtime and output checks require additional validation. Build workflows are configuration, not evidence they have run. All release blockers remain explicit.
