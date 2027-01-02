import releases from "./release-data.js";
const $ = (s) => document.querySelector(s);
const platform = () => {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "android";
  if (
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  )
    return "ios";
  if (/Windows/i.test(ua)) return "windows";
  if (/Macintosh|Mac OS/i.test(ua)) return "macos";
  return null;
};
let ar = false;
const recommended = platform();
const paths = {
  windows:
    "M3 4l8-1v8H3V4Zm10-1 8-1v9h-8V3ZM3 13h8v8l-8-1v-7Zm10 0h8v9l-8-1v-8Z",
  macos:
    "M15 4c0-2 2-3 3-3 0 2-1 3-3 3ZM12 7c-4-3-8 0-8 5 0 6 4 11 7 8l2-1 2 1c3 2 6-2 7-5-4-1-5-6-1-8-2-2-5-3-9 0Z",
  android:
    "M5 9h14v10H5V9ZM7 5l-2-3M17 5l2-3M5 7a7 7 0 0 1 14 0H5ZM2 10v7M22 10v7M8 19v4M16 19v4",
  ios: "M7 2h10v20H7V2Zm0 3h10M11 19h2",
};
const arabic = {
  windows:
    "المصدر ومحول النظام متاحان. اختبار المثبت وتوقيع ويندوز والموافقة على الإصدار قيد الانتظار.",
  macos: "إعداد البناء متاح. اختبار ماك والتوقيع والتوثيق قيد الانتظار.",
  android:
    "الوحدات المشتركة متاحة. مخزن مفاتيح أندرويد واختبار APK/AAB والتوقيع قيد الانتظار.",
  ios: "الوحدات المشتركة متاحة. اختبار Xcode والأجهزة والتوقيع وموافقة المتجر قيد الانتظار.",
};
function render() {
  document.documentElement.lang = ar ? "ar" : "en";
  document.documentElement.dir = ar ? "rtl" : "ltr";
  $("#language").textContent = ar ? "English" : "العربية";
  $("#recommendation").textContent = recommended
    ? (ar ? "النظام المقترح لهذا الجهاز: " : "Suggested for this device: ") +
      releases.platforms.find((p) => p.id === recommended).name
    : ar
      ? "اختر منصتك أدناه. دعم لينكس مخطط لاحقا."
      : "Choose your platform below. Linux support is planned.";
  $("#platforms").replaceChildren(
    ...releases.platforms.map((p) => {
      const article = document.createElement("article");
      article.className =
        "platform" + (p.id === recommended ? " recommended" : "");
      const icon = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "svg",
      );
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("aria-hidden", "true");
      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path",
      );
      path.setAttribute("d", paths[p.id]);
      icon.append(path);
      article.append(icon);
      const h = document.createElement("h2");
      h.textContent = p.name;
      article.append(h);
      for (const text of [p.requirements, ar ? arabic[p.id] : p.detail]) {
        const copy = document.createElement("p");
        copy.textContent = text;
        article.append(copy);
      }
      const status = document.createElement("span");
      status.className = "status";
      status.textContent = ar
        ? "غير متاح بعد · نسخة تطويرية"
        : "Not yet available · Development preview";
      article.append(status);
      return article;
    }),
  );
  const copy = ar
    ? {
        "#title": "سلامتك الرقمية.\nبين يديك.",
        "#intro":
          "هافن شيلد تطبيق مستقل يعمل محليا لفهم التهديدات الرقمية وتنظيم الأدلة واتخاذ خطوة أكثر أمانا.",
        "#availability":
          "قيد التطوير. لا تتوفر مثبتات عامة موقعة ومختبرة بعد. لا تثبت ملفات تدعي أنها إصدار رسمي من مصدر غير موثوق.",
        "#verify-title": "اعرف ما تثبته.",
        "#verify-copy":
          "ستشمل الإصدارات الرسمية رقم الإصدار وملاحظاته وتوقيع المنصة وبصمة SHA-256. قارن البصمة وتحقق من الناشر قبل فتح المثبت. البصمة وحدها لا تثبت هوية الناشر.",
        "#release-link": "إصدارات GitHub الرسمية",
        "#install-title": "إصدار أول بعناية.",
        "#install-copy":
          "ستظهر تعليمات التثبيت والروابط الموثقة وحلول المشكلات لكل إصدار مختبر. يحتاج ويندوز WebView2. يحتاج ماك التوقيع والتوثيق. يتبع أندرويد مسار تثبيت معتمدا ويستخدم iOS متجر التطبيقات أو TestFlight.",
        "#care-title": "دعم لهذه اللحظة.",
        "#care-copy":
          "اقرأ بهدوء واعثر على إرشادات وموارد دعم مستقلة. تبقى هافن كير متاحة دون حساب.",
        "#care-link": "افتح هافن كير",
        "#shield-title": "حماية مع رؤية أوضح.",
        "#shield-copy":
          "مؤشرات محلية وخطط عملية. النتائج ليست إثباتا وعدم وجود تحذير لا يضمن السلامة.",
        "#sentinel-title": "فصل قادم مدروس.",
        "#sentinel-copy":
          "قدرات حماية متقدمة للأجهزة في المستقبل. هافن ليس بديلا كاملا عن مضاد الفيروسات.",
        "#cost":
          "يستخدم التطوير أدوات مجانية ومفتوحة المصدر. قد تتطلب شهادات التوقيع والتوثيق والتوزيع اشتراكات مدفوعة. لا تتطلب هافن كير دفعا أو حسابا.",
      }
    : english;
  for (const [id, text] of Object.entries(copy)) $(id).textContent = text;
}
const english = Object.fromEntries(
  [
    "title",
    "intro",
    "availability",
    "verify-title",
    "verify-copy",
    "release-link",
    "install-title",
    "install-copy",
    "care-title",
    "care-copy",
    "care-link",
    "shield-title",
    "shield-copy",
    "sentinel-title",
    "sentinel-copy",
    "cost",
  ].map((id) => ["#" + id, $("#" + id).textContent]),
);
$("#language").onclick = () => {
  ar = !ar;
  render();
};
render();

english["#title"] = "Your digital safety.\nIn your hands.";
render();
