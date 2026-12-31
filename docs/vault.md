# Vault and recovery — development MVP

Each vault generates a 32-byte data encryption key and 32-byte salt with the platform CSPRNG. WebCrypto AES-256-GCM encrypts records with fresh random 12-byte nonces, 128-bit tags and versioned associated data. PBKDF2-SHA256 (600,000 iterations) derives a wrapping key from a 12–1024 character passphrase. Imported CryptoKeys are non-extractable. No custom cipher is used.

Optional native binding wraps the password-encrypted key envelope again using RustCrypto AES-GCM. A random installation key stays in the OS keyring and is never returned to JavaScript. Windows uses Credential Manager; macOS/iOS use Keychain; Linux secure-store integration is deferred. Requested native binding fails closed without plaintext fallback. Android Keystore, biometric and short-PIN authentication are not implemented. Native keyring support does not establish hardware-backed/biometric protection.

Records, names, notes, dates, original attachments and hashes are encrypted together. Derived records reference an original record ID. The envelope exposes only format/KDF parameters, salt, random installation reference, binding type, nonces and ciphertext. Native strict validation rejects unknown plaintext fields. Browser preview stores ciphertext in IndexedDB; native app uses fixed application-data `evidence.hvn`.

Two-minute idle/background locking drops data/key references and removes decrypted records/report fields from the DOM. JS strings, clones, runtime copies, paging and crash dumps cannot be guaranteed zeroized. No evidence logging, crash upload, raw caching or automatic plaintext backup is included. Native device encryption and a trusted locked OS remain necessary. Malware/privileged memory access on an unlocked device are outside this protection.

Native save creates `evidence.pending`, syncs it and atomically renames it over the encrypted vault. Failed writes preserve the prior vault; a pending encrypted file may remain and block further writes. Preserve both encrypted files before recovery. Validate/unlock them on the original installation, verify the desired copy, and only then remove a stale pending file. Automatic crash-recovery/migration UI is pending and blocks production release.

Portable export deliberately removes OS binding while retaining passphrase encryption. Store that backup and a strong passphrase separately. There is no reset, escrow, master key or backdoor. Losing a passphrase or installation key may make recovery impossible. Explicitly exported plaintext reports are outside vault protection.

Unlock backoff begins after five failures (30 seconds, growing to a five-minute maximum). Non-sensitive counters survive normal restarts, but local modification can reset them; they do not stop offline guessing. Deletion removes the encrypted local file, not exported copies, and cannot guarantee physical flash erasure. Independent crypto/key-management review is required before sensitive production use.
