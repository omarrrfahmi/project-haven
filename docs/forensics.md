# Optional offline defensive forensics

The app has no exploit executor, arbitrary command interface, memory acquisition or credential extraction. JSON imports are displayed as untrusted observations, not verified proof.

`tools/forensics.py` is a separate manual adapter requiring `--authorized` and an explicit regular file. Install optional dependencies yourself in a dedicated virtual environment. Use a disposable resource-limited VM, networking disabled, read-only input mounts and no host credentials. The app never installs or runs these tools automatically.

```sh
python tools/forensics.py yara authorized-synthetic.txt --authorized > local-result.json
python tools/forensics.py volatility authorized-memory.raw --authorized --plugin windows.pslist.PsList > local-result.json
```

YARA permits only the reviewed bundled EICAR test-marker rule, not a production malware database. No imports/includes or recursive scan. Max input 20 MB, match timeout 20 seconds. Review any expanded rules before changing the allowlist.

Volatility permits only `windows.pslist.PsList`, `windows.dlllist.DllList` and `linux.pslist.PsList` on pre-existing compatible authorized images up to 20 GB. Timeout 90 seconds; output is bounded. A caller-managed VM must enforce memory/CPU quotas, particularly on Windows. Symbols must be provisioned offline. Unsupported image/tool errors fail safely. No dump, credential, injection or acquisition plugin is exposed.

Input hashes must match before/after. Results are bounded JSON explicitly exported/imported. Optional tool runtime acceptance is pending; neither tool is bundled for mobile.

Metasploit belongs only in a separate disposable authorized lab, never production dependencies. Use synthetic owned targets, isolated virtual networking, no production credentials and no mounted evidence vault. This repository provides no exploit instructions, payloads or automatic execution. Only reviewed non-exploitative checks may be ported into fixed native adapters with regression tests.
