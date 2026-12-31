export const LIMITS = Object.freeze({
  text: 200_000,
  file: 20 * 1024 * 1024,
  vault: 48 * 1024 * 1024,
  records: 100,
  pdfPages: 15,
  ocrPixels: 4_000_000,
  ruleBytes: 64 * 1024,
  reportText: 20_000,
});
export function boundedText(value, max = LIMITS.text) {
  if (typeof value !== "string" || value.length > max)
    throw new Error("Input exceeds the supported text limit.");
  return value;
}
export function bytes(input, max = LIMITS.file) {
  const v = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (v.byteLength > max)
    throw new Error("File exceeds the supported size limit.");
  return v;
}
export function escapeHTML(value = "") {
  return String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
export function base64(input) {
  const data = bytes(input, LIMITS.vault);
  let s = "";
  for (let i = 0; i < data.length; i += 8192)
    s += String.fromCharCode(...data.subarray(i, i + 8192));
  return btoa(s);
}
export function unbase64(value, max = LIMITS.vault) {
  if (
    typeof value !== "string" ||
    value.length > Math.ceil(max / 3) * 4 + 4 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(value)
  )
    throw new Error("Invalid encoded data.");
  let s;
  try {
    s = atob(value);
  } catch {
    throw new Error("Invalid encoded data.");
  }
  return bytes(
    Uint8Array.from(s, (c) => c.charCodeAt(0)),
    max,
  );
}
export async function sha256(input) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes(input))),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
export const now = () => new Date().toISOString();
