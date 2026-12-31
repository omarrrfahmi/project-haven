# Security policy

Project Haven is in active development. The current public web portal is available; installable desktop and mobile applications are not yet released.

## Reporting vulnerabilities

Please do not publish exploit details, live credentials, personal information, abuse reports or sensitive evidence in public GitHub issues.

If private vulnerability reporting becomes available for this repository, use that channel. Until a dedicated secure reporting channel is established, do not transmit sensitive evidence through public channels. A non-sensitive issue requesting a private contact method is acceptable.

A useful report contains a concise description, affected component and version, impact, reproducible steps using authorized test data, and any relevant redacted evidence. Never test against real users or third-party systems without authorization.

## Engineering boundaries

- Defensive security checks must operate only on user-owned or expressly authorized devices.
- Any monitoring must require informed, explicit consent and be clearly visible to the user.
- Use least privilege; do not bypass operating-system restrictions or security controls.
- Avoid collecting unnecessary device identifiers, user content, credentials and other sensitive information.
- Do not commit secrets, private logs, real incident reports or unredacted evidence.
- Do not claim complete security, guaranteed prevention or professional emergency response.

## Release security

The Shield development MVP includes restricted native commands, authenticated local encryption, pinned dependencies/assets and release gates. It has not completed independent review or platform acceptance; no official installers are published. See [release readiness](docs/release-readiness.md), [vault limitations](docs/vault.md), [threat model](docs/threat-model.md) and [validation record](docs/validation.md).

Official releases require real platform signing, verified update trust, complete SBOMs/build provenance, reviewed migrations/recovery and acceptance tests. Never bypass security checks to publish a candidate. Protect main/release workflows and the official-release environment; enable repository secret scanning and dependency alerts. Configuration files do not prove these hosted policies are enabled.

If a credential is exposed, revoke/rotate it at its provider, audit access and affected artifacts, and then remove it from source/history using a coordinated process. Removing only the newest copy is insufficient. Never paste secret values into issues or logs.

The web portal provides a digital-safety entry point; it is not a replacement for emergency services, qualified professional support, or established endpoint security products.
