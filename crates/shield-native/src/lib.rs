pub mod defense;
use aes_gcm::{
    aead::{Aead, Payload},
    Aes256Gcm, KeyInit, Nonce,
};
use base64::{engine::general_purpose::STANDARD, Engine};
use rand::{rngs::OsRng, RngCore};
use serde::{Deserialize, Serialize};
use zeroize::Zeroizing;
const CONTEXT: &[u8] = b"HAVEN-device-key-wrap-v1";

#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Sealed {
    pub iv: String,
    pub ciphertext: String,
}

fn seal_key(key: &[u8], value: &[u8]) -> Result<String, String> {
    if value.len() > 4096 {
        return Err("Key envelope too large".into());
    }
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|_| "Invalid key")?;
    let mut nonce = [0u8; 12];
    OsRng.fill_bytes(&mut nonce);
    let output = cipher
        .encrypt(
            Nonce::from_slice(&nonce),
            Payload {
                msg: value,
                aad: CONTEXT,
            },
        )
        .map_err(|_| "Key protection failed")?;
    serde_json::to_string(&Sealed {
        iv: STANDARD.encode(nonce),
        ciphertext: STANDARD.encode(output),
    })
    .map_err(|_| "Key envelope failed".into())
}
fn unseal_key(key: &[u8], value: &str) -> Result<Zeroizing<Vec<u8>>, String> {
    if value.len() > 8192 {
        return Err("Key envelope too large".into());
    }
    let envelope: Sealed = serde_json::from_str(value).map_err(|_| "Invalid key envelope")?;
    let nonce = STANDARD.decode(envelope.iv).map_err(|_| "Invalid nonce")?;
    if nonce.len() != 12 {
        return Err("Invalid nonce size".into());
    }
    let data = STANDARD
        .decode(envelope.ciphertext)
        .map_err(|_| "Invalid key envelope")?;
    let cipher = Aes256Gcm::new_from_slice(key).map_err(|_| "Invalid key")?;
    cipher
        .decrypt(
            Nonce::from_slice(&nonce),
            Payload {
                msg: &data,
                aad: CONTEXT,
            },
        )
        .map(Zeroizing::new)
        .map_err(|_| "Native key protection could not be verified".into())
}

#[cfg(any(windows, target_os = "macos", target_os = "ios", target_os = "linux"))]
fn installation_key(create: bool) -> Result<Zeroizing<Vec<u8>>, String> {
    let entry = keyring::Entry::new("org.haven.shield", "installation-wrapping-key-v1")
        .map_err(|_| "Native secure store unavailable")?;
    match entry.get_secret() {
        Ok(key) if key.len() == 32 => Ok(Zeroizing::new(key)),
        Err(keyring::Error::NoEntry) if create => {
            let mut key = Zeroizing::new(vec![0u8; 32]);
            OsRng.fill_bytes(&mut key);
            entry
                .set_secret(&key)
                .map_err(|_| "Cannot save to native secure store")?;
            Ok(key)
        }
        _ => Err("The installation key is unavailable; no plaintext fallback is used".into()),
    }
}
#[cfg(not(any(windows, target_os = "macos", target_os = "ios", target_os = "linux")))]
fn installation_key(_create: bool) -> Result<Zeroizing<Vec<u8>>, String> {
    Err("Native secure-store adapter is not implemented on this platform".into())
}
pub fn device_seal(value: &str) -> Result<String, String> {
    seal_key(&installation_key(true)?, value.as_bytes())
}
pub fn device_unseal(value: &str) -> Result<String, String> {
    let plain = unseal_key(&installation_key(false)?, value)?;
    String::from_utf8(plain.to_vec()).map_err(|_| "Invalid protected key".into())
}
pub fn native_binding_supported() -> bool {
    cfg!(any(
        windows,
        target_os = "macos",
        target_os = "ios",
        target_os = "linux"
    ))
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct VaultEnvelope {
    format: String,
    version: u32,
    kdf: String,
    iterations: u32,
    salt: String,
    installation: String,
    binding: String,
    key: serde_json::Value,
    payload: Sealed,
}
pub fn validate_ciphertext_file(value: &str) -> Result<(), String> {
    if value.len() > 68 * 1024 * 1024 {
        return Err("Encrypted vault exceeds size limit".into());
    }
    let e: VaultEnvelope =
        serde_json::from_str(value).map_err(|_| "Only supported encrypted vaults can be saved")?;
    if e.format != "haven-shield-vault"
        || e.version != 1
        || e.kdf != "PBKDF2-SHA256"
        || e.iterations != 600_000
        || e.installation.len() != 36
        || !["native", "portable"].contains(&e.binding.as_str())
    {
        return Err("Unsupported vault header".into());
    }
    if STANDARD.decode(e.salt).map_err(|_| "Invalid salt")?.len() != 32 {
        return Err("Invalid salt size".into());
    }
    let key_box: Sealed = if e.binding == "native" {
        serde_json::from_str(e.key.as_str().ok_or("Invalid protected key")?)
            .map_err(|_| "Invalid protected key")?
    } else {
        serde_json::from_value(e.key).map_err(|_| "Invalid key wrapper")?
    };
    for b in [key_box, e.payload] {
        if STANDARD.decode(b.iv).map_err(|_| "Invalid nonce")?.len() != 12
            || STANDARD
                .decode(b.ciphertext)
                .map_err(|_| "Invalid ciphertext")?
                .len()
                < 16
        {
            return Err("Malformed encrypted envelope".into());
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn native_wrapper_roundtrip_and_tamper_rejection() {
        let key = [7u8; 32];
        let encoded = seal_key(&key, b"synthetic password-wrapped key").unwrap();
        assert_eq!(
            &*unseal_key(&key, &encoded).unwrap(),
            b"synthetic password-wrapped key"
        );
        assert!(unseal_key(&[8u8; 32], &encoded).is_err());
        let mut e: Sealed = serde_json::from_str(&encoded).unwrap();
        e.iv = STANDARD.encode([0u8; 11]);
        assert!(unseal_key(&key, &serde_json::to_string(&e).unwrap()).is_err());
    }
    #[test]
    fn rejects_plaintext_and_unrecognized_fields() {
        assert!(validate_ciphertext_file(r#"{"notes":"private"}"#).is_err());
        assert!(seal_key(&[0u8; 32], &vec![0; 4097]).is_err());
    }
    #[test]
    fn wrapper_nonces_differ() {
        let key = [3u8; 32];
        assert_ne!(
            seal_key(&key, b"same").unwrap(),
            seal_key(&key, b"same").unwrap()
        );
    }
}
