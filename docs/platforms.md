# Platform compatibility

All public installers remain unavailable. Source/configuration is not platform acceptance.

| Capability | Windows | macOS | Android | iOS | Linux future |
| --- | --- | --- | --- | --- | --- |
| Shared EN/AR UI, local analysis, response, reports | Implemented source | Same | Same | Same | Same |
| PDF/OCR | Implemented; native QA pending | QA pending | Device QA pending | Device QA pending | QA pending |
| Portable encrypted vault | Implemented core | Same | Same | Same | Same |
| Installation key wrapping | Credential Manager | Keychain adapter | **Not implemented** | Keychain adapter, device QA pending | Deferred; portable only |
| Biometrics / short PIN | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented |
| Read-only observations | Build/hotfix, BitLocker, firewall, Defender, narrow screensaver policy | Version, FileVault, firewall, Gatekeeper | Unsupported | Unsupported | Unsupported |
| Permission/root/jailbreak/network checks | Unsupported | Unsupported | Unsupported | Unsupported | Unsupported |
| Cross-app monitoring | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented |
| YARA/Volatility | Optional separate CLI | Optional separate CLI | No | No | Optional CLI |
| Integrity monitoring | Manual selected-file hash comparison | Same | Same | Same | Same |
| Signed installation/update | Disabled pending trust and acceptance | Disabled | Authorized installation pending | App Store/TestFlight pending | Pending |
| Candidate target | x64 NSIS/MSI | Apple Silicon + Intel app/DMG | APK/AAB | Simulator; signed archive pending | Deferred |

Provisional configuration floors: Windows 10/11 x64 with WebView2, macOS 11+, Android API 26+, iOS 15+. These are not verified support commitments. Windows GNU compile checks do not replace MSVC installer acceptance. This Windows host cannot accept Mac/mobile runtime behavior. Those platforms require their own toolchains, devices and signing.

Denied checks remain `failed`, absent adapters remain `unsupported`, and neither counts as secure. No overall secure verdict is computed. OS version/hotfix queries cannot establish current patch completeness. Native technical output may remain English pending qualified localization. No remediation changes settings.

Mobile native save/export URI handling is not accepted yet and may be unsupported by the current local-path bridge; reports and portable backups require platform-specific export testing/adapters before mobile release.
