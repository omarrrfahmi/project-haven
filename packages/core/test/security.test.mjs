import test from "node:test";
import assert from "node:assert/strict";
import { analyzeMessage, analyzeURL } from "../analyzer.mjs";
import { inspectFile, compareIntegrity, validateEvidence } from "../files.mjs";
import { VaultSession, UnlockLimiter } from "../vault.mjs";
import { base64, sha256 } from "../limits.mjs";
import {
  verifyRuleUpdate,
  compareVersion,
  allowedReleaseURL,
} from "../updates.mjs";
import { responsePlan, QUESTIONS } from "../response.mjs";
import { assessVersion } from "../cve.mjs";
const encode = (s) => new TextEncoder().encode(s);
test("benign text does not become a threat because it mentions a bank", () =>
  assert.equal(
    analyzeMessage("I went to the bank this morning.").findings.length,
    0,
  ));
test("paired extortion indicators are explained without assigning guilt", () => {
  const r = analyzeMessage("Pay me or I will expose your private photos.");
  assert.equal(r.severity, "high");
  assert.ok(r.findings.some((f) => f.id === "extortion-combination"));
  assert.match(r.scope, /not proof/);
});
test("Arabic diacritics and coercion are handled locally", () =>
  assert.ok(
    analyzeMessage("اِدْفَع المال وإلا سوف أفضح صورك الخاصة").findings.some(
      (f) => f.id === "extortion-combination",
    ),
  ));
test("secret requests and physical threats have distinct categories", () => {
  assert.ok(
    analyzeMessage("Send me your verification code.").findings.some(
      (f) => f.category === "phishing",
    ),
  );
  assert.equal(analyzeMessage("I will kill you").severity, "critical");
});
test("URL parser uses destination rather than misleading credential prefix", () => {
  const r = analyzeURL("https://paypal.com@evil.example/login");
  assert.equal(r.hostname, "evil.example");
  assert.ok(r.findings.some((f) => f.id === "url-credentials"));
});
test("legitimate subdomains differ from brand lookalike domains", () => {
  assert.equal(analyzeURL("https://accounts.google.com").findings.length, 0);
  assert.ok(
    analyzeURL("https://google.com.evil.example").findings.some(
      (f) => f.id === "brand-google",
    ),
  );
});
test("private IP and non-web schemes are identified without fetching", () => {
  assert.ok(
    analyzeURL("https://127.0.0.1").findings.some((f) => f.id === "url-local"),
  );
  assert.equal(analyzeURL("javascript:alert(1)").severity, "high");
});
test("bounded inputs reject pathological sizes before processing", () => {
  assert.throws(() => analyzeMessage("a".repeat(200001)));
  assert.throws(() => analyzeURL("a".repeat(4097)));
});
test("file analysis flags executable header disguised as PDF", async () => {
  const r = await inspectFile(
    "invoice.pdf",
    encode("MZ synthetic authorized test"),
  );
  assert.ok(r.findings.some((f) => f.id === "type-mismatch"));
  assert.equal(r.sha256.length, 64);
});
test("evidence accepts only attested supported files and preserves bytes", () => {
  const b = encode("original\r\nbytes");
  assert.throws(() => validateEvidence("note.txt", b, false));
  assert.throws(() => validateEvidence("note.exe", b, true));
  assert.deepEqual(validateEvidence("note.txt", b, true), b);
});
test("integrity monitoring distinguishes modified content", async () => {
  const a = await sha256(encode("original"));
  assert.equal(
    compareIntegrity(a, await sha256(encode("original"))),
    "unchanged",
  );
  assert.equal(compareIntegrity(a, await sha256(encode("copy"))), "changed");
});
test("every answer combination respects immediate-safety precedence", () => {
  const values = ["yes", "no", "unsure", "skip"];
  for (let n = 0; n < 4 ** QUESTIONS.length; n++) {
    let x = n;
    const a = {};
    for (const q of QUESTIONS) {
      a[q.id] = values[x % 4];
      x = Math.floor(x / 4);
    }
    const r = responsePlan(a);
    if (["yes", "unsure"].includes(a.danger) || a.minor === "yes")
      assert.equal(r.level, "critical");
  }
});
test("missing answers never produce false Low reassurance", () =>
  assert.equal(responsePlan({}).level, "moderate"));
test("vault ciphertext roundtrip preserves original evidence and contains no plaintext", async () => {
  const s = await VaultSession.create("synthetic passphrase for testing");
  const file = encode("private original bytes");
  await s.add({
    title: "synthetic private title",
    notes: "private note",
    file: {
      name: "original.txt",
      size: file.length,
      data: base64(file),
      sha256: await sha256(file),
    },
  });
  const e = await s.snapshot();
  assert.doesNotMatch(
    JSON.stringify(e),
    /private title|private note|original bytes/,
  );
  s.lock();
  const reopened = await VaultSession.unlock(
    e,
    "synthetic passphrase for testing",
  );
  assert.equal(reopened.records()[0].title, "synthetic private title");
  assert.equal(reopened.records()[0].file.data, base64(file));
  reopened.lock();
});
test("vault rejects wrong passphrases and modified authenticated ciphertext", async () => {
  const s = await VaultSession.create("another synthetic passphrase");
  const e = await s.snapshot();
  await assert.rejects(() =>
    VaultSession.unlock(e, "wrong synthetic passphrase"),
  );
  const changed = structuredClone(e);
  const b = Uint8Array.from(atob(changed.payload.ciphertext), (c) =>
    c.charCodeAt(0),
  );
  b[0] ^= 1;
  changed.payload.ciphertext = base64(b);
  await assert.rejects(() =>
    VaultSession.unlock(changed, "another synthetic passphrase"),
  );
  s.lock();
});
test("vault uses distinct nonces and enforces expiry without accessing records", async () => {
  let clock = 1;
  const s = await VaultSession.create("synthetic timeout passphrase", {
    clock: () => clock,
  });
  const a = await s.snapshot(),
    b = await s.snapshot();
  assert.notEqual(a.payload.iv, b.payload.iv);
  clock = 120_002;
  assert.equal(s.locked, true);
  assert.throws(() => s.records());
});
test("native-bound vault fails closed without its installation protector", async () => {
  const native = {
    seal: async (x) => "wrapped:" + x,
    unseal: async (x) => x.slice(8),
  };
  const s = await VaultSession.create("synthetic native passphrase", {
    native,
  });
  const e = await s.snapshot();
  await assert.rejects(() =>
    VaultSession.unlock(e, "synthetic native passphrase"),
  );
  const portable = await s.snapshot({ portable: true });
  assert.equal(portable.binding, "portable");
  const reopened = await VaultSession.unlock(
    portable,
    "synthetic native passphrase",
  );
  reopened.lock();
  s.lock();
});
test("unlock backoff survives state restoration and caps delay", () => {
  let t = 1000;
  const r = new UnlockLimiter({}, () => t);
  for (let i = 0; i < 5; i++) r.fail();
  assert.equal(r.allowed(), false);
  const restored = new UnlockLimiter(r.state(), () => t);
  assert.equal(restored.allowed(), false);
  t += 30_001;
  assert.equal(restored.allowed(), true);
  restored.success();
  assert.equal(restored.failures, 0);
});
test("signed rules reject tampering, expired versions, downgrade, and missing trust key", async () => {
  const keys = await crypto.subtle.generateKey({ name: "Ed25519" }, true, [
    "sign",
    "verify",
  ]);
  const publicKey = base64(
    await crypto.subtle.exportKey("raw", keys.publicKey),
  );
  const payload = encode(
    JSON.stringify({
      schema: 1,
      version: "2026.12.31.2",
      expires: "2099-01-01T00:00:00Z",
      rules: [
        {
          id: "synthetic",
          title: "Synthetic rule",
          tokens: ["synthetic token"],
          severity: "moderate",
          recommendation: "Review the synthetic test.",
        },
      ],
    }),
  );
  const envelope = {
    payload: base64(payload),
    signature: base64(
      await crypto.subtle.sign("Ed25519", keys.privateKey, payload),
    ),
  };
  assert.equal(
    (await verifyRuleUpdate(envelope, publicKey, { current: "2026.12.31.1" }))
      .rules.length,
    1,
  );
  await assert.rejects(() =>
    verifyRuleUpdate(envelope, publicKey, { current: "2026.12.31.2" }),
  );
  await assert.rejects(() =>
    verifyRuleUpdate(envelope, publicKey, { at: Date.parse("2100-01-01") }),
  );
  const corrupt = { ...envelope, payload: base64(encode("{}")) };
  await assert.rejects(() => verifyRuleUpdate(corrupt, publicKey));
  await assert.rejects(() => verifyRuleUpdate(envelope, ""));
});
test("release URLs cannot redirect installation to another owner or protocol", () => {
  assert.equal(
    allowedReleaseURL(
      "https://github.com/omarrrfahmi/project-haven/releases/download/v1/a.exe",
    ),
    true,
  );
  for (const u of [
    "http://github.com/omarrrfahmi/project-haven/releases/download/v1/a",
    "https://github.com/other/repo/releases/download/a",
    "https://github.com.evil.example/omarrrfahmi/project-haven/releases/download/a",
  ])
    assert.equal(allowedReleaseURL(u), false);
});
test("CVE comparison uses component ordering and discloses limited coverage", () => {
  assert.equal(compareVersion("8.10.0", "8.4.0"), 1);
  assert.equal(assessVersion("curl", "8.3.0").findings[0].id, "CVE-2023-38545");
  assert.equal(assessVersion("curl", "8.4.0").findings.length, 0);
  assert.equal(assessVersion("unknown", "1.0").status, "unsupported");
});
