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

/**
 * يحاول تحديد اسم المكان (محلة/مدينة، تقسيم فرعي، دولة) للإحداثيات المعطاة، بلغة عرض مفضَّلة
 * (قد لا تُترجَم أسماء الأماكن نفسها دائما - معظم خدمات الترميز العكسي تُبقي العَلَم كما هو).
 * يُرجع Promise تؤول إلى نص جاهز للعرض، أو null إن تعذّر الحصول على اسم مفيد لأي سبب.
 */
export async function reverseGeocode (latDeg, lonDeg, lang) {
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
    const name = joinPlaceParts([data.locality || data.city, data.principalSubdivision, data.countryName], lang)
    return name || null
  } catch (e) {
    return null // فشل صامت متعمَّد (لا اتصال، انتهاء مهلة، حظر من المتصفح...) - راجع التعليق أعلى الملف
  } finally {
    if (timeoutId) clearTimeout(timeoutId)
  }
}

export default { reverseGeocode }
