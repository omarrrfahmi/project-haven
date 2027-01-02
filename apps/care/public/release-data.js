// Generated from releases.json by tools/sync-site.mjs.
export default {
  "schema": 1,
  "version": "0.2.0-dev",
  "released": false,
  "platforms": [
    {
      "id": "windows",
      "name": "Windows",
      "requirements": "Windows 10/11, x64; WebView2 runtime",
      "status": "testing",
      "detail": "Source and native adapter available. Installer testing, Windows signing and release approval pending."
    },
    {
      "id": "macos",
      "name": "macOS",
      "requirements": "macOS 11+; Apple Silicon and Intel builds planned",
      "status": "pending",
      "detail": "Build configuration available. Mac testing, Developer ID signing and notarization pending."
    },
    {
      "id": "android",
      "name": "Android",
      "requirements": "Android 8+ (API 26); final device requirements pending testing",
      "status": "pending",
      "detail": "Shared modules available. Android native key storage, APK/AAB testing and release signing pending."
    },
    {
      "id": "ios",
      "name": "iOS",
      "requirements": "iOS 15+; final device requirements pending testing",
      "status": "pending",
      "detail": "Shared modules available. Xcode/device testing, signing, and TestFlight/App Store approval pending."
    }
  ]
};
