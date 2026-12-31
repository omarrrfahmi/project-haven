import { base64, unbase64, bytes, LIMITS, now, sha256 } from "./limits.mjs";
const ITERATIONS = 600_000,
  CONTEXT = new TextEncoder().encode("HAVEN-SHIELD-VAULT-v1");
const random = (n) => crypto.getRandomValues(new Uint8Array(n));
async function aes(raw) {
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}
async function passwordKey(password, salt) {
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 1024
  )
    throw new Error(
      "Use a passphrase of 12–1024 characters. Short PINs are not supported.",
    );
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
async function seal(key, data) {
  const iv = random(12);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: CONTEXT, tagLength: 128 },
    key,
    data,
  );
  return { iv: base64(iv), ciphertext: base64(ciphertext) };
}
async function open(key, box, max = LIMITS.vault) {
  if (!box || typeof box !== "object") throw new Error("Invalid vault.");
  const iv = unbase64(box.iv, 12);
  if (iv.length !== 12) throw new Error("Invalid nonce.");
  return new Uint8Array(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: CONTEXT, tagLength: 128 },
      key,
      unbase64(box.ciphertext, max),
    ),
  );
}
export function validateEnvelope(e) {
  if (
    !e ||
    e.format !== "haven-shield-vault" ||
    e.version !== 1 ||
    e.kdf !== "PBKDF2-SHA256" ||
    e.iterations !== ITERATIONS ||
    !["portable", "native"].includes(e.binding) ||
    typeof e.installation !== "string" ||
    e.installation.length > 64
  )
    throw new Error("Unsupported or malformed vault.");
  if (unbase64(e.salt, 32).length !== 32)
    throw new Error("Invalid vault salt.");
  if (!e.key || !e.payload) throw new Error("Incomplete vault.");
  return e;
}
function validateRecords(data) {
  if (
    !data ||
    !Array.isArray(data.records) ||
    data.records.length > LIMITS.records
  )
    throw new Error("Invalid record inventory.");
  for (const r of data.records) {
    if (
      !r ||
      typeof r.id !== "string" ||
      r.id.length > 64 ||
      typeof r.title !== "string" ||
      r.title.length > 240 ||
      typeof r.notes !== "string" ||
      r.notes.length > 20_000
    )
      throw new Error("Invalid evidence record.");
    if (r.file) {
      if (
        typeof r.file.name !== "string" ||
        r.file.name.length > 255 ||
        !/^[a-f0-9]{64}$/.test(r.file.sha256) ||
        unbase64(r.file.data, 8 * 1024 * 1024).length !== r.file.size
      )
        throw new Error("Invalid evidence attachment.");
    }
  }
  return data;
}
export class VaultSession {
  #key;
  #envelope;
  #wrap;
  #data;
  #deadline;
  #clock;
  #native;
  constructor(key, envelope, wrap, data, native, clock = Date.now) {
    this.#key = key;
    this.#envelope = envelope;
    this.#wrap = wrap;
    this.#data = validateRecords(data);
    this.#clock = clock;
    this.#native = native;
    this.touch();
  }
  static async create(password, { native, clock } = {}) {
    const salt = random(32),
      raw = random(32),
      key = await aes(raw),
      kek = await passwordKey(password, salt),
      wrap = await seal(kek, raw);
    raw.fill(0);
    const e = {
      format: "haven-shield-vault",
      version: 1,
      kdf: "PBKDF2-SHA256",
      iterations: ITERATIONS,
      salt: base64(salt),
      installation: crypto.randomUUID(),
      binding: native ? "native" : "portable",
      key: native ? await native.seal(JSON.stringify(wrap)) : wrap,
      payload: null,
    };
    return new VaultSession(
      key,
      e,
      wrap,
      { records: [], createdAt: now() },
      native,
      clock,
    );
  }
  static async unlock(envelope, password, { native, clock } = {}) {
    const e = validateEnvelope(envelope);
    if (e.binding === "native" && !native)
      throw new Error(
        "This vault requires the original installation’s native secure store. Use a deliberately exported portable backup to transfer it.",
      );
    try {
      const wrap =
        e.binding === "native" ? JSON.parse(await native.unseal(e.key)) : e.key;
      const raw = await open(
        await passwordKey(password, unbase64(e.salt, 32)),
        wrap,
        64,
      );
      if (raw.length !== 32) throw new Error("Invalid key.");
      const key = await aes(raw);
      raw.fill(0);
      const plain = await open(key, e.payload);
      let data;
      try {
        data = JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(plain),
        );
      } finally {
        plain.fill(0);
      }
      return new VaultSession(key, e, wrap, data, native, clock);
    } catch {
      throw new Error(
        "Could not unlock. The passphrase, installation key, or vault integrity could not be verified.",
      );
    }
  }
  #guard() {
    if (!this.#key || this.#clock() > this.#deadline) {
      this.lock();
      throw new Error("Vault locked. Unlock it to continue.");
    }
  }
  touch() {
    this.#deadline = this.#clock() + 120_000;
  }
  get locked() {
    if (this.#clock() > this.#deadline) this.lock();
    return !this.#key;
  }
  records() {
    this.#guard();
    this.touch();
    return structuredClone(this.#data.records);
  }
  async add({
    title,
    notes = "",
    file = null,
    observedAt = "",
    originalId = null,
  }) {
    this.#guard();
    if (this.#data.records.length >= LIMITS.records)
      throw new Error("Vault record limit reached.");
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 240 ||
      typeof notes !== "string" ||
      notes.length > 20_000 ||
      typeof observedAt !== "string" ||
      observedAt.length > 120
    )
      throw new Error("Invalid record fields.");
    if (file) {
      const content = unbase64(file.data, 8 * 1024 * 1024);
      if (
        (await sha256(content)) !== file.sha256 ||
        content.length !== file.size
      )
        throw new Error(
          "File integrity record does not match the original bytes.",
        );
    }
    const record = {
      id: crypto.randomUUID(),
      title: title.trim(),
      notes,
      observedAt,
      recordedAt: now(),
      originalId,
      file,
      verification: "User-provided allegation; unreviewed",
      original: !originalId,
    };
    validateRecords({ records: [record] });
    this.#data.records.push(record);
    this.touch();
    return structuredClone(record);
  }
  remove(id) {
    this.#guard();
    this.#data.records = this.#data.records.filter((r) => r.id !== id);
    this.touch();
  }
  async snapshot({ portable = false } = {}) {
    this.#guard();
    const raw = new TextEncoder().encode(JSON.stringify(this.#data));
    if (raw.byteLength > LIMITS.vault) {
      raw.fill(0);
      throw new Error("Vault size limit reached.");
    }
    try {
      const payload = await seal(this.#key, raw);
      this.#envelope = { ...this.#envelope, payload };
      return structuredClone({
        ...this.#envelope,
        ...(portable ? { binding: "portable", key: this.#wrap } : {}),
        payload,
      });
    } finally {
      raw.fill(0);
    }
  }
  lock() {
    this.#key = null;
    this.#wrap = null;
    if (this.#data) this.#data.records = [];
    this.#data = null;
    this.#envelope = null;
  }
}
export class UnlockLimiter {
  constructor({ failures = 0, until = 0 } = {}, clock = Date.now) {
    this.failures = failures;
    this.until = until;
    this.clock = clock;
  }
  allowed() {
    return this.clock() >= this.until;
  }
  fail() {
    this.failures++;
    if (this.failures >= 5)
      this.until =
        this.clock() +
        Math.min(300_000, 30_000 * 2 ** Math.min(4, this.failures - 5));
  }
  success() {
    this.failures = 0;
    this.until = 0;
  }
  state() {
    return { failures: this.failures, until: this.until };
  }
}
