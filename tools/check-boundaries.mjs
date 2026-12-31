import { readFile, readdir } from "node:fs/promises";
import assert from "node:assert/strict";
const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");
const config = JSON.parse(await read("apps/shield/src-tauri/tauri.conf.json"));
assert(!config.app.security.csp.includes("'unsafe-inline'"));
assert(!config.app.security.csp.includes("'unsafe-eval'"));
assert(config.app.security.csp.includes("object-src 'none'"));
for (const file of await readdir(
  new URL("apps/shield/src-tauri/capabilities/", root),
)) {
  const data = JSON.parse(
    await read("apps/shield/src-tauri/capabilities/" + file),
  );
  assert(!data.remote, "Remote native capabilities are prohibited");
  assert(
    !JSON.stringify(data).match(/shell:|fs:|allow-execute|allow-spawn/),
    "Broad command or filesystem plugin permission prohibited",
  );
}
const main = await read("apps/shield/src/main.mjs");
assert(!/eval\s*\(|new Function\s*\(/.test(main));
const native = await read("apps/shield/src-tauri/src/lib.rs");
assert(
  !native.includes("Command::new"),
  "The webview command layer must not execute arbitrary processes",
);
const manifest = JSON.parse(await read("apps/care/public/releases.json"));
assert.equal(manifest.schema, 1);
assert.deepEqual(
  (await import("../apps/care/public/release-data.js")).default,
  manifest,
  "Run node tools/sync-site.mjs after release metadata changes",
);
assert.equal(
  await read("packages/design/tokens.css"),
  await read("apps/care/public/tokens.css"),
  "Shared visual tokens must match",
);
for (const p of manifest.platforms) {
  if (p.status === "available") {
    assert.match(p.sha256, /^[a-f0-9]{64}$/);
    assert(p.tested && p.signed);
    assert(
      p.url.startsWith(
        "https://github.com/omarrrfahmi/project-haven/releases/download/",
      ),
    );
  } else assert(!p.url, "Unavailable platforms must not offer downloads");
}
const assetLock = JSON.parse(await read("tools/assets.lock.json"));
for (const a of assetLock.assets) {
  assert.match(a.sha256, /^[a-f0-9]{64}$/);
  assert.match(
    a.url,
    /^https:\/\/raw\.githubusercontent\.com\/(tesseract-ocr\/tessdata_fast|notofonts\/noto-fonts|google\/fonts)\/[a-f0-9]{40}\//,
  );
}
console.log(
  "Native permissions, CSP, release availability and asset source boundaries passed.",
);
