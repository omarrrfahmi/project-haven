import { base64, boundedText, LIMITS } from "../../../packages/core/limits.mjs";
export function reportDraft({
  summary,
  timeline,
  analyses,
  records,
  actions,
  plan,
}) {
  boundedText(summary, LIMITS.reportText);
  boundedText(timeline, LIMITS.reportText);
  return {
    format: "haven-incident-draft",
    version: 1,
    generatedAt: new Date().toISOString(),
    summary,
    timeline,
    analyses: analyses.map((a) => ({
      kind: a.kind,
      severity: a.severity,
      scope: a.scope,
      findings: a.findings,
    })),
    evidence: records.map((r) => ({
      id: r.id,
      title: r.title,
      notes: r.notes,
      observedAt: r.observedAt,
      recordedAt: r.recordedAt,
      verification: r.verification,
      original: r.original,
      originalId: r.originalId,
      file: r.file
        ? { name: r.file.name, size: r.file.size, sha256: r.file.sha256 }
        : null,
    })),
    actions,
    plan,
    notice:
      "User allegations and limited local observations. HAVEN has not independently reviewed evidence. This report has not been submitted anywhere.",
  };
}
export async function pdfReport(draft, lang = "en") {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const arabic = lang === "ar";
  const needsArabicFont =
    arabic || /[\u0600-\u06ff]/.test(JSON.stringify(draft));
  if (needsArabicFont) {
    const res = await fetch(new URL("/fonts/Amiri-Regular.ttf", location.href));
    if (!res.ok) throw new Error("Bundled Arabic report font is unavailable.");
    doc.addFileToVFS(
      "Amiri-Regular.ttf",
      base64(new Uint8Array(await res.arrayBuffer())),
    );
    doc.addFont("Amiri-Regular.ttf", "Amiri", "normal");
    doc.setFont("Amiri");
  }
  let y = 25;
  const line = (text, size = 11) => {
    doc.setFontSize(size);
    const safe = String(text || "").replace(
      /[\u0000-\u0008\u000b-\u001f]/g,
      "",
    );
    const chunks = doc.splitTextToSize(safe, 170);
    for (const chunk of chunks) {
      if (y > 272) {
        doc.addPage();
        y = 25;
      }
      const rtl = /[\u0600-\u06ff]/.test(chunk);
      // jsPDF's built-in bidi/Arabic processor handles visual ordering.
      // Forcing R2L here reverses already-shaped Arabic and corrupts Latin hashes.
      doc.setR2L(false);
      doc.text(chunk, arabic || rtl ? 190 : 20, y, {
        align: arabic || rtl ? "right" : "left",
      });
      y += size * 0.5 + 2;
    }
    y += 4;
  };
  line(
    arabic ? "هافن شيلد — تقرير حادث" : "HAVEN SHIELD — INCIDENT REPORT",
    18,
  );
  line(draft.generatedAt, 9);
  line(
    arabic
      ? "ادعاءات المستخدم وملاحظات محلية محدودة. لم يراجع هافن الأدلة مستقلا ولم يرسل هذا التقرير."
      : draft.notice,
    10,
  );
  line(arabic ? "ملخص قابل للمراجعة" : "Incident summary", 14);
  line(draft.summary);
  line(arabic ? "التسلسل الزمني" : "Timeline", 14);
  line(draft.timeline || "—");
  line(
    arabic ? "مؤشرات آلية، وليست إثباتا" : "Automated indicators — not proof",
    14,
  );
  for (const result of draft.analyses) {
    line(`${result.kind} · ${result.severity}`, 11);
    for (const f of result.findings)
      line(`${f.title}\n${f.observed}\n${f.recommendation}`, 10);
  }
  line(arabic ? "سجل الأدلة المختارة" : "Selected evidence inventory", 14);
  for (const r of draft.evidence) {
    line(
      `${r.title}\nRecord ID: ${r.id}\n${r.original ? "Original" : "Derived copy"}${r.originalId ? " — source: " + r.originalId : ""}\nObserved: ${r.observedAt || "Not supplied"}\nRecorded: ${r.recordedAt || "Not supplied"}\n${r.notes}\n${r.verification}`,
      10,
    );
    if (r.file) line(`${r.file.name}\nSHA-256: ${r.file.sha256}`, 9);
  }
  line(arabic ? "إجراءات تم اتخاذها" : "Completed actions", 14);
  for (const action of draft.actions) line(action);
  line(arabic ? "خطوات موصى بها" : "Recommended next steps", 14);
  for (const step of draft.plan.steps) line(arabic ? step.ar : step.en);
  line(
    arabic
      ? "لا يتضمن هذا التصدير مرفقات الأدلة الأصلية. صدّر النسخ الأصلية قانونيا وبقرار منفصل عند الحاجة."
      : "This PDF contains selected metadata, not attached original files. Preserve originals separately. Nothing is submitted automatically.",
    9,
  );
  return new Uint8Array(doc.output("arraybuffer"));
}
