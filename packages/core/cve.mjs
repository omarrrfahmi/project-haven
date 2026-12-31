import { compareVersion } from "./updates.mjs";
export const CVE_RULES = [
  {
    product: "curl",
    id: "CVE-2023-38545",
    from: "7.69.0",
    fixed: "8.4.0",
    condition:
      "Applies to specific SOCKS5 proxy configurations; version alone is not proof of exploitability.",
    source: "https://curl.se/docs/CVE-2023-38545.html",
  },
];
export function assessVersion(product, version) {
  const rules = CVE_RULES.filter(
    (r) => r.product === String(product).toLowerCase(),
  );
  if (!rules.length)
    return {
      status: "unsupported",
      findings: [],
      scope: "This product is not in the small bundled offline advisory set.",
    };
  const findings = rules.filter(
    (r) =>
      compareVersion(version, r.from) >= 0 &&
      compareVersion(version, r.fixed) < 0,
  );
  return {
    status: "assessed",
    findings,
    scope:
      "Limited version comparison against bundled public advisories, not a comprehensive vulnerability scan. Verify vendor backports and configuration.",
  };
}
