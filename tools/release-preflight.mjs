import { readFile } from "node:fs/promises";
const fail = [];
if (!/^\d+\.\d+\.\d+$/.test(process.env.RELEASE_VERSION || ""))
  fail.push("Numeric version missing");
for (const name of [
  "HAVEN_UPDATER_PUBLIC_KEY",
  "HAVEN_RULE_PUBLIC_KEY",
  "TAURI_SIGNING_PRIVATE_KEY",
])
  if (!process.env[name]) fail.push(name + " is not configured");
const status = JSON.parse(
  await readFile(
    new URL("../docs/release-status.json", import.meta.url),
    "utf8",
  ),
);
for (const [control, ready] of Object.entries(status.controls))
  if (ready !== true) fail.push(control + " remains incomplete");
if (fail.length) {
  console.error("Release blocked:\n" + fail.map((x) => " - " + x).join("\n"));
  process.exitCode = 1;
} else
  console.log(
    "Preflight passed. This command does not publish or install anything.",
  );
