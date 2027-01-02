use serde::Serialize;
use std::{
    io::Read,
    process::{Command, Stdio},
    thread,
    time::{Duration, Instant},
};
#[derive(Serialize, Clone)]
pub struct Check {
    pub id: String,
    pub status: String,
    pub result: String,
    pub observed: String,
    pub recommendation: String,
}
fn check(id: &str, status: &str, result: &str, observed: String, recommendation: &str) -> Check {
    Check {
        id: id.into(),
        status: status.into(),
        result: result.into(),
        observed,
        recommendation: recommendation.into(),
    }
}
pub fn run_bounded(program: &str, args: &[&str]) -> Result<String, String> {
    let mut command = Command::new(program);
    command
        .args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x08000000);
    }
    let mut child = command
        .spawn()
        .map_err(|_| "Supported system query could not start")?;
    let output = child
        .stdout
        .take()
        .ok_or("System query output unavailable")?;
    let reader = thread::spawn(move || {
        let mut bytes = Vec::new();
        output.take(65_537).read_to_end(&mut bytes).map(|_| bytes)
    });
    let start = Instant::now();
    let status = loop {
        match child.try_wait() {
            Ok(Some(status)) => break status,
            Ok(None) if start.elapsed() < Duration::from_secs(12) => {
                thread::sleep(Duration::from_millis(30))
            }
            _ => {
                let _ = child.kill();
                let _ = child.wait();
                let _ = reader.join();
                return Err("System query timed out or failed".into());
            }
        }
    };
    let bytes = reader
        .join()
        .map_err(|_| "System query failed")?
        .map_err(|_| "System query read failed")?;
    if !status.success() || bytes.len() > 65_536 {
        return Err("System query unavailable, denied, or too large".into());
    }
    String::from_utf8(bytes).map_err(|_| "Unsupported system query encoding".into())
}
#[cfg(windows)]
fn windows_json(script: &str) -> Result<serde_json::Value, String> {
    let root = std::env::var("SystemRoot").map_err(|_| "System directory unavailable")?;
    let exe = format!(r"{}\System32\WindowsPowerShell\v1.0\powershell.exe", root);
    let full=format!("$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.UTF8Encoding]::new();{script}");
    let output = run_bounded(&exe, &["-NoProfile", "-NonInteractive", "-Command", &full])?;
    serde_json::from_str(output.trim_start_matches('\u{feff}'))
        .map_err(|_| "System query returned unsupported data".into())
}
pub fn assess() -> Vec<Check> {
    #[cfg(windows)]
    return windows_checks();
    #[cfg(target_os = "macos")]
    return mac_checks();
    #[allow(unreachable_code)]
    unsupported()
}
fn unsupported() -> Vec<Check> {
    [
        "os-updates",
        "encryption",
        "firewall",
        "endpoint-protection",
        "screen-lock",
        "permissions",
        "root-jailbreak",
        "network",
    ]
    .iter()
    .map(|id| {
        check(
            id,
            "unsupported",
            "unknown",
            "No compatible native adapter is available for this check on this build.".into(),
            "Use your operating system’s security settings; this is not an assessment result.",
        )
    })
    .collect()
}
#[cfg(windows)]
fn windows_checks() -> Vec<Check> {
    let specifications=[
  ("os-updates",r"$os=Get-CimInstance Win32_OperatingSystem;$hotfix=Get-HotFix|Sort-Object InstalledOn -Descending|Select-Object -First 1;@{version=$os.Version;build=$os.BuildNumber;lastHotfix=$hotfix.HotFixID;installed=[string]$hotfix.InstalledOn}|ConvertTo-Json -Compress","Open Windows Update and check for current updates. Observed build and hotfix data cannot establish that all patches are installed."),
  ("encryption",r"$v=Get-BitLockerVolume -MountPoint $env:SystemDrive;@{protection=[string]$v.ProtectionStatus;volume=[string]$v.VolumeStatus}|ConvertTo-Json -Compress","Review Device encryption or BitLocker in Windows Settings. Do not change encryption without preserving the recovery key."),
  ("firewall",r"@(Get-NetFirewallProfile|Select-Object Name,Enabled)|ConvertTo-Json -Compress","Review Windows Security > Firewall & network protection. Keep appropriate native firewall profiles enabled."),
  ("endpoint-protection",r"Get-MpComputerStatus|Select-Object AntivirusEnabled,RealTimeProtectionEnabled,AntivirusSignatureAge|ConvertTo-Json -Compress","Review Windows Security and any installed protection product. This only queries Microsoft Defender’s reported status."),
  ("screen-lock",r"$p=Get-ItemProperty 'HKCU:\Control Panel\Desktop';@{screensaverActive=$p.ScreenSaveActive;screensaverPassword=$p.ScreenSaverIsSecure}|ConvertTo-Json -Compress","Review Sign-in options and automatic locking. Screensaver values alone do not establish all lock policies.")
 ];
    let mut checks = Vec::new();
    for (id, script, recommendation) in specifications {
        match windows_json(script) {
            Ok(value) => checks.push(check(
                id,
                "assessed",
                "review",
                value.to_string(),
                recommendation,
            )),
            Err(_) => checks.push(check(
                id,
                "failed",
                "unknown",
                "Read-only query was unavailable or access was denied; no elevation was attempted."
                    .into(),
                recommendation,
            )),
        }
    }
    for id in ["permissions", "root-jailbreak", "network"] {
        checks.push(check(
            id,
            "unsupported",
            "unknown",
            "Not collected by this least-privilege Windows adapter.".into(),
            "Review the relevant operating-system settings manually.",
        ));
    }
    checks
}
#[cfg(target_os = "macos")]
fn mac_checks() -> Vec<Check> {
    let specs=[("os-updates","/usr/bin/sw_vers",vec!["-productVersion"],"Open System Settings > General > Software Update; a version query is not a complete patch assessment."),("encryption","/usr/bin/fdesetup",vec!["status"],"Review FileVault and preserve any recovery key before changing encryption."),("firewall","/usr/libexec/ApplicationFirewall/socketfilterfw",vec!["--getglobalstate"],"Review the native firewall in System Settings."),("application-policy","/usr/sbin/spctl",vec!["--status"],"Keep Gatekeeper enabled. This is not a full endpoint protection assessment.")];
    let mut checks = Vec::new();
    for (id, program, args, recommendation) in specs {
        checks.push(match run_bounded(program, &args) {
            Ok(v) => check(
                id,
                "assessed",
                "review",
                v.trim().to_string(),
                recommendation,
            ),
            Err(_) => check(
                id,
                "failed",
                "unknown",
                "Read-only query unavailable or denied.".into(),
                recommendation,
            ),
        })
    }
    for id in [
        "endpoint-protection",
        "screen-lock",
        "permissions",
        "root-jailbreak",
        "network",
    ] {
        checks.push(check(
            id,
            "unsupported",
            "unknown",
            "No validated native check is enabled.".into(),
            "Review native security settings manually.",
        ));
    }
    checks
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn unsupported_does_not_claim_assessed() {
        for c in unsupported() {
            assert_eq!(c.status, "unsupported");
            assert_eq!(c.result, "unknown");
        }
    }
    #[test]
    fn absent_program_fails_safely() {
        assert!(run_bounded("haven-nonexistent-query-command", &[]).is_err());
    }
}
