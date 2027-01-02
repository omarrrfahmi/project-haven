# Release readiness — 0.2.0 development MVP

**Not ready for official distribution or high-sensitivity evidence reliance.** No public installable release is published. The website hub must retain unavailable statuses until each package is real, signed and tested.

Implemented source: local rule engine, bilingual responsive UI, four-level response, encrypted vault, explicit reports, selected-file hashes, narrow desktop observations, optional forensic adapter, candidate CI and release preflight.

Blocking items:

- [ ] Independent crypto/key management, native command and parser review.
- [ ] Vault crash recovery/migration, corrupt-import and power-loss acceptance.
- [ ] Windows MSVC installer/runtime and least-privilege acceptance.
- [ ] Both Mac architectures, signing and notarization.
- [ ] Android device QA, Keystore, signed APK/AAB and authorized installation.
- [ ] iOS device QA, provisioning and TestFlight/App Store workflow.
- [ ] Real updater/rule key custody, persistent rollback protection, verified install and failure recovery.
- [ ] Signed official packages, published checksums, full npm/Cargo SBOM and build attestation.
- [x] Shared/native/security CI executed remotely: run [53246237892](https://github.com/omarrrfahmi/project-haven/actions/runs/53246237892) on merged main passed, including 38 shared tests, 5 native tests and the final Rust audit.
- [ ] Repository branch and release-environment protections independently verified.
- [ ] Offline OCR/PDF and optional forensic runtime/limits on each supported platform.
- [ ] Representative bilingual detection accuracy/false-positive evaluation.
- [ ] WCAG 2.2 AA, keyboard/screen-reader, Arabic, resource-directory and performance review.

The machine-readable gate is docs/release-status.json. It intentionally leaves these controls false. A configured preflight does not publish anything. Development is zero-cost with open-source tools; official certificates, Apple enrollment and store accounts may cost money. No exact fee is promised.

Candidate build evidence: [53246597558](https://github.com/omarrrfahmi/project-haven/actions/runs/53246597558) passed both macOS architectures, Android debug and iOS simulator builds. Windows NSIS packaging completed, but MSI packaging failed because the bundle configuration did not reference the checked-in ICO. The configuration now lists the existing platform icons; acceptance of the corrected build remains pending. CI artifacts are explicitly unreleased and are not device acceptance, publisher signing, notarization, or official distribution approval.
