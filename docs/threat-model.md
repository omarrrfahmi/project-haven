# Initial threat model

**Scope:** Proposed personal device-security applications and the existing public web entry point. This is a working design document, not evidence that controls are implemented or verified.

## Assets to protect

- User privacy and device integrity.
- Credentials, account sessions and recovery methods.
- Sensitive records and guidance inputs.
- Authenticity of future application installers and updates.
- Accuracy and availability of safety information.

## Representative threats

| Threat | Proposed defensive approach | Status |
| --- | --- | --- |
| Phishing and malicious links | Explainable warnings and safe navigation guidance | Planned |
| Account compromise | Guidance on recovery, session review and strong authentication | Planned |
| Unsafe device configuration | Local posture checks and user-approved remediation guidance | Planned |
| Suspicious applications | Platform-supported indicators with uncertainty and false-positive controls | Planned |
| Malicious or altered installers | Signed distribution and integrity verification | Planned |
| Abuse of security tooling | Explicit consent, narrow privileges, transparent user controls | Design principle |
| Unintended disclosure of sensitive inputs | Minimize collection and favor local processing | Design principle |

## Trust assumptions

The user owns or is authorized to manage the device. Operating-system APIs and trusted update mechanisms establish platform constraints; Haven must not circumvent them. Third-party content and URLs are untrusted. Device-security findings must never imply guaranteed protection or certainty.

## Non-goals

- Unauthorized investigation or surveillance of other people.
- Credential interception, stealth execution, persistence or bypass of OS controls.
- Automated emergency response or clinical assessments.
- Claims of preventing every exploit or proving a device is free of compromise.

## Validation priorities

Use synthetic scenarios, reproducible check inputs and isolated authorized lab systems. Test false positives, least privilege, removal and failure handling before enabling any protective control. Revisit the threat model whenever a new permission, telemetry path or external service is introduced.
