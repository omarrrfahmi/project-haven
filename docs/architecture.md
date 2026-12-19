# Proposed architecture

**Status:** Design proposal; components below are planned unless explicitly identified as live.

## System overview

The public web portal is Haven's live entry point for digital safety. Future applications are intended to offer local device-security assessments and guidance subject to operating-system restrictions.

```mermaid
flowchart TD
    User[Device owner] --> Portal[Live web portal]
    User --> Client[Planned desktop or mobile client]
    Client --> Consent[Consent and permission manager]
    Consent --> Assess[Local security posture assessment]
    Assess --> Findings[Explainable risk findings]
    Findings --> Advice[Remediation guidance]
    Client -. optional, opt-in .-> Updates[Verified update channel]
```

## Planned components

| Component | Responsibility |
| --- | --- |
| Web portal | Product information, digital-safety guidance and future release distribution |
| Client UI | Accessible risk summaries, user choices and remediation guidance |
| Platform adapter | Supported OS-specific, read-only posture checks |
| Assessment engine | Explainable rules, normalized results and confidence/limitations |
| Consent manager | Explicit opt-in, minimum permissions, clear revocation |
| Update channel | Signed, versioned releases and integrity verification |

## Data and trust boundaries

Prefer local processing. Export only data the user explicitly chooses to share, with redaction where necessary. Avoid collecting sensitive communications, credentials, private files or identifying telemetry by default. Document retention, deletion and any network transmission before introducing external services.

## Platform constraints

Android and iOS have distinct sandboxing and permission models. Windows, macOS and Linux also require platform-specific implementations. A shared interface may be useful, but security capabilities must reflect the actual API access and limitations on each system.

## Next engineering step

Build and validate one low-risk, read-only desktop posture-check prototype on an authorized test device before expanding to detection, monitoring or automated remediation.
