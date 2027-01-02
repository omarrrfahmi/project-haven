import { boundedText } from "./limits.mjs";
export const RULESET_VERSION = "2026.12.31.1";
export const normalize = (s) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(
      /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\u0640\u064b-\u065f]/g,
      "",
    )
    .replace(/[أإآٱ]/g, "ا");
const any = (s, words) => words.some((w) => s.includes(normalize(w)));
const SEVERITY = { low: 1, moderate: 2, high: 3, critical: 4 };
export function summarize(findings) {
  return findings.reduce(
    (v, f) => (SEVERITY[f.severity] > SEVERITY[v] ? f.severity : v),
    "low",
  );
}
function finding(
  id,
  category,
  severity,
  confidence,
  title,
  observed,
  recommendation,
) {
  return {
    id,
    category,
    severity,
    confidence,
    title,
    observed,
    recommendation,
    verification: "automated-indicator",
  };
}
export function analyzeMessage(input, extraRules = []) {
  const original = boundedText(input),
    s = normalize(original),
    findings = [];
  if (!s.trim()) throw new Error("Add a message or extracted text first.");
  const exposure = any(s, [
    "leak",
    "publish",
    "expose",
    "share your",
    "send to your family",
    "release your",
    "انشر",
    "افضح",
    "انشر صور",
    "اهلك",
    "ابتزاز",
  ]);
  const demand = any(s, [
    "pay me",
    "send money",
    "transfer",
    "bitcoin",
    "pay or",
    "more photos",
    "more pictures",
    "send nudes",
    "unless you",
    "ادفع",
    "حول المال",
    "حولي",
    "ارسل صور",
    "اذا لم",
  ]);
  const intimate = any(s, [
    "nude",
    "intimate",
    "sexual",
    "private photo",
    "private video",
    "صور خاص",
    "صورك",
    "فضيحة",
    "عارية",
  ]);
  if (exposure && demand)
    findings.push(
      finding(
        "extortion-combination",
        "blackmail",
        "high",
        "high",
        "Threat paired with a demand / تهديد مع طلب",
        "Disclosure language and a demand occur together.",
        "Pause engagement. Do not pay or send further material. Secure accounts and consider official reporting.",
      ),
    );
  if (exposure && intimate)
    findings.push(
      finding(
        "intimate-threat",
        "sextortion",
        "high",
        "moderate",
        "Potential intimate-image coercion / اكراه محتمل",
        "Threatened disclosure and intimate-content references occur together.",
        "Do not upload intimate material here. Review eligible StopNCII or Take It Down resources.",
      ),
    );
  const secret = any(s, [
    "password",
    "one-time code",
    "one time code",
    "verification code",
    "otp",
    "recovery code",
    "seed phrase",
    "كلمة المرور",
    "رمز التحقق",
    "رمز سري",
  ]);
  const request = any(s, [
    "send me",
    "tell me",
    "reply with",
    "share your",
    "enter your",
    "verify your",
    "ارسل",
    "اخبرني",
    "ادخل",
    "شارك",
  ]);
  if (secret && request)
    findings.push(
      finding(
        "secret-request",
        "phishing",
        "high",
        "high",
        "Request for an account secret / طلب بيانات سرية",
        "A request occurs near password, recovery, or verification-code language.",
        "Do not share secrets. Use the official app or a known address to verify the request independently.",
      ),
    );
  const financial = any(s, [
    "bank",
    "payment",
    "wallet",
    "investment",
    "profit",
    "crypto",
    "حساب بنكي",
    "محفظة",
    "استثمار",
    "ارباح",
    "ربح",
  ]);
  const pressure = any(s, [
    "immediately",
    "urgent",
    "today only",
    "within 10",
    "last chance",
    "act now",
    "فورا",
    "عاجل",
    "اخر فرصة",
    "الان",
  ]);
  if (financial && pressure)
    findings.push(
      finding(
        "payment-pressure",
        "financial-exploitation",
        "moderate",
        "moderate",
        "Time pressure around money / استعجال مالي",
        "Financial terms and urgent action language occur together.",
        "Pause the transaction. Verify through a channel you already trust.",
      ),
    );
  if (
    any(s, [
      "guaranteed return",
      "double your money",
      "risk-free profit",
      "ارباح مضمونة",
      "ضاعف اموالك",
    ])
  )
    findings.push(
      finding(
        "investment-guarantee",
        "scam",
        "moderate",
        "moderate",
        "Unrealistic financial promise / وعد مالي غير واقعي",
        "Language promises guaranteed or unusually easy returns.",
        "Verify the provider and avoid transferring funds based on this message.",
      ),
    );
  if (
    any(s, [
      "i will kill you",
      "i know where you live",
      "hurt your family",
      "ساقتلك",
      "اعرف مكانك",
      "ساؤذيك",
    ])
  )
    findings.push(
      finding(
        "physical-threat",
        "harassment",
        "critical",
        "moderate",
        "Potential physical safety threat / تهديد سلامة جسدية",
        "The text contains an explicit threat or intimidation phrase.",
        "If danger may be immediate, move somewhere safer and contact local emergency assistance. Do not meet the sender.",
      ),
    );
  if (
    any(s, [
      "keep this secret",
      "do not tell anyone",
      "dont tell anyone",
      "لا تخبر احد",
      "لا تخبري احد",
    ]) &&
    (demand || secret || financial)
  )
    findings.push(
      finding(
        "isolation-pressure",
        "social-engineering",
        "high",
        "moderate",
        "Secrecy used with a demand / طلب مع فرض السرية",
        "Secrecy language appears with money, secrets, or a demand.",
        "Seek an independent second opinion before responding. A legitimate process should tolerate verification.",
      ),
    );
  if (
    any(s, [
      "police",
      "support team",
      "your boss",
      "government",
      "الشرطة",
      "الدعم الفني",
      "مديرك",
    ]) &&
    (secret || demand)
  )
    findings.push(
      finding(
        "authority-claim",
        "impersonation",
        "moderate",
        "low",
        "Unverified authority claim / صفة غير متحققة",
        "A claimed authority appears with a sensitive request. Identity has not been verified.",
        "Contact the organization using a known official channel.",
      ),
    );
  const emails =
    original.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
  const numbers = original.match(/(?:\+?\d[\d ()-]{8,}\d)/g) || [];
  if (emails.length || numbers.length)
    findings.push(
      finding(
        "personal-data",
        "personal-information",
        "low",
        "low",
        "Possible personal information / معلومات شخصية محتملة",
        `${emails.length} email-like and ${numbers.length} long number-like strings; values are not repeated here.`,
        "Review identifiers before exporting or sharing a report. This does not determine whose information it is.",
      ),
    );
  if (/[\u202a-\u202e\u2066-\u2069]/.test(original))
    findings.push(
      finding(
        "bidi-controls",
        "manipulation",
        "moderate",
        "moderate",
        "Text direction controls detected / محارف اتجاه مخفية",
        "Invisible direction controls may alter the apparent order of text.",
        "Inspect a plain-text copy. Legitimate multilingual text can also contain these characters.",
      ),
    );
  for (const r of extraRules) {
    if (r.tokens.every((t) => s.includes(normalize(t))))
      findings.push(
        finding(
          r.id,
          "community-rule",
          r.severity,
          "low",
          r.title,
          "All literal indicators in a signed rule matched.",
          r.recommendation,
        ),
      );
  }
  return {
    kind: "message",
    severity: summarize(findings),
    findings,
    rulesVersion: RULESET_VERSION,
    scope:
      "Local text heuristics only; not proof of wrongdoing. Missing indicators do not establish safety.",
    analyzedAt: new Date().toISOString(),
  };
}
const OFFICIAL = {
  paypal: ["paypal.com"],
  microsoft: ["microsoft.com", "live.com", "office.com"],
  google: ["google.com"],
  apple: ["apple.com", "icloud.com"],
};
export function analyzeURL(input) {
  const raw = boundedText(input, 4096).trim();
  if (!raw) throw new Error("Add a URL first.");
  const findings = [];
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(
      "Enter a complete URL including its scheme. The address has not been opened.",
    );
  }
  const add = (...args) => findings.push(finding(...args));
  if (!["https:", "http:"].includes(url.protocol))
    add(
      "url-scheme",
      "link",
      "high",
      "high",
      "Non-web URL scheme / مخطط رابط غير ويب",
      url.protocol,
      "Do not open or execute this address. Inspect its origin manually.",
    );
  if (url.protocol === "http:")
    add(
      "url-http",
      "link",
      "moderate",
      "high",
      "Unencrypted HTTP address / اتصال غير مشفر",
      "The address uses HTTP rather than HTTPS.",
      "Use a verified HTTPS address. HTTPS alone is not proof of legitimacy.",
    );
  if (url.username || url.password)
    add(
      "url-credentials",
      "link",
      "high",
      "high",
      "Embedded user information / معلومات مستخدم مضمنة",
      "Text before @ is not the destination hostname.",
      "Check the actual hostname below. Do not share credentials included in a URL.",
    );
  const host = url.hostname.toLowerCase();
  if (host.includes("xn--") || /[^\x00-\x7f]/.test(raw.split("/")[2] || ""))
    add(
      "url-idn",
      "link",
      "moderate",
      "moderate",
      "Internationalized hostname / نطاق دولي",
      "Unicode or Punycode may look similar to another domain.",
      "Verify spelling through a trusted bookmark. Many international domains are legitimate.",
    );
  if (
    host === "localhost" ||
    host === "[::1]" ||
    /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(
      host,
    ) ||
    /^\[(fc|fd|fe80)/i.test(host)
  )
    add(
      "url-local",
      "link",
      "moderate",
      "high",
      "Local or private destination / وجهة محلية",
      "This destination may refer to a local device or private network.",
      "Never allow an untrusted sender to direct security tools toward private services. HAVEN does not connect to it.",
    );
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host))
    add(
      "url-ip",
      "link",
      "moderate",
      "moderate",
      "Numeric destination / عنوان رقمي",
      "The URL uses a numeric host rather than an organization domain.",
      "Verify the destination independently. Numeric hosts can be legitimate.",
    );
  if (host.split(".").length > 5)
    add(
      "url-subdomains",
      "link",
      "low",
      "low",
      "Long subdomain chain / سلسلة نطاقات طويلة",
      "Multiple subdomains can obscure the controlling domain.",
      "Read the actual destination hostname carefully.",
    );
  for (const [brand, domains] of Object.entries(OFFICIAL))
    if (
      host.includes(brand) &&
      !domains.some((d) => host === d || host.endsWith("." + d))
    )
      add(
        "brand-" + brand,
        "impersonation",
        "high",
        "moderate",
        "Possible brand lookalike / تشابه علامة تجارية",
        `The hostname contains ${brand}, but is outside the small built-in official-domain list.`,
        "Verify through the organization’s official app or a trusted bookmark. Other legitimate affiliated domains may exist.",
      );
  if (["bit.ly", "tinyurl.com", "t.co", "shorturl.at"].includes(host))
    add(
      "url-shortener",
      "link",
      "moderate",
      "moderate",
      "Shortened URL / رابط مختصر",
      "The final destination is hidden behind a shortener.",
      "Ask for the full address. HAVEN does not expand shortened links.",
    );
  if (/[\u202a-\u202e\u2066-\u2069]/.test(raw))
    add(
      "url-bidi",
      "link",
      "high",
      "high",
      "Direction controls in URL / محارف اتجاه في الرابط",
      "Invisible text direction controls occur in the submitted address.",
      "Avoid opening the address; inspect an escaped plain-text representation.",
    );
  return {
    kind: "url",
    hostname: host,
    scheme: url.protocol,
    severity: summarize(findings),
    findings,
    rulesVersion: RULESET_VERSION,
    scope:
      "No connection, reputation lookup, DNS query, or link execution was performed. Unflagged links are not guaranteed safe.",
    analyzedAt: new Date().toISOString(),
  };
}
