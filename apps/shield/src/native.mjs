import { invoke, isTauri } from "@tauri-apps/api/core";
import { base64 } from "../../../packages/core/limits.mjs";
export const native = isTauri();
export async function platform() {
  return native
    ? invoke("platform_status")
    : {
        platform: "browser",
        nativeBinding: false,
        biometrics: false,
        automaticMonitoring: false,
        deviceAssessment: false,
        version: "0.2.0",
      };
}
export const nativeProtector = native
  ? {
      seal: (value) => invoke("device_seal", { value }),
      unseal: (value) => invoke("device_unseal", { value }),
    }
  : null;
function database() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("haven-shield-encrypted", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("ciphertext");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () =>
      reject(new Error("Encrypted local storage is unavailable."));
  });
}
async function dbOp(mode, action) {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("ciphertext", mode),
        store = tx.objectStore("ciphertext");
      const request = action(store);
      let value;
      request.onsuccess = () => (value = request.result);
      tx.oncomplete = () => resolve(value);
      tx.onerror = () =>
        reject(new Error("Encrypted storage operation failed."));
      tx.onabort = () =>
        reject(new Error("Encrypted storage transaction was aborted."));
    });
  } finally {
    db.close();
  }
}
export async function loadVault() {
  const value = native
    ? await invoke("vault_load")
    : await dbOp("readonly", (s) => s.get("vault"));
  return value ? JSON.parse(value) : null;
}
export async function saveVault(value) {
  const serialized = JSON.stringify(value);
  if (native) await invoke("vault_save", { value: serialized });
  else await dbOp("readwrite", (s) => s.put(serialized, "vault"));
}
export async function deleteVault() {
  if (native) await invoke("vault_delete", { confirmed: true });
  else await dbOp("readwrite", (s) => s.delete("vault"));
}
export async function assessDevice() {
  if (!native)
    throw new Error(
      "Native device assessment is unavailable in the browser preview.",
    );
  return invoke("assess_device");
}
export async function exportFile(
  name,
  data,
  type = "application/octet-stream",
) {
  const bytes =
    data instanceof Uint8Array ? data : new TextEncoder().encode(data);
  if (native)
    return invoke("export_file", {
      name,
      data: base64(bytes),
      confirmed: true,
    });
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export async function openResource(value) {
  if (native) return invoke("open_resource", { value });
}
