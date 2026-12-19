/**
 * src/ui/render.js
 * دوال عرض خالصة: تملأ عناصر DOM من نتيجة engine.computeAll()، بلا أي حالة أو منطق تطبيق
 * خاص بها (الحالة والأحداث في app.js). تأخذ كل دوال العرض لغة العرض lang ('ar'|'fr') لاختيار
 * النصوص والأسماء المناسبة من i18n.js ومن حقول *Arabic/*French التي يُرجعها المحرك.
 */
import format from '../core/format.js'
import i18n from '../core/i18n.js'

function setText (root, selector, text) {
  const el = root.querySelector(selector)
  if (el) el.textContent = text
}

function setByDataF (root, key, text, { rtl = false } = {}) {
  const el = root.querySelector(`[data-f="${key}"]`)
  if (!el) return
  el.textContent = text
  el.classList.toggle('rtl-value', rtl)
}

function pad2 (n) { return String(n).padStart(2, '0') }

function fmtClockOrDash (date, localPartsFn) {
  if (!date) return '—'
  const p = localPartsFn(date)
  return `${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}`
}

function fmtDateAndClock (date, localPartsFn) {
  if (!date) return '—'
  const p = localPartsFn(date)
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)} ${pad2(p.hour)}:${pad2(p.minute)}`
}

/** كـfmtDateAndClock، لكن بطلب المستخدم صريحا لكل حقول "لحظة الاقتران" (في تبويب تحري الهلال
 * وتبويب بيانات القمر معا): تُضاف قبل التاريخ اسمُ يوم الأسبوع (بمبدأ الاستطلاع نفسه: كل تاريخ
 * يُذكر معه اسم يومه)، وتُضاف للوقت الثواني أيضا (بمبدأ "ثواني القراءة الصوتية" نفسه - دقة اللحظة
 * الفلكية الدقيقة أهم من دقة "الآن" التقريبية). دالة مستقلة لا تعديل في fmtDateAndClock نفسها،
 * المستمرة في الاستعمال لبقية حقول الوقت التي لا تمثّل "لحظة" فلكية بعينها (كالمطلع/الغروب
 * التقريبيين لكل يوم). */
function fmtDateAndClockWithWeekday (date, localPartsFn, lang) {
  if (!date) return '—'
  const p = localPartsFn(date)
  const weekdayIdx = format.weekdayIndexFromYMD(p.year, p.month, p.day)
  return `${format.weekdayName(weekdayIdx, lang)} ${p.year}-${pad2(p.month)}-${pad2(p.day)} ${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}`
}

/** كـfmtClockOrDash، لكن يُرجع نص رسالة (مثلا "لم يقع اليوم عند موقعكم") بدل شَرطة عند غياب القيمة -
 * تُستعمل للأوقات التي قد لا تقع فعلا في بعض الأيام (أوقات القبلة/الأوقات الشرعية الإضافية) حيث
 * الشرطة المجردة لا تُفسَّر بسهولة، بخلاف غياب عابر لحظي كأوقات الصلاة الاعتيادية. */
function fmtClockOrMsg (date, localPartsFn, fallbackMsg) {
  return date ? fmtClockOrDash(date, localPartsFn) : fallbackMsg
}

const UTC_PARTS_FN = (d) => ({
  year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(),
  hour: d.getUTCHours(), minute: d.getUTCMinutes(), second: d.getUTCSeconds()
})

export function renderHeader (root, r, lang = 'ar') {
  setText(root, '#clockNow', `${pad2(r.time.local.hour)}:${pad2(r.time.local.minute)}:${pad2(r.time.local.second)}`)
  setText(root, '#weekdayNow', lang === 'fr' ? r.time.local.weekdayNameFrench : r.time.local.weekdayNameArabic)
  const hijriMonth = lang === 'fr' ? r.time.hijri.monthNameFrench : r.time.hijri.monthNameArabic
  const gregMonth = lang === 'fr' ? r.time.gregorian.monthNameFrench : r.time.gregorian.monthNameArabic
  // تنبيه مقتضب (نادر الظهور فعليا) حين يُطلَب تقويم أم القرى لتاريخ خارج مداه المدعوم (١٣١٨-١٥٠٠هـ
  // / ١٩٠٠-٢٠٧٧م تقريبا) فيرتد العرض تلقائيا للتقويم الجدولي بدل تعطّل العرض - انظر hijri.js
  const fallbackNote = r.time.hijri.outOfRangeFallback
    ? (lang === 'fr' ? ' (hors plage Umm al-Qura — calendrier koweïtien)' : ' (خارج مدى أم القرى - عُرض التقويم الكويتي)')
    : ''
  if (lang === 'fr') {
    setText(root, '#hijriNow', `Hégire : ${r.time.hijri.day} ${hijriMonth} ${r.time.hijri.year}${fallbackNote}`)
    setText(root, '#gregorianNow', `Grégorien : ${r.time.gregorian.day} ${gregMonth} ${r.time.gregorian.year}`)
  } else {
    setText(root, '#hijriNow', `هجري: ${r.time.hijri.day} ${hijriMonth} ${r.time.hijri.year} هـ${fallbackNote}`)
    setText(root, '#gregorianNow', `ميلادي: ${r.time.gregorian.day} ${gregMonth} ${r.time.gregorian.year} م`)
  }
}

/**
 * تبويب "الموقع" الجديد (بطلب المستخدم صراحة، بلاغ 2026-12-08): عرض دائم في تبويب مستقل لاسم
 * الموقع الحالي وإحداثياته وفرق توقيته - نفس البيانات المذكورة أصلا في مقدمة القراءة الصوتية
 * (reader.buildLocationIntroArabic/French)، لكن معروضة هنا بصريا وبشكل دائم (لا يحتاج تشغيل
 * القراءة لرؤيتها، ويبقى ظاهرا طالما التبويب مفتوحا). خط العرض وخط الطول بصيغة درجة-دقيقة-ثانية
 * (كبقية الزوايا في هذا الملف) مع حرف الجهة (ش/ج أو شرق/غرب) بدل إشارة ±، أوضح لإحداثية جغرافية.
 * placeName وutcOffsetText بيانات حالة التطبيق (اسم المكان، وصيغة فرق التوقيت المعروضة أصلا في
 * ملخص الترويسة #locationSummary) لا يعرفهما محرك الحساب r، فتُمرَّران من app.js صراحة (كـ
 * placeName في buildNarrationScript تماما) حفاظا على نقاء دوال هذا الملف من أي حالة تطبيق خاصة.
 */
export function renderLocation (root, r, placeName, utcOffsetText, lang = 'ar') {
  const loc = r.location
  const isAr = lang !== 'fr'
  const northLetter = i18n.t('compass.north', lang)
  const southLetter = i18n.t('compass.south', lang)
  const eastLetter = i18n.t('compass.east', lang)
  const westLetter = i18n.t('compass.west', lang)
  const latText = `${format.formatDMS(Math.abs(loc.latDeg))} ${loc.latDeg >= 0 ? northLetter : southLetter}`
  const lonText = `${format.formatDMS(Math.abs(loc.lonEastDeg))} ${loc.lonEastDeg >= 0 ? eastLetter : westLetter}`
  setByDataF(root, 'location.name', placeName || i18n.t('location.nameNotSet', lang), { rtl: !placeName && isAr })
  setByDataF(root, 'location.lat', latText)
  setByDataF(root, 'location.lon', lonText)
  setByDataF(root, 'location.utcOffset', utcOffsetText || '—')
}

// ترتيب موحَّد واحد للمواقيت الشرعية العشرة (الستة الأصلية + الأربعة الإضافية)، بالترتيب
// الزمني المتسلسل الذي طلب المستخدم اعتماده: الثلث الأخير، الفجر، الإسفار الأعلى، الشروق،
// حل النافلة، الزوال (الظهر)، العصر، نهاية المختار للعصر، المغرب، العشاء. data-k هنا هو مفتاح
// بطاقة العرض (prayer-card)؛ field هو اسم الحقل المقابل في r.prayerTimes؛ extra=true للأربعة
// التي قد لا تقع أصلا بعض الأيام (فتحتاج رسالة بديلة لا شَرطة مجردة - كـprayer.extra سابقا).
const PRAYER_ORDER = [
  { k: 'lastThird', field: 'lastThirdOfNightStart', extra: true },
  { k: 'fajr', field: 'fajr', extra: false },
  { k: 'isfarAla', field: 'isfarAlaStart', extra: true },
  { k: 'sunrise', field: 'sunrise', extra: false },
  { k: 'nafl', field: 'naflTime', extra: true },
  { k: 'dhuhr', field: 'dhuhr', extra: false },
  { k: 'asr', field: 'asr', extra: false },
  { k: 'asrMukhtarEnd', field: 'asrMukhtarEnd', extra: true },
  { k: 'maghrib', field: 'maghrib', extra: false },
  { k: 'isha', field: 'isha', extra: false }
]

export function renderPrayerTimes (root, r, localPartsFn, lang = 'ar') {
  const p = r.prayerTimes
  const isAr = lang !== 'fr'
  const fallback = i18n.t('prayer.extraNotTodayFallback', lang)
  for (const { k, field, extra } of PRAYER_ORDER) {
    const card = root.querySelector(`.prayer-card[data-k="${k}"]`)
    if (!card) continue
    const val = p[field]
    const el = card.querySelector('.ptime')
    if (extra) {
      el.textContent = fmtClockOrMsg(val, localPartsFn, fallback)
      el.classList.toggle('rtl-value', !val && isAr)
    } else {
      el.textContent = fmtClockOrDash(val, localPartsFn)
      el.classList.remove('rtl-value')
    }
  }
  const now = r.time.utcDate.getTime()
  let currentKey = null
  for (const { k, field } of PRAYER_ORDER) {
    const d = p[field]
    if (d && d.getTime() <= now) currentKey = k
  }
  for (const { k } of PRAYER_ORDER) {
    const card = root.querySelector(`.prayer-card[data-k="${k}"]`)
    if (card) card.classList.toggle('current', k === currentKey)
  }
}

export function renderSun (root, r, localPartsFn, lang = 'ar') {
  const s = r.sun
  const auSuffix = i18n.t('sun.auSuffix', lang)
  const cmSuffix = i18n.t('sun.cmSuffix', lang)
  setByDataF(root, 'sun.ecl.lon', format.formatDMS(s.ecliptic.longitudeDeg))
  setByDataF(root, 'sun.ecl.dist', s.ecliptic.distanceAU.toFixed(6) + auSuffix)
  // المطلع المستقيم والزاوية الساعية يُعبَّر عنهما فلكيا بالساعات-دقائق-ثواني (0-24سا) لا
  // بالدرجات، لأنهما أصلا قياس زمني (مطابقة توقيت عبور خط الزوال) - بخلاف الميل والارتفاع
  // والسمت فهي زوايا حقيقية تبقى بالدرجات. انظر أيضا moon.eq.ra/moon.hz.ha بالأسفل لنفس السبب.
  setByDataF(root, 'sun.eq.ra', format.formatHMS(format.normalizeDeg360(s.equatorial.rightAscensionDeg) / 15))
  setByDataF(root, 'sun.eq.dec', format.formatDMS(s.equatorial.declinationDeg, { showPlus: true }))
  setByDataF(root, 'sun.hz.alt', format.formatDMS(s.horizontal.altitudeDeg, { showPlus: true }))
  setByDataF(root, 'sun.hz.az', format.formatDMS(s.horizontal.azimuthDeg))
  // الزاوية الساعية مُخزَّنة موقَّعة (±١٨٠°) داخليا لأن الإشارة ضرورية لحساب الشروق/العبور/الغروب
  // (انظر riseSetUtil.findDayCrossings) - لكن للعرض وحده نُطبِّعها إلى ٠-٣٦٠° (كما فعلنا للمطلع
  // المستقيم أعلاه تماما، ونظير اصطلاح SkyMap وغيره من تطبيقات الفلك) فتُعرض كساعة نجمية-الطابع
  // دوما موجبة (٠-٢٤سا) بدل سالبة قبل الزوال، بطلب المستخدم صراحة (بلاغ 2026-12-06).
  setByDataF(root, 'sun.hz.ha', format.formatHMS(format.normalizeDeg360(s.horizontal.hourAngleDeg) / 15))
  setByDataF(root, 'sun.rts.rise', fmtClockOrDash(s.riseTransitSet.riseDate, localPartsFn))
  setByDataF(root, 'sun.rts.transit', fmtClockOrDash(s.riseTransitSet.transitDate, localPartsFn))
  setByDataF(root, 'sun.rts.set', fmtClockOrDash(s.riseTransitSet.setDate, localPartsFn))
  setText(root, '#sunShadowGroupTitle', i18n.t('sun.shadowGroupTitle', lang, { gnomon: s.gnomonCm }))
  const isAr = lang !== 'fr'
  const mSuffix = i18n.t('sun.mSuffix', lang)
  // طول الظل نفسه (بخلاف ارتفاع عود الظل الثابت أعلاه) قد يكبر كثيرا قرب الشروق/الغروب، فيتحوّل
  // تلقائيا من سم إلى م فوق ١٠٠سم (بطلب المستخدم صراحة) - راجع format.formatShadowLengthValue،
  // المُستعملة بنفس المنطق والحدّ تماما في القراءة الصوتية (reader.js) فلا يتعارض معها.
  const fmtShadow = (cm) => {
    const { value, unit } = format.formatShadowLengthValue(cm)
    return unit === 'm' ? value.toFixed(2) + mSuffix : value.toFixed(1) + cmSuffix
  }
  setByDataF(root, 'sun.shadowZawal', s.shadowAtZawalCm != null ? fmtShadow(s.shadowAtZawalCm) : '—', { rtl: isAr })
  setByDataF(root, 'sun.shadowNow', s.shadowNowCm != null ? fmtShadow(s.shadowNowCm) : i18n.t('sun.shadowNowFallback', lang), { rtl: isAr })
  // سمت الظل: قيمة زاوية بصيغة DMS (كسمت الشمس sun.hz.az أعلاه، بلا rtl) حين يوجد ظل، أو نفس
  // نص "الشمس تحت الأفق" (نص عربي/فرنسي صرف، يحتاج rtl في العربية كـsun.shadowNow) حين لا يوجد.
  setByDataF(root, 'sun.shadowAzimuthNow',
    s.shadowAzimuthNowDeg != null ? format.formatDMS(s.shadowAzimuthNowDeg) : i18n.t('sun.shadowNowFallback', lang),
    { rtl: s.shadowAzimuthNowDeg == null && isAr })
  // مثلث الظل والقبلة (طلب المستخدم 2026-12-09، عن مشروع "الهادي الناطق" المرفق): ثلاثة أعمدة
  // جديدة مباشرة بعد سمت الظل الآن أعلاه - انظر الشرح الكامل في qibla.js:shadowQiblaTriangle.
  // null (لا ظل أصلا) حين s.shadowQibla نفسها null - بنفس شرط/نص sun.shadowNow أعلاه تماما.
  // (حُذف هنا عمود رابع "سمت القبلة" كان مكرَّرا - بطلب المستخدم 2026-12-09 - لوجوده أصلا في
  // تبويب القبلة؛ القيمة نفسها r.qibla.azimuthDeg تبقى بلا تغيير هناك).
  // بلاغ 2026-12-12: عمود المسافة كان "٧٩.٥سم جنوبا" بلا تسمية صريحة لِما يقع "جنوبا" فعلا -
  // فقارنّاه بمشروع "الهادي الناطق" الذي يسمي صراحة هل الواقع جنوبي/شمالي الظل هو "نقطة القبلة"
  // نفسها (standingMode='qibla') أم "نقطة نظيرها" (standingMode='nadir') - فرق معنوي حقيقي، لا
  // لفظي فقط، لأن تلك النقطة تختلف عن رأس الظل بمقدار الساق (legCm) نفسه. القالبان الجديدان أدناه
  // (sun.shadowQiblaDistanceOnQibla/OnNadir) يستعملان هذه التسمية صراحة (راجع تعليق i18n.js).
  {
    const sq = s.shadowQibla
    const noShadowText = i18n.t('sun.shadowNowFallback', lang)
    setByDataF(root, 'sun.shadowQiblaLeg', sq != null ? fmtShadow(sq.legCm) : noShadowText, { rtl: isAr })
    setByDataF(root, 'sun.shadowQiblaDistance',
      sq != null
        ? (sq.directionSign != null
            ? i18n.t(sq.standingMode === 'qibla' ? 'sun.shadowQiblaDistanceOnQibla' : 'sun.shadowQiblaDistanceOnNadir', lang, {
                dir: i18n.t(sq.directionSign === 'north' ? 'sun.shadowQiblaNorth' : 'sun.shadowQiblaSouth', lang),
                dist: fmtShadow(sq.legCm)
              })
            : i18n.t('sun.shadowQiblaOnTarget', lang))
        : noShadowText,
      { rtl: isAr })
    setByDataF(root, 'sun.shadowQiblaStand',
      sq != null ? i18n.t(sq.standingMode === 'qibla' ? 'sun.shadowQiblaStandOnQibla' : 'sun.shadowQiblaStandOnNadir', lang) : noShadowText,
      { rtl: isAr })
  }
  setByDataF(root, 'sun.dayLen', format.formatHMS(s.dayLengthHours, { showSeconds: false }))
  setByDataF(root, 'sun.nightLen', format.formatHMS(s.nightLengthHours, { showSeconds: false }))
  // الترتيب المطلوب: الدرجة في البرج قبل اسم البرج، ثم الدرجة في المنزلة قبل اسم المنزلة (برجها
  // الحقيقي/التحقيقي - انظر ayanamsaDeg في zodiac.js وموضع استعمالها في engine.js)
  setByDataF(root, 'sun.zodiacDeg', format.formatDMS(s.zodiac.degreeInSign))
  setByDataF(root, 'sun.zodiacSign', isAr ? s.zodiac.nameArabic : s.zodiac.nameFrench, { rtl: isAr })
  setByDataF(root, 'sun.manzilDeg', format.formatDMS(s.manzil.degreeInManzil))
  setByDataF(root, 'sun.manzil', isAr ? s.manzil.nameArabic : s.manzil.nameFrench, { rtl: isAr })
}

export function renderMoon (root, r, localPartsFn, lang = 'ar') {
  const m = r.moon
  const isAr = lang !== 'fr'
  const daySuffix = i18n.t('moon.daySuffix', lang)
  const kmSuffix = i18n.t('moon.kmSuffix', lang)
  // لاحقة توضّح الإطار الفعلي المعروض حاليا (جيومركزي/طوبوغرافي - راجع settings.moonFrame* في
  // i18n.js وmoonCoordFrame في app.js/engine.js) على عناوين الأقسام الثلاثة المتأثرة بالخيار
  // فقط (البروجي، البرج والمنزلة، الاستوائي). الأفقي (الارتفاع/السمت) يبقى طوبوغرافيا دوما
  // بداهة (محسوب أصلا من موقع الراصد) فلا تُضاف له هذه اللاحقة ولا يحمل id يستهدفها.
  const frameSuffix = i18n.t(
    m.coordFrame === 'topocentric' ? 'moon.frameTopocentricSuffix' : 'moon.frameGeocentricSuffix',
    lang
  )
  setText(root, '#moonEclHeading', i18n.t('moon.eclGroupTitle', lang) + frameSuffix)
  setText(root, '#moonZodiacHeading', i18n.t('common.zodiacGroupTitle', lang) + frameSuffix)
  setText(root, '#moonEqHeading', i18n.t('common.eqGroupTitle', lang) + frameSuffix)
  setByDataF(root, 'moon.ecl.lon', format.formatDMS(m.ecliptic.longitudeDeg))
  setByDataF(root, 'moon.ecl.lat', format.formatDMS(m.ecliptic.latitudeDeg, { showPlus: true }))
  setByDataF(root, 'moon.eq.ra', format.formatHMS(format.normalizeDeg360(m.equatorial.rightAscensionDeg) / 15))
  setByDataF(root, 'moon.eq.dec', format.formatDMS(m.equatorial.declinationDeg, { showPlus: true }))
  setByDataF(root, 'moon.hz.alt', format.formatDMS(m.horizontal.altitudeDeg, { showPlus: true }))
  setByDataF(root, 'moon.hz.az', format.formatDMS(m.horizontal.azimuthDeg))
  // نفس تطبيع الزاوية الساعية إلى ٠-٣٦٠° للعرض فقط (لا تُغيَّر القيمة الموقَّعة الداخلية) - انظر
  // التعليق المفصَّل على sun.hz.ha أعلاه لنفس السبب والمصدر (بلاغ المستخدم 2026-12-06).
  setByDataF(root, 'moon.hz.ha', format.formatHMS(format.normalizeDeg360(m.horizontal.hourAngleDeg) / 15))
  setByDataF(root, 'moon.rts.rise', fmtClockOrDash(m.riseTransitSet.riseDate, localPartsFn))
  setByDataF(root, 'moon.rts.transit', fmtClockOrDash(m.riseTransitSet.transitDate, localPartsFn))
  setByDataF(root, 'moon.rts.set', fmtClockOrDash(m.riseTransitSet.setDate, localPartsFn))
  setByDataF(root, 'moon.elong', format.formatDMS(m.elongationDeg))
  setByDataF(root, 'moon.age', m.ageDays.toFixed(2) + daySuffix, { rtl: isAr })
  setByDataF(root, 'moon.dist', Math.round(m.distanceKm).toLocaleString('en-US') + kmSuffix, { rtl: isAr })
  setByDataF(root, 'moon.parallax', m.parallaxArcmin.toFixed(2) + '′')
  setByDataF(root, 'moon.semiDiameter', m.semiDiameterArcmin.toFixed(2) + '′')
  setByDataF(root, 'moon.phase', isAr ? m.phaseNameArabic : m.phaseNameFrench, { rtl: isAr })
  setByDataF(root, 'moon.illum', (m.illuminatedFraction * 100).toFixed(1) + '%')
  setByDataF(root, 'moon.nextNewUtc', fmtDateAndClockWithWeekday(m.nextNewMoon.utcDate, UTC_PARTS_FN, lang), { rtl: isAr })
  setByDataF(root, 'moon.nextNewLocal', fmtDateAndClockWithWeekday(m.nextNewMoon.utcDate, localPartsFn, lang), { rtl: isAr })
  setByDataF(root, 'moon.zodiacDeg', format.formatDMS(m.zodiac.degreeInSign))
  setByDataF(root, 'moon.zodiacSign', isAr ? m.zodiac.nameArabic : m.zodiac.nameFrench, { rtl: isAr })
  setByDataF(root, 'moon.manzilDeg', format.formatDMS(m.manzil.degreeInManzil))
  setByDataF(root, 'moon.manzil', isAr ? m.manzil.nameArabic : m.manzil.nameFrench, { rtl: isAr })
}

export function renderSidereal (root, r) {
  setByDataF(root, 'sid.gst0', format.formatHMS(r.sidereal.gst0Hours))
  setByDataF(root, 'sid.gst', format.formatHMS(r.sidereal.gstHours))
  setByDataF(root, 'sid.lst', format.formatHMS(r.sidereal.lstHours))
}

// ------------------------- تحري الهلال (معيارا يالوب وعودة) -------------------------
// بخلاف بقية دوال العرض أعلاه، لا تُستدعى من renderAll/tick (المسح أثقل حسابا وغير متعلق
// بتبويب "الآن" المستمر) - يستدعيها app.js مباشرة عند فتح تبويب "تحري الهلال" أو الضغط على
// زر التحديث فيه (انظر computeAndRenderCrescent في app.js). عدد الأيام متغيّر (من يوم إلى
// نحو عشرة أيام، من يوم الاقتران إلى يوم الرؤية فقط) فلا يصلح لها قالب HTML ثابت كبقية
// التبويبات - تُبنى بطاقات الأيام ديناميكيا هنا.

function kvRow (label, value, rtl = false) {
  return `<div class="kv"><span>${label}</span><b${rtl ? ' class="rtl-value"' : ''}>${value}</b></div>`
}

/** بطاقة يوم واحد من المسح - نص HTML كامل (لا عناصر DOM بحقول data-f ثابتة كبقية التبويبات،
 * لتغيّر عدد الأيام من مسح لآخر) */
function crescentDayCardHtml (day, idx, survey, localPartsFn, lang) {
  const isAr = lang !== 'fr'
  const g = day.gregorian
  const weekdayIdx = format.weekdayIndexFromYMD(g.year, g.month, g.day)
  const dateStr = `${format.weekdayName(weekdayIdx, lang)} ${g.day} ${format.gregorianMonthName(g.month, lang)} ${g.year}`

  let badges = ''
  if (idx === 0) badges += `<span class="crescent-badge">${i18n.t('crescent.badgeConjunctionDay', lang)}</span>`
  if (idx === survey.sightingDayIndex) badges += `<span class="crescent-badge badge-sighting">${i18n.t('crescent.badgeSightingDay', lang)}</span>`

  let body
  if (day.status === 'noSunset') {
    body = `<p class="hint">${i18n.t('crescent.statusNoSunset', lang)}</p>`
  } else {
    const s = day.snapshots.sunset
    const s5 = day.snapshots.sunMinus5
    body = ''
    body += `<div class="crescent-section-title">${i18n.t('crescent.atSunsetTitle', lang, { time: fmtClockOrDash(day.sunsetDate, localPartsFn) })}</div>`
    body += '<div class="crescent-kv-grid">'
    body += kvRow(i18n.t('crescent.ageLabel', lang), s.ageHours.toFixed(1) + i18n.t('crescent.hourSuffix', lang), isAr)
    body += kvRow(i18n.t('crescent.lagLabel', lang),
      s.lagMinutes != null ? s.lagMinutes.toFixed(1) + i18n.t('crescent.minuteSuffix', lang) : '—', isAr)
    body += kvRow(i18n.t('crescent.moonAltitudeLabel', lang), format.formatDMS(s.moonAltitudeDeg, { showPlus: true }))
    body += kvRow(i18n.t('crescent.elongationLabel', lang), format.formatDMS(s.elongationDeg))
    body += kvRow(i18n.t('crescent.illumLabel', lang), (s.illuminatedFraction * 100).toFixed(2) + '%')
    body += '</div>'

    if (s5) {
      body += `<div class="crescent-section-title">${i18n.t('crescent.atSun5Title', lang, { time: fmtClockOrDash(day.sun5Date, localPartsFn) })}</div>`
      body += '<div class="crescent-kv-grid">'
      body += kvRow(i18n.t('crescent.moonAltitudeLabel', lang), format.formatDMS(s5.moonAltitudeDeg, { showPlus: true }))
      body += kvRow(i18n.t('crescent.elongationLabel', lang), format.formatDMS(s5.elongationDeg))
      body += '</div>'
    }

    if (day.yallop && day.odeh && day.bestTime) {
      const yVisible = i18n.t(day.yallop.visible ? 'crescent.visibleYes' : 'crescent.visibleNo', lang)
      const oVisible = i18n.t(day.odeh.visible ? 'crescent.visibleYes' : 'crescent.visibleNo', lang)
      body += `<div class="crescent-section-title">${i18n.t('crescent.bestTimeTitle', lang, { time: fmtClockOrDash(day.bestTime, localPartsFn) })}</div>`
      body += '<div class="crescent-kv-grid">'
      body += kvRow(i18n.t('crescent.yallopLabel', lang),
        i18n.t('crescent.criterionResultTemplate', lang, { zone: day.yallop.zone, score: day.yallop.q.toFixed(3), visible: yVisible }), isAr)
      body += kvRow(i18n.t('crescent.odehLabel', lang),
        i18n.t('crescent.criterionResultTemplate', lang, { zone: day.odeh.zone, score: day.odeh.v.toFixed(2), visible: oVisible }), isAr)
      body += '</div>'
    } else {
      body += `<p class="hint">${i18n.t('crescent.noEveningWindowHint', lang)}</p>`
    }
  }

  const cardClasses = ['crescent-day']
  if (day.bothVisible) cardClasses.push('both-visible')

  return `<article class="${cardClasses.join(' ')}">
    <header class="crescent-day-head">
      <span class="crescent-day-date">${dateStr}</span>
      <span class="crescent-day-badges">${badges}</span>
    </header>
    ${body}
  </article>`
}

/** يُرسم مسح تحري الهلال الكامل (من engine.computeCrescentSurvey) - يُستدعى عند فتح التبويب
 * أو الضغط على زر التحديث، لا كل ثانية (انظر التعليق أعلى الكتلة) */
export function renderCrescentSurvey (root, survey, localPartsFn, lang = 'ar') {
  const isAr = lang !== 'fr'
  setByDataF(root, 'crescent.conjunctionLocal', fmtDateAndClockWithWeekday(survey.conjunction.utcDate, localPartsFn, lang), { rtl: isAr })

  const surveyedMonthName = format.hijriMonthName(survey.surveyedHijriMonth, lang)
  const surveyedHijriText = isAr ? `${surveyedMonthName} ${survey.surveyedHijriYear} هـ` : `${surveyedMonthName} ${survey.surveyedHijriYear}`
  setByDataF(root, 'crescent.surveyedHijriMonth', surveyedHijriText, { rtl: isAr })

  let fatihText
  if (survey.fatihDetermined) {
    const g = survey.fatihGregorian
    const fatihWeekdayIdx = format.weekdayIndexFromYMD(g.year, g.month, g.day)
    fatihText = `${format.weekdayName(fatihWeekdayIdx, lang)} ${g.day} ${format.gregorianMonthName(g.month, lang)} ${g.year}`
  } else {
    fatihText = i18n.t('crescent.fatihNotFoundText', lang)
  }
  setByDataF(root, 'crescent.fatih', fatihText, { rtl: !survey.fatihDetermined && isAr })

  let summary
  if (survey.fatihDetermined) {
    const sd = survey.days[survey.sightingDayIndex].gregorian
    const sdWeekdayIdx = format.weekdayIndexFromYMD(sd.year, sd.month, sd.day)
    const sightDateStr = `${format.weekdayName(sdWeekdayIdx, lang)} ${sd.day} ${format.gregorianMonthName(sd.month, lang)} ${sd.year}`
    summary = i18n.t('crescent.statusSummaryTemplate', lang, { sightDate: sightDateStr, fatihDate: fatihText })
  } else {
    summary = i18n.t('crescent.statusSummaryNotFound', lang)
  }
  setText(root, '#crescentStatusHint', summary)

  const container = root.querySelector('#crescentDaysContainer')
  if (container) {
    container.innerHTML = survey.days.map((day, idx) => crescentDayCardHtml(day, idx, survey, localPartsFn, lang)).join('')
  }
}

export function renderQibla (root, r, localPartsFn, lang = 'ar') {
  const q = r.qibla
  const isAr = lang !== 'fr'
  const fallback = i18n.t('qibla.notTodayFallback', lang)
  setByDataF(root, 'qibla.azimuth', format.formatDMS(q.azimuthDeg))
  setByDataF(root, 'qibla.direction', isAr ? q.directionNameArabic : q.directionNameFrench, { rtl: isAr })
  setByDataF(root, 'qibla.altitudeAtFacing',
    q.sunAltitudeAtFacingDeg != null ? format.formatDMS(q.sunAltitudeAtFacingDeg, { showPlus: true }) : fallback,
    { rtl: q.sunAltitudeAtFacingDeg == null && isAr })
  setByDataF(root, 'qibla.sunToward', fmtClockOrMsg(q.sunTowardQiblaDate, localPartsFn, fallback), { rtl: !q.sunTowardQiblaDate && isAr })
  setByDataF(root, 'qibla.shadowToward', fmtClockOrMsg(q.shadowTowardQiblaDate, localPartsFn, fallback), { rtl: !q.shadowTowardQiblaDate && isAr })
}

/**
 * تبويب "تحويل الظل": يعرض لحظتي بلوغ طول ظل مستهدف (انظر engine.computeShadowTimeForLength).
 * دالة عرض خالصة كبقية هذا الملف - لا تقرر هي صحة الإدخال، بل تأخذ شكلا واضحا مُجهَّزا سلفا
 * من app.js عبر حقل kind: 'empty' (لم يُحسَب شيء بعد - حالة فتح التبويب الأولى)، 'invalid'
 * (قيمة مُدخَلة غير صالحة - عدد غير موجب)، أو 'result' (نتيجة فعلية من المحرك، قد يكون
 * status فيها 'ok' أو غير ذلك - الطول لا يتحقق اليوم إطلاقا).
 * @param {{kind:'empty'|'invalid'|'result', result?:object}} shadowState
 */
export function renderShadowTime (root, shadowState, localPartsFn, lang = 'ar') {
  let morningText = '—'
  let eveningText = '—'
  let hintMsg = ''
  if (shadowState.kind === 'invalid') {
    hintMsg = i18n.t('shadowTime.invalidInput', lang)
  } else if (shadowState.kind === 'result') {
    const res = shadowState.result
    if (res.status === 'ok') {
      morningText = fmtClockOrDash(res.riseDate, localPartsFn)
      eveningText = fmtClockOrDash(res.setDate, localPartsFn)
    } else {
      hintMsg = i18n.t('shadowTime.notReachedToday', lang)
    }
  }
  setByDataF(root, 'shadowTime.morning', morningText)
  setByDataF(root, 'shadowTime.evening', eveningText)
  setText(root, '#shadowTimeStatusHint', hintMsg)
}

export function renderPrayerHints (root, settings, lang = 'ar') {
  const asrMethodLabel = settings.asrFactor === 2 ? i18n.t('prayer.asrHanafiShort', lang) : i18n.t('prayer.asrJumhurShort', lang)
  const ishaInfo = settings.ishaMode === 'angle'
    ? `${settings.ishaAngleDeg}${i18n.t('prayer.hintIshaAngleSuffix', lang)}`
    : settings.ishaOffsetMinutes
  setText(root, '#prayerHintText', i18n.t('prayer.hint', lang, {
    fajrAngle: settings.fajrAngleDeg + '°',
    asrMethod: asrMethodLabel,
    ishaInfo
  }))
}

/** يطبّق كل النصوص الثابتة (data-i18n) والمتغيّرة مع اللغة الحالية - يُستدعى عند الإقلاع وعند تبديل اللغة */
export function applyStaticLanguage (root, lang) {
  i18n.applyTranslations(root, lang)
}

export function renderAll (root, r, localPartsFn, lang = 'ar', locationExtras = {}) {
  renderHeader(root, r, lang)
  renderLocation(root, r, locationExtras.placeName, locationExtras.utcOffsetText, lang)
  renderPrayerTimes(root, r, localPartsFn, lang)
  renderSun(root, r, localPartsFn, lang)
  renderMoon(root, r, localPartsFn, lang)
  renderSidereal(root, r)
  renderQibla(root, r, localPartsFn, lang)
}

export default {
  renderHeader,
  renderLocation,
  renderPrayerTimes,
  renderSun,
  renderMoon,
  renderSidereal,
  renderQibla,
  renderCrescentSurvey,
  renderShadowTime,
  renderPrayerHints,
  applyStaticLanguage,
  renderAll
}
