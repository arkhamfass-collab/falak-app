/**
 * src/core/geocode.js
 * ترميز عكسي (Reverse Geocoding) خفيف: يحوّل إحداثيات (خط عرض/طول) إلى اسم مكان تقريبي مقروء
 * (محلة/مدينة، تقسيم إداري فرعي، دولة)، لعرضه كمعلومة إضافية بعد نجاح "تحديد الموقع تلقائيا" في
 * الإعدادات (راجع app.js: applyDetectedPosition/buildAutoLocResultMessage).
 *
 * يعتمد على خدمة BigDataCloud المجانية المخصَّصة أصلا للاستدعاء المباشر من المتصفح (بلا مفتاح
 * API ولا تهيئة): https://www.bigdatacloud.com/docs/api/free-reverse-geocode-to-city-api
 *
 * يفشل بصمت (يُرجع null) عند انعدام الاتصال أو انتهاء المهلة أو أي خطأ آخر - فهذا تحسين إضافي
 * اختياري لا يصح أن يُعطّل عرض الإحداثيات نفسها بأي حال؛ التطبيق يبقى يعمل دون اسم المكان تماما
 * كما كان قبل هذه الميزة.
 */

const ENDPOINT = 'https://api.bigdatacloud.net/data/reverse-geocode-client'
const REQUEST_TIMEOUT_MS = 8000

// يبني اسم مكان مقروء من حقول استجابة الخدمة: يتجاهل الحقول الفارغة ويحذف التكرار (قد تتطابق
// محلة ومدينة مثلا) - الفاصلة تختلف بين العربية والفرنسية حسب لغة العرض الحالية.
function joinPlaceParts (parts, lang) {
  const sep = lang === 'fr' ? ', ' : '، '
  const seen = new Set()
  const out = []
  for (const raw of parts) {
    const t = (raw == null ? '' : String(raw)).trim()
    if (!t) continue
    const key = t.toLocaleLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(t)
  }
  return out.join(sep)
}

// يبني رابط الطلب ويُنفّذه، ويُرجع الحقول الخام (محلة/مدينة، تقسيم فرعي، دولة) منفصلة بلا دمج -
// يشترك فيه reverseGeocode (يدمج الحقول الثلاثة في نص واحد) وreverseGeocodeParts (يُبقيها منفصلة،
// مفيد حين نريد حقلا بعينه فقط - التقسيم الفرعي تحديدا لإثراء مطابقة قاعدة مدننا، راجع app.js).
async function fetchParts (latDeg, lonDeg, lang) {
  const localityLanguage = lang === 'fr' ? 'fr' : 'ar'
  const url = `${ENDPOINT}?latitude=${encodeURIComponent(latDeg)}&longitude=${encodeURIComponent(lonDeg)}` +
    `&localityLanguage=${encodeURIComponent(localityLanguage)}`

  const hasAbort = typeof AbortController !== 'undefined'
  const controller = hasAbort ? new AbortController() : null
  const timeoutId = hasAbort ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null
  try {
    const res = await fetch(url, controller ? { signal: controller.signal } : {})
    if (!res.ok) return null
    const data = await res.json()
    const clean = (v) => { const t = (v == null ? '' : String(v)).trim(); return t || null }
    return { locality: clean(data.locality || data.city), subdivision: clean(data.principalSubdivision), country: clean(data.countryName) }
  } catch (e) {
    return null // فشل صامت متعمَّد (لا اتصال، انتهاء مهلة، حظر من المتصفح...) - راجع التعليق أعلى الملف
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}

/**
 * يحاول تحديد اسم المكان (محلة/مدينة، تقسيم فرعي، دولة) للإحداثيات المعطاة، بلغة عرض مفضَّلة
 * (قد لا تُترجَم أسماء الأماكن نفسها دائما - معظم خدمات الترميز العكسي تُبقي العَلَم كما هو).
 * يُرجع Promise تؤول إلى نص جاهز للعرض (الحقول الثلاثة مدموجة)، أو null إن تعذّر الحصول على اسم
 * مفيد لأي سبب.
 */
export async function reverseGeocode (latDeg, lonDeg, lang) {
  const parts = await fetchParts(latDeg, lonDeg, lang)
  if (!parts) return null
  const name = joinPlaceParts([parts.locality, parts.subdivision, parts.country], lang)
  return name || null
}

/**
 * كـreverseGeocode تماما لكن يُبقي الحقول الثلاثة منفصلة بدل دمجها في نص واحد - مفيد حين يُراد حقل
 * بعينه فقط (التقسيم الفرعي: إقليم/ولاية عادة - نطاق واسع يصعب أن تُخطئه حتى إحداثيات غير دقيقة جدا،
 * بخلاف اسم محلة بعينها). يُرجع Promise تؤول إلى {locality, subdivision, country} (كل حقل نص أو
 * null إن غاب) أو null كليا إن تعذّر الطلب بالكامل.
 */
export async function reverseGeocodeParts (latDeg, lonDeg, lang) {
  return fetchParts(latDeg, lonDeg, lang)
}

export default { reverseGeocode, reverseGeocodeParts }
