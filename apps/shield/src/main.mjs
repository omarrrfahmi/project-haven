import "./style.css";
import { TEXT, levels, recommendationAR } from "./i18n.mjs";
import { icon } from "./icons.mjs";
import {
  native,
  platform,
  nativeProtector,
  loadVault,
  saveVault,
  deleteVault,
  assessDevice,
  exportFile,
  openResource,
} from "./native.mjs";
import {
  analyzeMessage,
  analyzeURL,
  RULESET_VERSION,
} from "../../../packages/core/analyzer.mjs";
import {
  inspectFile,
  validateEvidence,
  compareIntegrity,
} from "../../../packages/core/files.mjs";
import { responsePlan, QUESTIONS } from "../../../packages/core/response.mjs";
import {
  VaultSession,
  UnlockLimiter,
  validateEnvelope,
} from "../../../packages/core/vault.mjs";
import {
  base64,
  escapeHTML as e,
  sha256,
  LIMITS,
} from "../../../packages/core/limits.mjs";
import {
  verifyRuleUpdate,
  compareVersion,
} from "../../../packages/core/updates.mjs";
import { assessVersion } from "../../../packages/core/cve.mjs";
import { extractText } from "./ingest.mjs";
import { reportDraft, pdfReport } from "./reports.mjs";
import { RESOURCES } from "../../care/public/resources.js";

const $ = (s) => document.querySelector(s),
  app = $("#app");
const readPref = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};
const pref = Object.assign(
  {
    lang: "en",
    theme: "dark",
    motion: false,
    interval: "off",
    startup: false,
    lastUpdate: 0,
  },
  readPref("haven-preferences"),
);
if (!["en", "ar"].includes(pref.lang)) pref.lang = "en";
const state = {
  route: "home",
  platform: await platform().catch(() => ({
    platform: "unknown",
    nativeBinding: false,
  })),
  analyses: [],
  checks: null,
  vault: null,
  envelope: null,
  storageFailed: false,
  question: -1,
  answers: {},
  actions: new Set(),
  plan: responsePlan(),
  rules: [],
  rulesVersion: RULESET_VERSION,
  lastFile: null,
  report: { summary: "", timeline: "" },
  busy: false,
};
const limiter = new UnlockLimiter(readPref("haven-unlock-limiter") || {});
try {
  state.envelope = await loadVault();
} catch {
  state.storageFailed = true;
}
const t = (k) => TEXT[pref.lang][k] || TEXT.en[k] || k;
const say = (en, ar) => (pref.lang === "ar" ? ar : en);
const persistPref = () => {
  try {
    localStorage.setItem("haven-preferences", JSON.stringify(pref));
  } catch {
    /* Preferences are optional. */
  }
};
const persistLimiter = () => {
  try {
    localStorage.setItem(
      "haven-unlock-limiter",
      JSON.stringify(limiter.state()),
    );
  } catch {
    /* In-memory limits still apply. */
  }
};
const routes = [
  "home",
  "defense",
  "analyzer",
  "response",
  "vault",
  "links",
  "forensics",
  "reports",
  "settings",
];
function applyAppearance() {
  document.documentElement.lang = pref.lang;
  document.documentElement.dir = pref.lang === "ar" ? "rtl" : "ltr";
  document.documentElement.dataset.theme =
    pref.theme === "light" ? "light" : "dark";
  document.documentElement.dataset.motion = pref.motion ? "off" : "on";
}
function nav(route) {
  return `<button class="nav" data-route="${route}" ${state.route === route ? 'aria-current="page"' : ""}>${icon(route)}<span>${t(route)}</span></button>`;
}
function feedback(message, error = false) {
  const target = $("#feedback");
  if (target) {
    target.textContent = message;
    target.classList.toggle("alert", error);
  }
  $("#live").textContent = message;
}
function notice(content, critical = false) {
  return `<div class="notice${critical ? " critical" : ""}">${content}</div>`;
}
function check(label, id, checked = false) {
  return `<label class="check"><input type="checkbox" id="${id}" ${checked ? "checked" : ""}> <span>${label}</span></label>`;
}
function header(route) {
  return `<p class="eyebrow">HAVEN SHIELD / ${t(route)}</p><h1>${t(route)}</h1>`;
}
function records() {
  return state.vault && !state.vault.locked ? state.vault.records() : [];
}
function render() {
  applyAppearance();
  app.innerHTML = `<div class="shell"><aside class="sidebar"><a class="brand" href="#home"><img src="/haven.svg" alt=""><span><strong>HAVEN</strong><small>SHIELD</small></span></a><nav aria-label="${t("choose")}">${routes.map(nav).join("")}</nav><div class="care-nav">${nav("care")}</div><p class="side-foot">${t("version")}<br>${t("noAccount")}</p></aside><div class="workspace"><header class="topbar"><p class="eyebrow">${t("subtitle")}</p><div class="top-tools"><span class="local">${t("local")}</span><button id="language" aria-label="${t("language")}">${pref.lang === "en" ? "العربية" : "English"}</button><button id="theme" aria-label="${pref.theme === "dark" ? t("light") : t("dark")}">${icon("moon")}</button></div></header><main id="content" tabindex="-1">${view()}<p id="feedback" role="status"></p></main></div><nav class="bottom-nav" aria-label="${t("choose")}">${["home", "analyzer", "response", "vault", "care"].map(nav).join("")}<button class="nav" data-route="settings">${icon("settings")}<span>${say("More", "المزيد")}</span></button></nav></div>`;
  app
    .querySelectorAll("[data-route]")
    .forEach((b) => b.addEventListener("click", () => go(b.dataset.route)));
  $("#language").onclick = () => {
    captureReport();
    pref.lang = pref.lang === "en" ? "ar" : "en";
    persistPref();
    render();
  };
  $("#theme").onclick = () => {
    pref.theme = pref.theme === "dark" ? "light" : "dark";
    persistPref();
    render();
  };
  bind();
}
function go(route) {
  captureReport();
  state.route = routes.includes(route) || route === "care" ? route : "home";
  render();
  $("#content").focus();
  window.scrollTo(0, 0);
}
function captureReport() {
  if ($("#report-summary")) {
    state.report.summary = $("#report-summary").value;
    state.report.timeline = $("#report-timeline").value;
  }
}
function view() {
  switch (state.route) {
    case "home":
      return home();
    case "defense":
      return defense();
    case "analyzer":
      return analyzer();
    case "response":
      return response();
    case "vault":
      return vault();
    case "links":
      return links();
    case "forensics":
      return forensics();
    case "reports":
      return reports();
    case "settings":
      return settings();
    case "care":
      return care();
  }
}
function home() {
  const cards = [
    [
      "analyzer",
      say(
        "Something doesn’t feel right. Read the signs without sharing the message.",
        "هل تشعر أن شيئا غير صحيح؟ افهم المؤشرات دون مشاركة الرسالة.",
      ),
    ],
    [
      "response",
      say(
        "A calm, practical plan for blackmail, account access or online pressure.",
        "خطة هادئة وعملية للابتزاز أو اختراق حساب أو ضغط عبر الإنترنت.",
      ),
    ],
    [
      "vault",
      say(
        "A private place for authorized originals, notes and a clear timeline.",
        "مكان خاص للنسخ الأصلية المصرح بها والملاحظات والتسلسل الزمني.",
      ),
    ],
  ];
  return `<section class="hero"><p class="eyebrow">EVERY LIFE MATTERS</p><h1>${t("greeting")}</h1><p class="lead">${t("intro")}</p><div class="hero-star">${icon("star")}</div></section><div class="metric-row"><div class="metric"><strong>${state.checks ? state.checks.filter((c) => c.status === "assessed").length : "—"}</strong><span>${state.checks ? t("assessed") : t("unassessed")}</span></div><div class="metric"><strong>${state.analyses.length}</strong><span>${t("analyzed")}</span></div><div class="metric"><strong>${state.vault && !state.vault.locked ? records().length : "—"}</strong><span>${state.vault && !state.vault.locked ? t("vaultCount") : t("locked")}</span></div></div><div class="section-head"><h2>${t("getStarted")}</h2><span class="small muted">${t("session")}</span></div><div class="grid three">${cards.map(([route, description]) => `<article class="panel module-card"><div class="module-icon">${icon(route)}</div><div><h3>${t(route)}</h3><p>${description}</p></div><button class="quiet" data-route="${route}">${t("open")} ${icon("arrow")}</button></article>`).join("")}</div>${notice(t("tip"))}<div class="grid"><div class="panel"><h2>${t("defense")}</h2><p class="muted small">${native ? t("native") : t("browser")}</p><button data-route="defense">${t("open")}</button></div><div class="panel"><h2>${t("careTitle")}</h2><p class="muted small">${t("read")}</p><button data-route="care">${t("care")}</button></div></div>`;
}
function defense() {
  return `${header("defense")}<p class="lead">${t("tip")}</p>${!native ? notice(t("browser")) : ""}<button id="assess" class="primary" ${!native ? "disabled" : ""}>${t("run")}</button>${state.checks ? `<div class="findings">${state.checks.map((c) => `<article class="finding"><span class="status">${t(c.status)}</span><h3>${e(c.id)}</h3><pre>${e(c.observed)}</pre><p>${e(c.recommendation)}</p></article>`).join("")}</div>` : notice(t("unassessed"))}<p class="small muted">${say("All queries are read-only. Failed or unsupported checks never count as a secure result. Native output is shown verbatim for review.", "جميع الفحوص للقراءة فقط. لا تعد الفحوص الفاشلة أو غير المدعومة نتيجة أمان. تعرض مخرجات النظام الأصلية للمراجعة.")}</p>`;
}
function findings(result) {
  return `<section class="findings"><div><h2>${t("results")}</h2><span class="status ${result.severity}">${t("severity")}: ${levels[pref.lang][result.severity]}</span></div>${result.findings.length ? result.findings.map((f) => `<article class="finding ${f.severity}"><span class="small muted">${e(f.category)} · ${t("confidence")}: ${e(f.confidence)}</span><h3>${e(f.title)}</h3><p>${e(f.observed)}</p><p><strong>${t("recommendation")}:</strong> ${e(pref.lang === "ar" ? recommendationAR : f.recommendation)}</p><details><summary>${t("technical")}</summary><pre>${e(JSON.stringify(f, null, 2))}</pre></details></article>`).join("") : notice(t("none"))}<p class="small muted">${t("noGuarantee")}</p><details><summary>${t("technical")}</summary><pre>${e(result.scope)}${result.sha256 ? "\nSHA-256: " + e(result.sha256) : ""}${result.hostname ? "\nHostname: " + e(result.hostname) : ""}</pre></details><button data-route="response">${t("response")}</button></section>`;
}
function analyzer() {
  return `${header("analyzer")}<p class="lead">${t("submitNote")}</p><div class="panel"><form id="analyze-form"><label for="message">${t("message")}</label><textarea id="message" maxlength="200000" required dir="auto"></textarea><div class="actions"><button class="primary">${t("analyze")}</button></div></form><details><summary>${t("import")}</summary><p class="small muted">${t("fileHint")}</p>${check(t("attest"), "extract-attest")}<label for="extract-file">${t("import")}</label><input id="extract-file" type="file" accept=".txt,.md,.csv,.json,.log,.pdf,.png,.jpg,.jpeg"></details></div><div id="analysis-result"></div>`;
}
function response() {
  const q = QUESTIONS[state.question];
  if (q)
    return `${header("response")}<p class="small muted">${t("noScore")}</p><div class="panel question"><div class="question-count">${state.question + 1} / ${QUESTIONS.length}</div><h2>${q[pref.lang]}</h2><div class="answers">${["yes", "no", "unsure", "skip"].map((a) => `<button data-answer="${a}">${t(a)}</button>`).join("")}</div>${state.question > 0 ? `<div class="actions"><button id="previous">${t("back")}</button></div>` : ""}</div><button data-route="care">${t("care")} ${icon("arrow")}</button>`;
  return `${header("response")}<p class="lead">${t("noScore")}</p><button id="start-response" class="primary">${t("newResponse")}</button><div class="section-head"><h2>${t("plan")}</h2><span class="status ${state.plan.level}">${levels[pref.lang][state.plan.level]}</span></div>${state.plan.level === "critical" ? notice(`${t("careIntro")}<div class="actions"><button data-route="care">${t("care")}</button></div>`, true) : ""}<div class="panel"><details open><summary>${t("reason")}</summary><p>${e(pref.lang === "en" ? state.plan.reason : state.plan.reasonAR)}</p><pre>${pref.lang === "ar" ? e(state.plan.reason) : ""}</pre></details><h3>${t("completed")}</h3>${state.plan.steps.map((s) => check(e(s[pref.lang]), "action-" + s.id, state.actions.has(s.id))).join("")}</div>`;
}
function vault() {
  const isOpen = state.vault && !state.vault.locked;
  return `${header("vault")}<p class="lead">${t("vaultIntro")}</p>${notice(t("recovery"))}${state.storageFailed ? notice(t("safeFailure"), true) : ""}<div class="panel">${
    isOpen
      ? `<div class="section-head"><h2>${t("unlocked")}</h2><button id="lock">${t("lock")}</button></div><form id="record-form"><label for="record-title">${t("title")}</label><input id="record-title" maxlength="240" required><label for="record-notes">${t("notes")}</label><textarea id="record-notes" maxlength="20000" dir="auto"></textarea><label for="record-date">${t("observed")}</label><input id="record-date" maxlength="120" placeholder="2027-01-01 10:00 UTC+08:00"><label for="original-id">${t("chooseOriginal")}</label><select id="original-id"><option value="">${t("original")}</option>${records()
          .map(
            (r) =>
              `<option value="${e(r.id)}">${e(r.title)} · ${e(r.id)}</option>`,
          )
          .join(
            "",
          )}</select>${check(t("attest"), "vault-attest")}<label for="record-file">${t("attachment")}</label><input type="file" id="record-file" accept=".txt,.md,.csv,.json,.log,.pdf,.png,.jpg,.jpeg"><div class="actions"><button class="primary">${t("save")}</button></div></form><div class="section-head"><h2>${t("records")} (${records().length})</h2></div>${records()
          .map(
            (r) =>
              `<article class="record"><span class="status">${r.original ? t("original") : t("copy")}</span><h3>${e(r.title)}</h3><p>${e(r.notes)}</p><p class="small muted">${e(r.observedAt)}<br>${e(r.recordedAt)}</p>${r.file ? `<p class="small">${e(r.file.name)} · ${r.file.size} B<br><code>SHA-256: ${e(r.file.sha256)}</code></p>` : ""}<details><summary>${t("technical")}</summary><pre>${e(r.id)}${r.originalId ? "\nDerived from: " + e(r.originalId) : ""}</pre></details><button data-remove="${e(r.id)}" class="quiet danger">${t("erase")}</button></article>`,
          )
          .join(
            "",
          )}${check(t("exportConsent"), "vault-export-consent")}<button id="backup">${t("downloadVault")}</button>`
      : `<h2>${state.envelope ? t("locked") : t("noVault")}</h2><form id="vault-auth"><label for="passphrase">${t("passphrase")}</label><input type="password" id="passphrase" minlength="12" maxlength="1024" autocomplete="${state.envelope ? "current-password" : "new-password"}" required>${!state.envelope ? check(state.platform.nativeBinding ? t("nativeProtect") : t("nativeBindingUnavailable"), "native-bind", state.platform.nativeBinding) : ""}<div class="actions"><button class="primary" ${state.storageFailed ? "disabled" : ""}>${state.envelope ? t("unlock") : t("create")}</button></div></form><label for="vault-import">${t("importVault")}</label><input type="file" id="vault-import" accept=".hvn,.json">`
  }</div>${state.envelope ? `<div class="actions"><button id="delete-vault" class="danger quiet">${t("deleteVault")}</button></div>` : ""}`;
}
function links() {
  return `${header("links")}<p class="lead">${t("urlHint")}</p><div class="grid"><section class="panel"><form id="url-form"><label for="url">${t("url")}</label><input id="url" type="text" maxlength="4096" dir="ltr" placeholder="https://example.com/" required><div class="actions"><button class="primary">${t("analyze")}</button></div></form></section><section class="panel"><label for="inspect-file">${t("file")}</label><input id="inspect-file" type="file"><p class="small muted">${say("20 MB maximum. Bytes are hashed and inspected, never executed or extracted.", "الحد 20 ميغابايت. تفحص البايتات وتحسب بصمتها دون تشغيل أو فك أرشيف.")}</p><label for="original-hash">${t("originalHash")}</label><input id="original-hash" maxlength="64" dir="ltr"><div class="actions"><button id="compare-hash">${t("checkIntegrity")}</button></div></section></div><div id="analysis-result"></div><section class="panel"><h2>${t("cve")}</h2><p class="small muted">${t("cveHint")}</p><form id="cve-form"><label for="product">${t("product")}</label><select id="product"><option>curl</option></select><label for="software-version">${t("softwareVersion")}</label><input id="software-version" maxlength="30" placeholder="8.4.0" required><div class="actions"><button>${t("analyze")}</button></div></form><div id="cve-result"></div></section>`;
}
function forensics() {
  return `${header("forensics")}<p class="lead">${t("forensicIntro")}</p><div class="grid">${[
    [
      "YARA",
      say(
        "Reviewed local rules inspect authorized files. No file execution or automatic recursion.",
        "قواعد محلية مراجعة لفحص ملفات مصرح بها، دون تشغيل أو اجتياز تلقائي للمجلدات.",
      ),
    ],
    [
      "Volatility 3",
      say(
        "Optional, user-supplied memory images. Only process and module listing plugins are allowlisted.",
        "صور ذاكرة يوفرها المستخدم اختياريا. يسمح فقط بوحدات قوائم العمليات والمكتبات.",
      ),
    ],
  ]
    .map(
      ([name, desc]) =>
        `<article class="panel"><h2>${name}</h2><p class="muted small">${desc}</p><span class="status">${say("Optional desktop adapter", "محول اختياري لسطح المكتب")}</span></article>`,
    )
    .join(
      "",
    )}</div>${notice(t("forensicHint"))}<div class="panel"><label for="forensic-import">${t("forensicImport")}</label><input id="forensic-import" type="file" accept=".json"><pre id="forensic-result"></pre></div>`;
}
function reports() {
  return `${header("reports")}<p class="lead">${t("reportHint")}</p><div class="panel"><label for="report-summary">${t("summary")}</label><textarea id="report-summary" maxlength="20000" dir="auto">${e(state.report.summary)}</textarea><label for="report-timeline">${t("timeline")}</label><textarea id="report-timeline" maxlength="20000" dir="auto">${e(state.report.timeline)}</textarea><h3>${t("include")}</h3>${
    records().length
      ? records()
          .map((r) => check(e(r.title), "include-" + r.id))
          .join("")
      : `<p class="small muted">${t("locked")}</p>`
  }${check(t("exportConsent"), "report-consent")}<div class="actions"><button id="pdf" class="primary">${t("pdf")}</button><button id="json">${t("json")}</button></div><p class="small muted">${say("Exports include selected evidence metadata. Original attachments remain in the encrypted vault.", "يتضمن التصدير بيانات الأدلة المختارة. تبقى المرفقات الأصلية داخل الخزنة المشفرة.")}</p></div>`;
}
function settings() {
  return `${header("settings")}<div class="settings-group"><section class="panel"><h2>${t("appearance")}</h2>${check(t("motion"), "motion", pref.motion)}<p class="small muted">${say("System reduced-motion preferences are always respected.", "تحترم تفضيلات النظام لتقليل الحركة دائما.")}</p></section><section class="panel"><h2>${t("updates")}</h2><p class="small muted">${t("updateIntro")}</p>${notice(t("updateDisabled"))}${notice(t("ruleDisabled"))}${check(t("updateOnStart"), "startup", pref.startup)}<label for="interval">${t("interval")}</label><select id="interval">${[
    ["off", "never"],
    ["daily", "daily"],
    ["weekly", "weekly"],
  ]
    .map(
      ([v, k]) =>
        `<option value="${v}" ${pref.interval === v ? "selected" : ""}>${t(k)}</option>`,
    )
    .join(
      "",
    )}</select><div class="actions"><button id="check-updates">${t("checkUpdates")}</button><button disabled>${say("Install signed update", "تثبيت تحديث موقع")}</button></div><p id="update-result" class="small muted">${pref.lastUpdate ? e(new Date(pref.lastUpdate).toLocaleString(pref.lang)) : ""}</p><label for="rule-import">${t("reloadRules")}</label><input id="rule-import" type="file" accept=".json" ${!import.meta.env.VITE_HAVEN_RULE_PUBLIC_KEY ? "disabled" : ""}><p class="small muted">${t("version")} · Rules ${e(state.rulesVersion)}</p></section><section class="panel"><h2>${t("privacy")}</h2><p class="small muted">${t("privacyCopy")}</p><p class="small muted">${t("nativeBindingUnavailable")} ${say("Biometric unlock and automatic monitoring are not implemented.", "الفتح بالبصمة والمراقبة التلقائية غير مطبقين.")}</p></section></div><div class="section-head"><h2>${t("choose")}</h2></div><div class="grid three">${routes
    .filter((r) => r !== "settings")
    .map((r) => `<button data-route="${r}">${icon(r)}${t(r)}</button>`)
    .join("")}</div>`;
}
function care() {
  return `${header("care")}<div class="notice critical"><h2>${t("careTitle")}</h2><p>${t("careIntro")}</p></div><div class="panel"><h2>${say("Stay with this moment", "ابق مع هذه اللحظة")}</h2><p>${t("read")}</p><p>${say("You do not owe a threatening person money, intimate material, or an immediate reply. If it is safe, silence notifications and set the phone down for a moment. You can return to a practical plan when ready.", "لست ملزما بإرسال أموال أو مواد حميمة أو رد فوري لشخص يهددك. إن كان آمنا، أكتم الإشعارات وضع الهاتف جانبا للحظة. يمكنك العودة إلى خطة عملية حين تكون مستعدا.")}</p><button data-route="response">${t("plan")}</button></div><div class="section-head"><h2>${t("resources")}</h2></div><p class="small muted">${t("viewCare")} ${say("Directory last reviewed 1 December 2026; availability may change. Open official pages for current details.", "آخر مراجعة للدليل: 1 ديسمبر 2026. قد تتغير الإتاحة؛ راجع الصفحات الرسمية.")}</p><label for="country">${t("country")}</label><select id="country"><option value="">${t("all")}</option>${[
    ...new Set(RESOURCES.map((r) => r.country)),
  ]
    .sort()
    .map((c) => `<option>${e(c)}</option>`)
    .join(
      "",
    )}</select><div id="resources">${resourceList("")}</div><p><a href="https://haven-every-life-matters.vercel.app/#quiet" target="_blank" rel="noopener noreferrer">${say("Read more in Haven Care", "اقرأ المزيد في هافن كير")}</a></p>`;
}
function resourceList(country) {
  return RESOURCES.filter(
    (r) => !country || r.country === country || r.country === "International",
  )
    .map(
      (r) =>
        `<article class="resource"><a href="${e(r.url)}" target="_blank" rel="noopener noreferrer">${e(r.name)}</a><p class="muted">${e(r.country)} · ${e(r.type)}</p><p>${e(r.description)}</p></article>`,
    )
    .join("");
}
function addAnalysis(result) {
  state.analyses.push(result);
  if (state.analyses.length > 20) state.analyses.shift();
  $("#analysis-result").innerHTML = findings(result);
  $("#analysis-result")
    .querySelectorAll("[data-route]")
    .forEach((b) => (b.onclick = () => go(b.dataset.route)));
  feedback(t("noGuarantee"));
}
async function task(button, fn) {
  if (state.busy) return;
  state.busy = true;
  if (button) button.disabled = true;
  try {
    await fn();
  } catch (error) {
    feedback(error instanceof Error ? error.message : t("safeFailure"), true);
  } finally {
    state.busy = false;
    if (button?.isConnected) button.disabled = false;
  }
}
async function confirm(title, copy) {
  const d = $("#confirm");
  $("#confirm-title").textContent = title;
  $("#confirm-copy").textContent = copy;
  $("#confirm-cancel").textContent = t("cancel");
  $("#confirm-yes").textContent = t("confirm");
  return new Promise((resolve) => {
    d.addEventListener("close", () => resolve(d.returnValue === "confirm"), {
      once: true,
    });
    d.showModal();
  });
}
function lock() {
  state.vault?.lock();
  state.vault = null;
  state.report = { summary: "", timeline: "" };
  render();
  feedback(t("locked"));
}
async function saveSession() {
  const envelope = await state.vault.snapshot();
  await saveVault(envelope);
  state.envelope = envelope;
}
async function checkReleases() {
  const result = $("#update-result");
  if (result) result.textContent = say("Checking…", "جار التحقق…");
  const response = await fetch(
    "https://api.github.com/repos/omarrrfahmi/project-haven/releases/latest",
    {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
      headers: { Accept: "application/vnd.github+json" },
    },
  );
  let message;
  if (response.status === 404)
    message = say(
      "No official application release is published. No download or update was installed.",
      "لا يوجد إصدار رسمي منشور للتطبيق. لم يتم تنزيل أو تثبيت أي تحديث.",
    );
  else {
    if (!response.ok)
      throw new Error(
        say("Release check unavailable.", "تعذر التحقق من الإصدارات."),
      );
    const r = await response.json();
    const version = String(r.tag_name).replace(/^v/, "");
    compareVersion(version, "0.2.0");
    message = say(
      `Official release notice: ${version}. Installation remains disabled until release trust is configured.`,
      `إشعار إصدار رسمي: ${version}. يبقى التثبيت معطلا حتى إعداد الثقة.`,
    );
  }
  pref.lastUpdate = Date.now();
  persistPref();
  if (result) result.textContent = message;
  else $("#live").textContent = message;
}
function bind() {
  if ($("#assess"))
    $("#assess").onclick = (event) =>
      task(event.currentTarget, async () => {
        feedback(t("running"));
        state.checks = await assessDevice();
        render();
      });
  if ($("#analyze-form"))
    $("#analyze-form").onsubmit = (event) => {
      event.preventDefault();
      task(event.submitter, async () =>
        addAnalysis(analyzeMessage($("#message").value, state.rules)),
      );
    };
  if ($("#extract-file"))
    $("#extract-file").onchange = (event) =>
      task(null, async () => {
        const file = event.target.files[0];
        if (!file) return;
        feedback(t("analyzing"));
        const messageField = $("#message");
        const extracted = await extractText(file, $("#extract-attest").checked);
        if (!messageField.isConnected) return;
        messageField.value = extracted;
        feedback(
          say(
            "Text extracted locally. Review it before analysis.",
            "استخرج النص محليا. راجعه قبل التحليل.",
          ),
        );
        event.target.value = "";
      });
  if ($("#start-response"))
    $("#start-response").onclick = () => {
      state.answers = {};
      state.actions.clear();
      state.question = 0;
      render();
    };
  app.querySelectorAll("[data-answer]").forEach(
    (b) =>
      (b.onclick = () => {
        const q = QUESTIONS[state.question];
        state.answers[q.id] = b.dataset.answer;
        state.plan = responsePlan(state.answers);
        state.question++;
        if (
          (q.id === "danger" &&
            b.dataset.answer !== "no" &&
            b.dataset.answer !== "skip") ||
          (q.id === "minor" && b.dataset.answer === "yes") ||
          state.question >= QUESTIONS.length
        )
          state.question = -1;
        render();
      }),
  );
  if ($("#previous"))
    $("#previous").onclick = () => {
      state.question--;
      render();
    };
  app.querySelectorAll("[id^=action-]").forEach(
    (input) =>
      (input.onchange = () => {
        const id = input.id.slice(7);
        input.checked ? state.actions.add(id) : state.actions.delete(id);
      }),
  );
  if ($("#vault-auth"))
    $("#vault-auth").onsubmit = (event) => {
      event.preventDefault();
      task(event.submitter, async () => {
        if (!limiter.allowed())
          throw new Error(
            say(
              "Too many attempts. Wait before trying again.",
              "محاولات كثيرة. انتظر قبل المحاولة مجددا.",
            ),
          );
        const pass = $("#passphrase").value;
        $("#passphrase").value = "";
        try {
          const session = state.envelope
            ? await VaultSession.unlock(state.envelope, pass, {
                native: nativeProtector,
              })
            : await VaultSession.create(pass, {
                native:
                  $("#native-bind")?.checked && state.platform.nativeBinding
                    ? nativeProtector
                    : null,
              });
          state.vault = session;
          if (!state.envelope) await saveSession();
          limiter.success();
          persistLimiter();
          render();
        } catch (error) {
          state.vault?.lock();
          state.vault = null;
          limiter.fail();
          persistLimiter();
          throw error;
        }
      });
    };
  if ($("#lock")) $("#lock").onclick = lock;
  if ($("#record-form"))
    $("#record-form").onsubmit = (event) => {
      event.preventDefault();
      task(event.submitter, async () => {
        const chosen = $("#record-file").files[0];
        let file = null;
        if (chosen) {
          if (chosen.size > 8 * 1024 * 1024) throw new Error("8 MB limit.");
          const data = validateEvidence(
            chosen.name,
            new Uint8Array(await chosen.arrayBuffer()),
            $("#vault-attest").checked,
          );
          file = {
            name: chosen.name,
            size: data.length,
            sha256: await sha256(data),
            data: base64(data),
          };
        }
        await state.vault.add({
          title: $("#record-title").value,
          notes: $("#record-notes").value,
          observedAt: $("#record-date").value,
          originalId: $("#original-id").value || null,
          file,
        });
        await saveSession();
        render();
        feedback(say("Encrypted record saved.", "تم حفظ السجل مشفرا."));
      });
    };
  app.querySelectorAll("[data-remove]").forEach(
    (b) =>
      (b.onclick = () =>
        task(b, async () => {
          if (
            !(await confirm(
              t("erase"),
              say(
                "Remove this record from the local encrypted vault? Exported copies remain.",
                "حذف هذا السجل من الخزنة المشفرة المحلية؟ تبقى النسخ المصدرة.",
              ),
            ))
          )
            return;
          state.vault.remove(b.dataset.remove);
          await saveSession();
          render();
        })),
  );
  if ($("#backup"))
    $("#backup").onclick = (event) =>
      task(event.currentTarget, async () => {
        if (!$("#vault-export-consent").checked)
          throw new Error(t("exportConsent"));
        await exportFile(
          "haven-encrypted-backup.hvn",
          JSON.stringify(await state.vault.snapshot({ portable: true })),
        );
        feedback(
          say(
            "Encrypted backup export requested. Keep its passphrase separately.",
            "طلب تصدير النسخة المشفرة. احتفظ بعبارة المرور منفصلة.",
          ),
        );
      });
  if ($("#vault-import"))
    $("#vault-import").onchange = (event) =>
      task(null, async () => {
        const file = event.target.files[0];
        if (!file) return;
        if (file.size > 68 * 1024 * 1024)
          throw new Error("Vault import exceeds size limit.");
        const imported = validateEnvelope(JSON.parse(await file.text()));
        if (
          !(await confirm(
            t("importVault"),
            say(
              "Replace the local encrypted vault? Keep a backup of the existing vault first. The imported vault will still require its passphrase.",
              "استبدال الخزنة المشفرة المحلية؟ احتفظ بنسخة احتياطية أولا. ستحتاج إلى عبارة مرور النسخة المستوردة.",
            ),
          ))
        )
          return;
        const password = await requestImportPassword(imported);
        if (!password) return;
        if (!limiter.allowed())
          throw new Error("Too many attempts. Wait before trying again.");
        let session;
        try {
          session = await VaultSession.unlock(imported, password, {
            native: nativeProtector,
          });
          limiter.success();
        } catch (error) {
          limiter.fail();
          throw error;
        } finally {
          persistLimiter();
        }
        try {
          await saveVault(await session.snapshot());
          state.envelope = await loadVault();
          state.storageFailed = false;
        } finally {
          session.lock();
        }
        render();
      });
  if ($("#delete-vault"))
    $("#delete-vault").onclick = (event) =>
      task(event.currentTarget, async () => {
        if (!(await confirm(t("deleteQuestion"), t("deleteCopy")))) return;
        await deleteVault();
        state.envelope = null;
        lock();
      });
  if ($("#url-form"))
    $("#url-form").onsubmit = (event) => {
      event.preventDefault();
      task(event.submitter, async () =>
        addAnalysis(analyzeURL($("#url").value)),
      );
    };
  if ($("#inspect-file"))
    $("#inspect-file").onchange = (event) =>
      task(null, async () => {
        const file = event.target.files[0];
        if (!file) return;
        if (file.size > LIMITS.file) throw new Error("20 MB limit.");
        const result = await inspectFile(
          file.name,
          new Uint8Array(await file.arrayBuffer()),
        );
        state.lastFile = result;
        addAnalysis(result);
        event.target.value = "";
      });
  if ($("#compare-hash"))
    $("#compare-hash").onclick = (event) =>
      task(event.currentTarget, async () => {
        if (!state.lastFile)
          throw new Error(
            say("Inspect the current file first.", "افحص الملف الحالي أولا."),
          );
        const same =
          compareIntegrity(
            $("#original-hash").value.trim(),
            state.lastFile.sha256,
          ) === "unchanged";
        feedback(
          same
            ? say(
                "Hashes match. This does not establish the original file was safe.",
                "البصمتان متطابقتان. هذا لا يثبت سلامة الملف الأصلي.",
              )
            : say(
                "Hashes differ. The bytes changed; the cause has not been determined.",
                "البصمتان مختلفتان. تغيرت البايتات ولم يحدد السبب.",
              ),
        );
      });
  if ($("#cve-form"))
    $("#cve-form").onsubmit = (event) => {
      event.preventDefault();
      task(event.submitter, async () => {
        $("#cve-result").textContent = JSON.stringify(
          assessVersion(
            $("#product").value,
            $("#software-version").value.trim(),
          ),
          null,
          2,
        );
      });
    };
  if ($("#forensic-import"))
    $("#forensic-import").onchange = (event) =>
      task(null, async () => {
        const f = event.target.files[0];
        if (!f) return;
        if (f.size > 1024 * 1024) throw new Error("1 MB import limit.");
        const result = JSON.parse(await f.text());
        if (
          result.format !== "haven-offline-forensics" ||
          result.version !== 1 ||
          !["yara", "volatility"].includes(result.engine) ||
          !Array.isArray(result.observations) ||
          result.observations.length > 1000
        )
          throw new Error("Unsupported forensic result.");
        $("#forensic-result").textContent = JSON.stringify(result, null, 2);
        feedback(t("notReviewed"));
      });
  for (const kind of ["pdf", "json"])
    if ($("#" + kind))
      $("#" + kind).onclick = (event) =>
        task(event.currentTarget, async () => {
          captureReport();
          if (!state.report.summary.trim()) throw new Error(t("reportEmpty"));
          if (!$("#report-consent").checked)
            throw new Error(t("exportConsent"));
          const draft = reportDraft({
            ...state.report,
            analyses: state.analyses,
            records: records().filter((r) => $("#include-" + r.id)?.checked),
            actions: state.plan.steps
              .filter((s) => state.actions.has(s.id))
              .map((s) => s[pref.lang]),
            plan: state.plan,
          });
          await exportFile(
            "haven-incident-report." + kind,
            kind === "pdf"
              ? await pdfReport(draft, pref.lang)
              : JSON.stringify(draft, null, 2),
            kind === "pdf" ? "application/pdf" : "application/json",
          );
          feedback(
            say(
              "Report export requested. Nothing was submitted.",
              "طلب تصدير التقرير. لم يتم إرساله إلى أي جهة.",
            ),
          );
        });
  if ($("#motion"))
    $("#motion").onchange = () => {
      pref.motion = $("#motion").checked;
      applyAppearance();
      persistPref();
    };
  if ($("#startup"))
    $("#startup").onchange = () => {
      pref.startup = $("#startup").checked;
      persistPref();
    };
  if ($("#interval"))
    $("#interval").onchange = () => {
      pref.interval = $("#interval").value;
      persistPref();
    };
  if ($("#check-updates"))
    $("#check-updates").onclick = (event) =>
      task(event.currentTarget, checkReleases);
  if ($("#rule-import"))
    $("#rule-import").onchange = (event) =>
      task(null, async () => {
        const f = event.target.files[0];
        if (!f) return;
        if (f.size > 100_000) throw new Error("Rule envelope too large.");
        const data = await verifyRuleUpdate(
          JSON.parse(await f.text()),
          import.meta.env.VITE_HAVEN_RULE_PUBLIC_KEY,
          { current: state.rulesVersion },
        );
        state.rules = data.rules;
        state.rulesVersion = data.version;
        feedback(
          say(
            "Signed rules verified for this session.",
            "تم التحقق من القواعد الموقعة لهذه الجلسة.",
          ),
        );
      });
  if ($("#country"))
    $("#country").onchange = () => {
      $("#resources").innerHTML = resourceList($("#country").value);
    };
}
async function requestImportPassword() {
  const d = $("#confirm");
  $("#confirm-title").textContent = t("importVault");
  $("#confirm-copy").textContent = t("passphrase");
  const field = document.createElement("input");
  field.type = "password";
  field.minLength = 12;
  field.maxLength = 1024;
  field.autocomplete = "current-password";
  field.setAttribute("aria-label", t("passphrase"));
  $("#confirm-copy").after(field);
  $("#confirm-cancel").textContent = t("cancel");
  $("#confirm-yes").textContent = t("unlock");
  return new Promise((resolve) => {
    d.addEventListener(
      "close",
      () => {
        const value = d.returnValue === "confirm" ? field.value : null;
        field.value = "";
        field.remove();
        resolve(value);
      },
      { once: true },
    );
    d.showModal();
    field.focus();
  });
}
app.addEventListener("click", (event) => {
  const a = event.target.closest('a[href^="https://"]');
  if (native && a) {
    event.preventDefault();
    task(null, () => openResource(a.href));
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state.vault) lock();
});

document.addEventListener(
  "pointerdown",
  () => {
    if (state.vault && !state.vault.locked) state.vault.touch();
  },
  { passive: true },
);
document.addEventListener("keydown", () => {
  if (state.vault && !state.vault.locked) state.vault.touch();
});
setInterval(() => {
  if (state.vault?.locked) lock();
}, 1000);
setInterval(() => {
  const ms =
    pref.interval === "daily"
      ? 86_400_000
      : pref.interval === "weekly"
        ? 604_800_000
        : Infinity;
  if (Date.now() - pref.lastUpdate >= ms) checkReleases().catch(() => {});
}, 60_000);
render();
if (pref.startup) checkReleases().catch(() => {});
