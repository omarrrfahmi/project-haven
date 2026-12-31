import { unbase64, LIMITS, boundedText } from "./limits.mjs";
export function compareVersion(a, b) {
  const parse = (v) => {
    if (typeof v !== "string" || !/^\d{1,6}(?:\.\d{1,6}){0,3}$/.test(v))
      throw new Error("Unsupported version format.");
    return v.split(".").map(Number);
  };
  const x = parse(a),
    y = parse(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? 1 : -1;
  }
  return 0;
}
export async function verifyRuleUpdate(
  envelope,
  publicKey,
  { current = "0", at = Date.now() } = {},
) {
  if (!publicKey)
    throw new Error(
      "Rule signing public key is not configured. Updates are disabled.",
    );
  if (!envelope || typeof envelope !== "object")
    throw new Error("Invalid signed envelope.");
  const payload = unbase64(envelope.payload, LIMITS.ruleBytes),
    sig = unbase64(envelope.signature, 64),
    rawKey = unbase64(publicKey, 32);
  if (sig.length !== 64 || rawKey.length !== 32)
    throw new Error("Invalid signature or public key size.");
  const key = await crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "Ed25519" },
    false,
    ["verify"],
  );
  if (!(await crypto.subtle.verify("Ed25519", key, sig, payload)))
    throw new Error("Rule signature rejected.");
  const data = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(payload),
  );
  if (
    !data ||
    data.schema !== 1 ||
    compareVersion(data.version, current) <= 0 ||
    !Number.isFinite(Date.parse(data.expires)) ||
    Date.parse(data.expires) <= at ||
    !Array.isArray(data.rules) ||
    data.rules.length > 100
  )
    throw new Error("Expired, rollback, or malformed rules rejected.");
  for (const r of data.rules) {
    if (
      !/^[a-z0-9-]{1,64}$/.test(r.id) ||
      !["low", "moderate", "high"].includes(r.severity) ||
      !Array.isArray(r.tokens) ||
      !r.tokens.length ||
      r.tokens.length > 8 ||
      r.tokens.some(
        (t) => typeof t !== "string" || t.length < 3 || t.length > 120,
      )
    )
      throw new Error("Unsupported rule shape.");
    boundedText(r.title, 200);
    boundedText(r.recommendation, 1000);
  }
  return data;
}
export function allowedReleaseURL(input) {
  try {
    const u = new URL(input);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      u.hostname === "github.com" &&
      u.pathname.startsWith("/omarrrfahmi/project-haven/releases/download/")
    );
  } catch {
    return false;
  }
}
