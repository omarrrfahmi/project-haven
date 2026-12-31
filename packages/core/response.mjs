export const QUESTIONS = [
  {
    id: "danger",
    en: "Is anyone in immediate physical danger, or might you act on thoughts of self-harm?",
    ar: "هل يوجد خطر جسدي فوري أو احتمال أن تؤذي نفسك؟",
  },
  {
    id: "minor",
    en: "Does the incident involve sexual material created when someone was under 18?",
    ar: "هل يتعلق الحادث بمحتوى جنسي لشخص كان عمره أقل من 18 عاما؟",
  },
  {
    id: "account",
    en: "Does someone appear to have access to one of your accounts?",
    ar: "هل يبدو أن شخصا يملك وصولا إلى أحد حساباتك؟",
  },
  {
    id: "published",
    en: "Has private information or material already been shared?",
    ar: "هل تمت مشاركة معلومات أو مواد خاصة بالفعل؟",
  },
  {
    id: "demand",
    en: "Is someone demanding money, more material, or another action?",
    ar: "هل يطلب شخص مالا أو مواد إضافية أو تصرفا معينا؟",
  },
  {
    id: "credible",
    en: "Do they appear to hold private information or material?",
    ar: "هل يبدو أنهم يمتلكون معلومات أو مواد خاصة؟",
  },
  {
    id: "deadline",
    en: "Is there a deadline, continuing harassment, or escalating pressure?",
    ar: "هل توجد مهلة أو مضايقة مستمرة أو ضغط متزايد؟",
  },
];
export function responsePlan(a = {}) {
  for (const [key, value] of Object.entries(a))
    if (
      !QUESTIONS.some((q) => q.id === key) ||
      !["yes", "no", "unsure", "skip"].includes(value)
    )
      throw new Error("Unsupported response answer.");
  let level = "low",
    reason =
      "No active compromise, exposure, or direct threat was identified in the supplied answers. This does not establish safety.";
  if (a.danger === "yes" || a.danger === "unsure") {
    level = "critical";
    reason =
      "Immediate safety may be uncertain. Emergency guidance takes priority over incident handling.";
  } else if (a.minor === "yes") {
    level = "critical";
    reason =
      "Sexual material involving someone under 18 requires urgent safeguarding. Do not collect, request, download, or upload that material.";
  } else if (
    a.account === "yes" ||
    a.published === "yes" ||
    (a.demand === "yes" && a.credible === "yes")
  ) {
    level = "high";
    reason =
      "Reported compromise, exposure, or a demand with apparently held private material needs prompt protective action.";
  } else if (
    ["demand", "credible", "deadline"].some((k) => a[k] === "yes") ||
    QUESTIONS.some((q) => !a[q.id] || ["unsure", "skip"].includes(a[q.id]))
  ) {
    level = "moderate";
    reason =
      "A demand, pressure, or incomplete information needs a careful, precautionary response.";
  }
  const steps = [
    {
      id: "secure-email",
      en: "From a safer device, secure your email and recovery methods. Use unique passwords.",
      ar: "من جهاز أكثر أمانا، أمّن بريدك ووسائل الاسترداد واستخدم كلمات مرور فريدة.",
    },
    {
      id: "mfa",
      en: "Enable multifactor authentication and review active sessions and connected applications.",
      ar: "فعّل المصادقة متعددة العوامل وراجع الجلسات والتطبيقات المتصلة.",
    },
    {
      id: "no-payment",
      en: "Pause unnecessary contact. Do not pay or send further intimate material.",
      ar: "أوقف التواصل غير الضروري ولا تدفع أو ترسل مواد حميمة إضافية.",
    },
    {
      id: "metadata",
      en: "When safe, preserve lawful non-explicit details, dates, profile URLs, and reporting references.",
      ar: "عندما يكون ذلك آمنا، احفظ التفاصيل القانونية غير الصريحة والتواريخ وروابط الحسابات وأرقام البلاغات.",
    },
    {
      id: "report",
      en: "Use official platform abuse, recovery, and removal channels. HAVEN does not submit reports.",
      ar: "استخدم قنوات الإبلاغ والاسترداد والإزالة الرسمية. لا يرسل هافن البلاغات نيابة عنك.",
    },
    {
      id: "recovery",
      en: "Arrange a follow-up check, review privacy settings, and consider qualified professional help.",
      ar: "رتب متابعة وراجع إعدادات الخصوصية وفكر في دعم متخصص مؤهل.",
    },
  ];
  if (a.account === "yes")
    steps.unshift({
      id: "revoke-access",
      en: "After securing recovery access from a safer device, revoke unfamiliar sessions and app access through official account settings.",
      ar: "بعد تأمين وسائل الاسترداد من جهاز أكثر أمانا، ألغ الجلسات ووصول التطبيقات غير المألوفة من إعدادات الحساب الرسمية.",
    });
  if (a.published === "yes")
    steps.push({
      id: "removal",
      en: "Record lawful URLs and reporting reference numbers without redistributing private material. Use official removal channels and check eligibility for StopNCII or Take It Down.",
      ar: "سجل الروابط القانونية وأرقام البلاغات دون إعادة نشر المواد الخاصة. استخدم قنوات الإزالة الرسمية وراجع أهلية StopNCII أو Take It Down.",
    });
  if (a.minor === "yes")
    steps.unshift({
      id: "safeguarding",
      en: "Do not collect, download or upload sexual material involving a minor. Use official child-protection reporting and involve a safe trusted adult or qualified safeguarding professional.",
      ar: "لا تجمع أو تنزل أو ترفع مواد جنسية لقاصر. استخدم قنوات حماية الأطفال الرسمية واستعن ببالغ آمن موثوق أو مختص مؤهل.",
    });
  if (a.danger === "yes" || a.danger === "unsure")
    steps.unshift({
      id: "immediate-safety",
      en: "Prioritize immediate physical safety. Move somewhere safer if possible and use emergency support; cyber evidence can wait.",
      ar: "أعط الأولوية للسلامة الجسدية الفورية. انتقل لمكان أكثر أمانا إن أمكن واستخدم دعم الطوارئ؛ يمكن للأدلة الرقمية أن تنتظر.",
    });
  const reasonAR =
    level === "critical"
      ? "قد تتطلب السلامة الفورية أو حماية القاصر مساعدة عاجلة. تأتي الحماية الشخصية قبل معالجة الأدلة."
      : level === "high"
        ? "تشير إجاباتك إلى وصول لحساب أو نشر مواد أو طلب مدعوم بمعلومات خاصة؛ اتخذ خطوات حماية سريعة."
        : level === "moderate"
          ? "يوجد ضغط أو طلب أو معلومات ناقصة؛ تحتاج الحالة إلى استجابة احترازية متأنية."
          : "لم تشر الإجابات إلى تهديد مباشر أو وصول أو نشر نشط. هذا لا يثبت السلامة.";
  return {
    level,
    reason,
    reasonAR,
    steps,
    verification:
      "Self-reported circumstances and automated guidance; no finding of guilt or clinical assessment.",
  };
}
