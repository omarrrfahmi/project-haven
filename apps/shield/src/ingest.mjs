import {
  validateEvidence,
  fileKind,
  imageDimensions,
} from "../../../packages/core/files.mjs";
import { LIMITS } from "../../../packages/core/limits.mjs";
export async function extractText(file, attested, progress = () => {}) {
  if (file.size > 8 * 1024 * 1024) throw new Error("Extraction limit: 8 MB.");
  const bytes = validateEvidence(
      file.name,
      new Uint8Array(await file.arrayBuffer()),
      attested,
    ),
    kind = fileKind(bytes);
  if (kind === "pdf") {
    const pdfjs = await import("pdfjs-dist");
    const workerURL = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url"))
      .default;
    pdfjs.GlobalWorkerOptions.workerSrc = workerURL;
    const task = pdfjs.getDocument({
      data: bytes,
      disableFontFace: true,
      useSystemFonts: false,
      isEvalSupported: false,
      useWasm: false,
      stopAtErrors: true,
      disableAutoFetch: true,
      disableStream: true,
      disableRange: true,
      maxImageSize: 0,
    });
    const deadline = setTimeout(() => task.destroy(), 12_000);
    try {
      const pdf = await task.promise;
      if (pdf.numPages > LIMITS.pdfPages)
        throw new Error("PDF limit: 15 pages.");
      let text = "";
      for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();
        text += content.items.map((item) => item.str || "").join(" ") + "\n";
        if (text.length > LIMITS.text)
          throw new Error("Extracted text exceeds the limit.");
        progress(p / pdf.numPages);
      }
      return text;
    } finally {
      clearTimeout(deadline);
      await task.destroy();
    }
  }
  if (["png", "jpeg"].includes(kind)) {
    imageDimensions(bytes); // Reject oversized dimensions before any image decoder allocates pixels.
    const { createWorker } = await import("tesseract.js");
    let worker;
    let timeout;
    let expired = false;
    const deadline = new Promise((_, reject) => {
      timeout = setTimeout(() => {
        expired = true;
        worker?.terminate();
        reject(new Error("OCR time limit reached."));
      }, 45_000);
    });
    try {
      const pendingWorker = createWorker("eng+ara", 1, {
        workerPath: new URL("/ocr/worker.min.js", location.href).href,
        corePath: new URL("/ocr/tesseract-core-lstm.wasm.js", location.href)
          .href,
        langPath: new URL("/ocr", location.href).href,
        workerBlobURL: false,
        cacheMethod: "none",
        logger: (status) => {
          if (typeof status.progress === "number") progress(status.progress);
        },
      });
      pendingWorker
        .then((value) => {
          if (expired) value.terminate();
        })
        .catch(() => {});
      worker = await Promise.race([pendingWorker, deadline]);
      const result = await Promise.race([worker.recognize(bytes), deadline]);
      if (result.data.text.length > LIMITS.text)
        throw new Error("OCR output exceeds the limit.");
      return result.data.text;
    } finally {
      clearTimeout(timeout);
      if (worker) await worker.terminate();
    }
  }
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  if (text.length > LIMITS.text)
    throw new Error("Text exceeds the extraction limit.");
  return text;
}
