import { readFile, writeFile, copyFile } from "node:fs/promises";
const root = new URL("../", import.meta.url);
const manifest = JSON.parse(
  await readFile(new URL("apps/care/public/releases.json", root), "utf8"),
);
await writeFile(
  new URL("apps/care/public/release-data.js", root),
  "// Generated from releases.json by tools/sync-site.mjs.\nexport default " +
    JSON.stringify(manifest, null, 2) +
    ";\n",
);
await copyFile(
  new URL("packages/design/tokens.css", root),
  new URL("apps/care/public/tokens.css", root),
);
console.log("Shared design tokens and static release metadata synchronized.");
