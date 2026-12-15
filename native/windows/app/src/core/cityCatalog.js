/**
 * src/core/cityCatalog.js
 * قاعدة بيانات "مدن العالم" (٢٠٦٨ مدينة) لوضع "اختيار مدينة" في إعدادات الموقع الجغرافي -
 * تحميل كسول (fetch عند أول استعمال فعلي فقط، لا عند إقلاع التطبيق، ويُخزَّن ناتجها لاستعمال
 * لاحق بلا إعادة تحميل) وبحث بسيط بالاسم أو بالرقم الكامل في الجدول. المصدر الأصلي: مشروع
 * فيجوال بيسك أرسله المستخدم (جدول "مدن العالم" في Form2.vb)، استُخرج واستُحقِّق يدويا قبل
 * التحويل إلى src/data/worldCities.json (راجع تقرير الاستخراج في محادثة التطوير لتفاصيل الفحص).
 *
 * شكل كل سجل: {number, continent, country, city, lat, lon, utcOffsetHours}
 * - number: رقم المدينة في الجدول (١ أساسها) كما يظهر ترتيب إدخالها في المصدر الأصلي - هو ما
 *   يقصده المستخدم بـ"رقمها في الجدول"، وهو فريد لكل مدينة (لا تكرار).
 * - continent: بالعربية كما وردت في المصدر الأصلي حرفيا.
 * - country: بالأحرف اللاتينية غالبا بأحرف كبيرة (كما وردت في المصدر) - استثناءات قليلة جدا
 *   (أقل من ١٪ من الصفوف) وردت بالفرنسية أو بالعربية في المصدر الأصلي نفسه.
 * - city: اسم المدينة بالأحرف اللاتينية كما ورد في المصدر (لا توجد أسماء عربية للمدن في هذه القاعدة).
 * - lat/lon: درجات عشرية (شمال/شرق موجب).
 * - utcOffsetHours: إزاحة التوقيت عن UTC بالساعات كما وردت في المصدر الأصلي (قد تكون كسرية:
 *   ٣٫٥ أو ٥٫٥ فقط - بعض الدول ذات الإزاحات الكسرية الأخرى عالميا مسجَّلة هنا بأقرب عدد صحيح،
 *   قصور في المصدر الأصلي نفسه لا خطأ من هذا الاستخراج).
 */

const DATA_URL = new URL('../data/worldCities.json', import.meta.url)

let citiesPromise = null

/** يُحمِّل قائمة المدن (مرة واحدة فقط - الاستدعاءات التالية تُرجع نفس الوعد المحفوظ) */
export function loadCities () {
  if (!citiesPromise) {
    citiesPromise = fetch(DATA_URL)
      .then((res) => {
        if (!res.ok) throw new Error('تعذّر تحميل قاعدة مدن العالم: ' + res.status)
        return res.json()
      })
      .catch((e) => {
        citiesPromise = null // نسمح بإعادة محاولة لاحقة (مثلا بعد عودة الاتصال) بدل تجميد الفشل إلى الأبد
        throw e
      })
  }
  return citiesPromise
}

function byNumber (cities, n) {
  return cities.find((c) => c.number === n) || null
}

const EARTH_RADIUS_KM = 6371

function toRad (deg) {
  return (deg * Math.PI) / 180
}

/** المسافة بالكيلومترات بين نقطتين (صيغة Haversine) - تُهمل الارتفاع، كافية جدا لمطابقة مدينة. */
function haversineKm (lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/**
 * يبحث عن أقرب مدينة في cities إلى إحداثيات (latDeg, lonDeg) معطاة - يُستعمل لمطابقة إحداثيات
 * "تحديد الموقع تلقائيا" مع قاعدة بياناتنا نفسها (بدل أو قبل اللجوء لخدمة ترميز عكسي خارجية)،
 * فإن كانت إحداثيات المستخدم قريبة جدا من مدينة نعرفها فعلا، نعرض اسمها هي مباشرة بثقة تامة -
 * بطلب صريح من المستخدم بعد ملاحظته أن قريته نفسها موجودة أصلا في الجدول. راجع app.js:
 * applyDetectedPosition لحدّ المسافة المعتمَد ولماذا (CATALOG_MATCH_MAX_KM).
 * يُرجع {city, distanceKm} لأقرب سجل (مهما بعدت المسافة) أو null إن كانت cities فارغة - تحديد
 * "قريب بما يكفي" من عدمه متروك كليا للمستدعي عبر مقارنة distanceKm بحدّه الخاص.
 */
export function findNearestCity (cities, latDeg, lonDeg) {
  if (!Array.isArray(cities) || cities.length === 0) return null
  let best = null
  let bestDist = Infinity
  for (const c of cities) {
    const d = haversineKm(latDeg, lonDeg, c.lat, c.lon)
    if (d < bestDist) {
      bestDist = d
      best = c
    }
  }
  return best ? { city: best, distanceKm: bestDist } : null
}

/**
 * يبحث في cities عن rawQuery: إن كانت كلها أرقاما (بعد إزالة الفراغات) تُعامَل رقما صريحا لمدينة
 * واحدة بعينها (مطابقة تامة لرقمها في الجدول، ١ إلى ٢٠٦٨) - وإلا تُعامَل جزءا من اسم مدينة، فنرجّح
 * تطابق اسم المدينة نفسها (تاما، ثم بداية الاسم، ثم احتواء في أي موضع منه) قبل اللجوء لمطابقة اسم
 * البلد (فقط إن لم تُطابق اسمَ أي مدينة إطلاقا) - حتى تظهر مثلا "لندن" (المدينة) قبل أي مدينة أخرى
 * تقع في بلد يحتوي اسمه نفس الحروف المكتوبة. يبقى ترتيب الجدول الأصلي داخل كل مرتبة (فرز مستقر).
 * limit يحدّ عدد النتائج المُرجَعة (لا داعي لعرض كل مطابقة محتملة من آلاف الصفوف في واجهة واحدة).
 */
export function searchCities (cities, rawQuery, limit = 40) {
  const query = String(rawQuery == null ? '' : rawQuery).trim()
  if (!query) return []
  if (/^\d+$/.test(query)) {
    const hit = byNumber(cities, Number(query))
    return hit ? [hit] : []
  }
  const q = query.toLocaleLowerCase()
  const ranked = []
  for (const c of cities) {
    const cityLower = String(c.city || '').toLocaleLowerCase()
    const countryLower = String(c.country || '').toLocaleLowerCase()
    let rank = -1
    if (cityLower === q) rank = 0
    else if (cityLower.startsWith(q)) rank = 1
    else if (cityLower.includes(q)) rank = 2
    else if (countryLower.includes(q)) rank = 3
    if (rank !== -1) ranked.push({ rank, c })
  }
  ranked.sort((a, b) => a.rank - b.rank) // فرز مستقر (Array#sort القياسي) فيبقى ترتيب الجدول الأصلي داخل كل مرتبة
  return ranked.slice(0, limit).map((r) => r.c)
}

export default { loadCities, searchCities, findNearestCity }
