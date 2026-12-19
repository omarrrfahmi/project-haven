# Haven — Development roadmap

This roadmap describes intended work, not an assurance that features are already implemented. Milestones will be revised after technical feasibility, privacy and security reviews.

## Phase 0 — Public web portal

- [x] Launch the official project website.
- [ ] Confirm the deployed web source and publish the reviewed source.
- [ ] Establish release notes, reporting channels and project documentation.

## Phase 1 — Desktop security foundation

- [ ] Design a local-first device posture assessment.
- [ ] Prototype read-only checks for supported operating-system versions, update status and relevant security settings.
- [ ] Present actionable, explainable remediation suggestions.
- [ ] Test against isolated, authorized lab devices.
- [ ] Publish platform-specific requirements and a verified development build.

## Phase 2 — Threat awareness

- [ ] Explore privacy-preserving phishing and malicious URL warnings.
- [ ] Evaluate suspicious application indicators and explain limitations.
- [ ] Develop user-controlled security notifications, with false-positive safeguards.
- [ ] Document threat-model coverage and exclusions.

## Phase 3 — Mobile applications

- [ ] Assess Android security APIs and permission requirements.
- [ ] Assess iOS sandbox, platform APIs and distribution restrictions.
- [ ] Design opt-in, platform-appropriate checks and practical guidance.
- [ ] Validate accessibility, privacy and battery impact.

Mobile applications will not promise desktop-equivalent system access or unsupported monitoring.

## Phase 4 — Release readiness

- [ ] Independent security review and threat-model reassessment.
- [ ] Signed build artifacts, verified download integrity and versioned release notes.
- [ ] Clear onboarding, uninstall and recovery instructions.
- [ ] Publish installers on the official website when release criteria are met.

## Release criteria

Each released capability must have documented scope, appropriate permissions, reproducible testing, handling of failure modes, privacy safeguards, and clear user-facing limitations.
