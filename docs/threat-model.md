# Threat model — Shield development MVP

Assets: evidence confidentiality/integrity, user autonomy, installation keys, honest findings, authentic releases and immediate Care access. Assume an authorized user and trusted OS. Inputs, imports, URLs, forensic JSON and network responses remain untrusted.

| Threat | Implemented control | Remaining risk / requirement |
| --- | --- | --- |
| Disk disclosure | AES-GCM, strong passphrase, optional OS wrapping, ciphertext storage | Independent review; browser has no OS binding |
| Vault tampering | Authenticated encryption, bounded native strict envelope | Semantic/migration/failure tests need expansion |
| Guessing | PBKDF2 600,000; 12-character minimum; local backoff | Offline guessing and resettable counters remain possible |
| Unlocked exposure | Idle/background lock; DOM removal | JS strings/paging/crash dumps/malware cannot be erased reliably |
| Malicious files | Selection/attestation; size/page/pixel/time limits; workers; no execution | Fuzzing and resource isolation pending |
| XSS/native abuse | Escaping/textContent, CSP, declared ACL, no remote capabilities/generic commands | Bundle signing and patched WebView required |
| URL deception/SSRF | Text parsing only; no DNS/fetch/expansion | Incomplete heuristics and false positives |
| False guilt/reassurance | Explainable indicators, confidence, no-proof/no-guarantee labels | Bilingual corpus accuracy review pending |
| Crisis misrouting | Immediate-danger yes/uncertain override; Care always accessible | No clinical diagnosis, rescue or dispatch |
| Save corruption | New encrypted pending file, sync, atomic replacement | Recovery/migration UI and acceptance pending |
| Malicious update | Unconfigured installer trust fails closed; signed literal rules/expiry/version checks | Operational keys, persistent version floor and install recovery pending |
| Forensic misuse | Explicit authorization; offline plugin allowlist; bounded output/time | Run optional tools in resource-limited VM with readonly input mounts |
| Supply-chain compromise | Pinned locks/actions/assets, audit CI, CODEOWNERS, token-history checks | Admin must verify hosted scanning, branch/environment policy and provenance |
| Coercive collection | Non-explicit attestation; no imagery solicitation; deliberate exports | Tool cannot establish legal authority or consent |

No claim of complete antivirus coverage, tamper impossibility, guaranteed recovery or protection against privileged OS compromise. No covert monitoring, remote administration, hidden access, OS bypass or settings changes. Revisit this model before adding privileges, parsers, update channels or telemetry.
