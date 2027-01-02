import { bytes, sha256, LIMITS } from "./limits.mjs";
import { summarize } from "./analyzer.mjs";
export const FILE_TYPES = [
  "txt",
  "md",
  "csv",
  "json",
  "log",
  "pdf",
  "png",
  "jpg",
  "jpeg",
];
export function fileKind(data) {
  const b = bytes(data);
  const start = new TextDecoder().decode(b.subarray(0, 12));
  if (start.startsWith("%PDF-")) return "pdf";
  if (b[0] === 0x89 && start.includes("PNG")) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (start.startsWith("PK")) return "archive";
  if (start.startsWith("MZ")) return "windows-executable";
  if (b[0] === 0x7f && start.includes("ELF")) return "elf-executable";
  return "text-or-unknown";
}
export async function inspectFile(name, input) {
  if (typeof name !== "string" || name.length > 255)
    throw new Error("Invalid filename.");
  const b = bytes(input),
    kind = fileKind(b),
    ext = name.split(".").pop().toLowerCase(),
    findings = [];
  const add = (id, severity, title, observed, recommendation) =>
    findings.push({
      id,
      category: "file",
      severity,
      confidence: "moderate",
      title,
      observed,
      recommendation,
      verification: "automated-indicator",
    });
  if (
    [
      "exe",
      "msi",
      "dll",
      "scr",
      "lnk",
      "bat",
      "cmd",
      "ps1",
      "vbs",
      "js",
      "jar",
      "apk",
      "dmg",
    ].includes(ext) ||
    kind.endsWith("executable")
  )
    add(
      "executable",
      "high",
      "Executable or script / ملف قابل للتنفيذ",
      `Extension ${ext}; observed type ${kind}.`,
      "Do not run files from an unverified sender. This check does not establish malicious intent.",
    );
  if (/\.(pdf|png|jpe?g|docx?|xlsx?)\.(exe|scr|js|lnk|bat|cmd)$/i.test(name))
    add(
      "double-extension",
      "high",
      "Misleading double extension / امتداد مزدوج",
      "The filename appears to combine a document/image extension with an executable type.",
      "Keep the file unopened and verify the sender independently.",
    );
  if (["docm", "xlsm", "pptm"].includes(ext))
    add(
      "macros",
      "moderate",
      "Macro-enabled document / مستند يدعم الماكرو",
      "The extension supports active macros.",
      "Do not enable macros based on instructions from an untrusted sender.",
    );
  if (
    ["png", "jpg", "jpeg", "pdf"].includes(ext) &&
    ![ext, ext === "jpg" ? "jpeg" : ext].includes(kind)
  )
    add(
      "type-mismatch",
      "moderate",
      "Type and extension differ / اختلاف نوع الملف",
      "The observed header does not match the advertised extension.",
      "The file may be malformed or mislabeled. Do not execute it.",
    );
  const sample = new TextDecoder().decode(
    b.subarray(0, Math.min(b.length, 1024 * 1024)),
  );
  if (sample.includes("EICAR-STANDARD-ANTIVIRUS-TEST-FILE"))
    add(
      "eicar",
      "high",
      "EICAR test marker / علامة اختبار EICAR",
      "An antivirus test marker appears in the inspected bytes. This is a test indicator, not a malware diagnosis.",
      "Use only synthetic authorized test files. Do not execute the file.",
    );
  if (
    /(?:eval|Invoke-Expression|FromBase64String)\s*\(/i.test(sample) &&
    /(?:https?:|download|base64)/i.test(sample)
  )
    add(
      "script-combination",
      "moderate",
      "Active-script indicators / مؤشرات نص برمجي",
      "A decoding/execution term occurs with download or encoding language in the first 1 MB.",
      "Treat as an indicator needing review, not proof. Keep active content disabled.",
    );
  if (/[\u202a-\u202e\u2066-\u2069]/.test(name))
    add(
      "filename-direction",
      "high",
      "Filename direction controls / اتجاه مخفي للاسم",
      "The filename contains direction controls that can disguise its ending.",
      "Inspect the literal extension and avoid executing it.",
    );
  return {
    kind: "file",
    name,
    size: b.length,
    observedType: kind,
    sha256: await sha256(b),
    severity: summarize(findings),
    findings,
    scope:
      "Header, extension, SHA-256, and bounded literal indicators only. No execution, archive extraction, antivirus verdict, or full document sanitization.",
    analyzedAt: new Date().toISOString(),
  };
}
export function validateEvidence(name, input, attested) {
  if (!attested)
    throw new Error("Confirm this is authorized, non-explicit material first.");
  const b = bytes(input, 8 * 1024 * 1024),
    ext = name.split(".").pop().toLowerCase();
  if (!FILE_TYPES.includes(ext))
    throw new Error(
      "Only supported images, PDF, and text documents are accepted.",
    );
  if (
    ["png", "jpg", "jpeg", "pdf"].includes(ext) &&
    ![ext, ext === "jpg" ? "jpeg" : ext].includes(fileKind(b))
  )
    throw new Error("The file header does not match its extension.");
  return b;
}
export function compareIntegrity(original, current) {
  if (!/^[a-f0-9]{64}$/i.test(original) || !/^[a-f0-9]{64}$/i.test(current))
    throw new Error("Invalid SHA-256 record.");
  return original.toLowerCase() === current.toLowerCase()
    ? "unchanged"
    : "changed";
}
export function imageDimensions(input) {
  const data = bytes(input, 8 * 1024 * 1024),
    view = new DataView(data.buffer, data.byteOffset, data.byteLength),
    kind = fileKind(data);
  let width, height;
  if (kind === "png" && data.length >= 24) {
    width = view.getUint32(16);
    height = view.getUint32(20);
  } else if (kind === "jpeg") {
    let p = 2;
    while (p + 4 <= data.length) {
      if (data[p++] !== 255) throw new Error("Malformed JPEG segment.");
      while (p < data.length && data[p] === 255) p++;
      const marker = data[p++];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (p + 2 > data.length) break;
      const size = view.getUint16(p);
      if (size < 2 || p + size > data.length)
        throw new Error("Malformed JPEG length.");
      if (
        [
          0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd,
          0xce, 0xcf,
        ].includes(marker)
      ) {
        if (size < 8) throw new Error("Malformed JPEG dimensions.");
        height = view.getUint16(p + 3);
        width = view.getUint16(p + 5);
        break;
      }
      p += size;
    }
  }
  if (!width || !height || width * height > LIMITS.ocrPixels)
    throw new Error(
      "Image dimensions unavailable or above the 4 megapixel limit.",
    );
  return { width, height };
}
