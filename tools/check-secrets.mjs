import { execFileSync } from "node:child_process";
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
let rejected = 0;
for (const file of files) {
  if (
    /(^|\/)(\.env(?:\..*)?|auth\.json|credentials|.*\.(?:p12|pfx|jks|keystore|key|pem))$/i.test(
      file,
    ) &&
    !file.endsWith(".env.example")
  ) {
    console.error("Forbidden sensitive filename: " + file);
    rejected++;
  }
}
// Scan all committed revisions without printing any matched value.
const expressions = [
  "-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----",
  "gh[pousr]_[A-Za-z0-9]{30,}",
  "github_pat_[A-Za-z0-9_]{50,}",
  "AKIA[0-9A-Z]{16}",
];
for (const expression of expressions) {
  try {
    const out = execFileSync(
      "git",
      ["log", "--all", "--format=%H", "--pickaxe-regex", "-S", expression],
      { encoding: "utf8", maxBuffer: 1024 * 1024 },
    );
    if (out.trim()) {
      console.error(
        "Potential secret detected in repository history; inspect privately and rotate before release.",
      );
      rejected++;
    }
  } catch (error) {
    console.error("Secret history check could not complete.");
    rejected++;
  }
}
if (rejected) process.exitCode = 1;
else
  console.log(
    "Filename and known-token history checks passed. GitHub secret scanning remains an additional required control.",
  );
