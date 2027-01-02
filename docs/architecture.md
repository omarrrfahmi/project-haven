# Shield architecture — development MVP

Care is a static public website. Shield is a separate Tauri 2 application sharing bounded local JavaScript modules and design tokens. Sentinel is future work. The archived prototype is preserved.

```mermaid
flowchart TD
    User[Authorized user] --> Care[Static Care and distribution hub]
    User --> UI[Shield EN / AR interface]
    UI --> Core[Local bounded analysis and response]
    UI --> Vault[AES-GCM evidence vault]
    Vault --> Native[Narrow Tauri command ACL]
    Native --> Keys[OS secure key store where supported]
    Native --> Disk[Fixed ciphertext-only file]
    Native --> Checks[Fixed read-only OS queries]
    UI --> Export[Explicit export and save dialog]
    UI -. optional notices only .-> GitHub[Official GitHub Releases]
```

No production shell/filesystem plugin capability is granted to the webview. Custom commands are declared in build.rs and allowlisted for the bundled main window; remote pages get no capability. Native queries use fixed programs/arguments, bounded output and timeouts. User inputs never become shell commands. Unsupported/denied checks remain unknown.

Voluntary text/files stay local. URLs are never fetched or expanded. Attachments retain original bytes plus hashes; derived records reference originals. Reports contain selected metadata and never automatically attach originals or submit anything. Analysis/drafts remain in memory; only preferences and unlock counters are unencrypted metadata.

PDF parsing uses a bundled worker with evaluation disabled. OCR models/fonts are local; byte/page/pixel/time limits reduce hostile-input exposure. Stronger parser isolation, fuzzing and native memory quotas still require review.

The separate Python adapter is manual/offline, never a production shell bridge. It permits reviewed YARA test rules and a small Volatility process/module allowlist. No Metasploit dependency, payload generation, memory acquisition or credential plugin is included.

Shared tokens originate in packages/design/tokens.css and are copied to Care. The app includes labels/focus/RTL/reduced motion; raw OS output and some technical findings remain English. Mobile reuses core/UI, with native assessments unsupported and Android installation-bound key storage pending. Candidate workflows initialize generated platform projects from the pinned CLI; execution/device acceptance is required before claiming support.
