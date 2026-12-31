import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
const root = new URL("../", import.meta.url),
  pub = new URL("apps/shield/public/", root);
const models = "88169441a5a6de8aa40939d709b3db1ab4270774",
  fonts = "ffebf8c1ee449e544955a7e813c54f9b73848eac";
const resources = [
  ...["eng", "ara"].map((lang) => ({
    path: `ocr/${lang}.traineddata.gz`,
    url: `https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/${models}/${lang}.traineddata`,
    gzip: true,
  })),
  {
    path: "fonts/NotoNaskhArabic-Regular.ttf",
    url: `https://raw.githubusercontent.com/notofonts/noto-fonts/${fonts}/hinted/ttf/NotoNaskhArabic/NotoNaskhArabic-Regular.ttf`,
  },
  {
    path: "fonts/LICENSE",
    url: `https://raw.githubusercontent.com/notofonts/noto-fonts/${fonts}/LICENSE`,
  },
];
await copyFile(
  new URL("packages/design/tokens.css", root),
  new URL("apps/care/public/tokens.css", root),
);
const refresh = process.argv.includes("--refresh-lock");
let lock;
try {
  lock = JSON.parse(
    await readFile(new URL("assets.lock.json", import.meta.url), "utf8"),
  );
} catch {
  if (!refresh)
    throw new Error(
      "Missing asset lock. Maintainers must review pinned sources and refresh explicitly.",
    );
  lock = { version: 1, assets: [] };
}
for (const resource of resources) {
  const response = await fetch(resource.url, {
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok)
    throw new Error(`Asset unavailable: ${resource.path} (${response.status})`);
  let data = Buffer.from(await response.arrayBuffer());
  if (resource.gzip) data = gzipSync(data);
  const sha256 = createHash("sha256").update(data).digest("hex");
  const known = lock.assets.find((a) => a.path === resource.path);
  if (
    !refresh &&
    (!known || known.sha256 !== sha256 || known.url !== resource.url)
  )
    throw new Error(`Asset integrity rejected: ${resource.path}`);
  if (refresh) {
    lock.assets = lock.assets.filter((a) => a.path !== resource.path);
    lock.assets.push({ ...resource, sha256, size: data.length });
  }
  const target = new URL(resource.path, pub);
  await mkdir(new URL("./", target), { recursive: true });
  await writeFile(target, data);
  console.log(`Verified ${resource.path} (${data.length} bytes)`);
}
await mkdir(new URL("ocr/", pub), { recursive: true });
for (const [source, target] of [
  ["tesseract.js/dist/worker.min.js", "worker.min.js"],
  [
    "tesseract.js-core/tesseract-core-lstm.wasm.js",
    "tesseract-core-lstm.wasm.js",
  ],
  ["tesseract.js-core/tesseract-core-lstm.wasm", "tesseract-core-lstm.wasm"],
  ["tesseract.js/LICENSE.md", "TESSERACT-LICENSE.md"],
  ["tesseract.js-core/LICENSE", "CORE-LICENSE"],
])
  await copyFile(
    new URL("node_modules/" + source, root),
    new URL("ocr/" + target, pub),
  );
if (refresh)
  await writeFile(
    new URL("assets.lock.json", import.meta.url),
    JSON.stringify(lock, null, 2) + "\n",
  );
console.log(
  "Offline OCR and Arabic font assets prepared. Package files are pinned by package-lock.json.",
);
