/**
 * src/core/qibla.js
 * اتجاه القبلة: زاوية سمتها من موقع المراقب (بالصيغة الكروية الدقيقة، لا بتقريب خط مستقيم على
 * خريطة مسطَّحة)، ولحظة/لحظتا محاذاة الشمس أو ظلها لهذا السمت خلال اليوم (إن وُجدت).
 *
 * إحداثيات الكعبة المشرَّفة: 21.4225° شمالا، 39.82617° شرقا (كما في ويكيبيديا:
 * https://ar.wikipedia.org/wiki/الكعبة ، وبالدرجات/الدقائق/الثواني: 21°25′21″ش 39°49′34″ق).
 */

import julian from './astro/src/julian.js'
import sunModule from './sun.js'
import { normalizeDeg360, normalizeDegSigned180 } from './format.js'

const D2R = Math.PI / 180
const R2D = 180 / Math.PI

export const KAABA_LAT_DEG = 21.4225
export const KAABA_LON_EAST_DEG = 39.82617

/**
 * زاوية سمت القبلة (من الشمال شرقا، ٠-٣٦٠°) من موقع عرضه latDeg وطوله lonEastDeg، بالصيغة
 * الكروية القياسية (bearing/forward azimuth على دائرة عظمى) - وهي الصيغة الصحيحة فلكيا (لا
 * صيغة الخط المستقيم على خريطة مسطَّحة، التي تُعطي زاوية خاطئة كلما بعدت المسافة).
 * الصيغة (مثلا "Aviation Formulary"، إد وليامز): θ = atan2(sinΔλ، cosφ1·tanφ2 − sinφ1·cosΔλ)
 * حيث φ1 عرض المراقب، φ2 عرض الكعبة، Δλ = (طول الكعبة شرقا − طول المراقب شرقا).
 * @param {number} latDeg - عرض المراقب (شمالا موجب)
 * @param {number} lonEastDeg - طول المراقب (شرقا موجب)
 * @returns {number} سمت القبلة بالدرجات (٠-٣٦٠، من الشمال شرقا - نفس اصطلاح سمت الشمس في التطبيق)
 */
export function qiblaAzimuthDeg (latDeg, lonEastDeg) {
  const phi1 = latDeg * D2R
  const phi2 = KAABA_LAT_DEG * D2R
  const deltaLambda = (KAABA_LON_EAST_DEG - lonEastDeg) * D2R
  const theta = Math.atan2(
    Math.sin(deltaLambda),
    Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda)
  )
  return normalizeDeg360(theta * R2D)
}

/** سمت الشمس عند لحظة UTC معيّنة - أداة داخلية لباحث لحظة المحاذاة أدناه فقط */
function sunAzimuthAtUTC (utcDate, latDeg, lonEastDeg) {
  const jdUT = julian.DateToJD(utcDate)
  const jde = julian.DateToJDE(utcDate)
  const { eq } = sunModule.sunEclipticAndEquatorial(jde)
  return sunModule.horizontalFromEquatorial(jdUT, eq, latDeg, lonEastDeg).azimuthDeg
}

/**
 * يبحث عن أول لحظة بين startDate وendDate يُساوي فيها fn(t) القيمة targetDeg (كزاوية)، بأخذ
 * عيّنات منتظمة ثم تضييق المجال بالتنصيف (bisection) حول أول عبور حقيقي للصفر يُعثر عليه.
 * يُرجع null إن لم يحدث تقاطع أصلا بين الطرفين (وارد فعلا بحسب خط العرض والفصل - زاوية السمت
 * المستهدفة قد لا تقع أصلا بين سمت الشروق وسمت الغروب ذلك اليوم).
 *
 * تنبيه فني مهم: الفرق (fn(t) - targetDeg) يُضيَّق للمجال (-180,180] عبر normalizeDegSigned180
 * لأجل تمييز "فوق/تحت الهدف"، لكن هذا التضييق نفسه يُنتج "قفزة" ظاهرية من +١٨٠° إلى -١٨٠°
 * (أو العكس) عند أي لحظة يكون فيها fn(t) مساويا للنظير المضاد لـtargetDeg (أي targetDeg+١٨٠°)
 * - وهذه قفزة اصطناعية سببها التضييق نفسه، لا عبورا حقيقيا للصفر. لتمييز العبور الحقيقي عن
 * هذه القفزة الاصطناعية: العبور الحقيقي بين عيّنتين متتاليتين قريبتين زمنيا يُغيّر الفرق بمقدار
 * صغير (إذ fn شبه رتيبة بين العيّنات)، بينما القفزة الاصطناعية تُغيّره بمقدار كبير جدا (قرب
 * ٣٦٠°) - فنتحقق أن |prevDiff-diff| صغيرة (أقل من ١٨٠°) قبل اعتباره عبورا حقيقيا، في كل من
 * حلقة أخذ العيّنات وحلقة التنصيف كلتيهما.
 * ملاحظة أخرى: يفترض أن fn شبه رتيبة (تتزايد أو تتناقص باستمرار) بين الطرفين - صحيح عمليا لسمت
 * الشمس خلال النهار في كل خطوط العرض المسكونة (خارج الدائرتين القطبيتين)، فلا داعٍ لمعالجة
 * أكثر من عبور حقيقي واحد محتمل هنا.
 */
function findCrossing (startDate, endDate, fn, targetDeg, samples = 360) {
  const t0 = startDate.getTime()
  const totalMs = endDate.getTime() - t0
  if (!(totalMs > 0)) return null

  const isRealCrossing = (dLo, dHi) =>
    ((dLo < 0 && dHi > 0) || (dLo > 0 && dHi < 0)) && Math.abs(dLo - dHi) < 180

  let prevT = t0
  let prevDiff = normalizeDegSigned180(fn(new Date(prevT)) - targetDeg)
  if (prevDiff === 0) return new Date(prevT)

  for (let i = 1; i <= samples; i++) {
    const t = t0 + (totalMs * i) / samples
    const diff = normalizeDegSigned180(fn(new Date(t)) - targetDeg)
    if (diff === 0) return new Date(t)
    if (isRealCrossing(prevDiff, diff)) {
      let lo = prevT; let hi = t; let diffLo = prevDiff
      for (let iter = 0; iter < 40; iter++) {
        const mid = (lo + hi) / 2
        const diffMid = normalizeDegSigned180(fn(new Date(mid)) - targetDeg)
        if (isRealCrossing(diffLo, diffMid)) { hi = mid } else { lo = mid; diffLo = diffMid }
      }
      return new Date((lo + hi) / 2)
    }
    prevT = t; prevDiff = diff
  }
  return null // لا تقاطع لهذا السمت المستهدَف خلال هذا المجال اليوم
}

/**
 * لحظتا محاذاة الشمس أو ظلها لسمت القبلة خلال اليوم (إن حدثت إحداهما أو كلتاهما):
 *  - sunTowardQiblaDate: اللحظة التي يكون فيها سمت الشمس نفسه مساويا لسمت القبلة (الشمس أمامكم
 *    تماما حين تستقبلون القبلة).
 *  - shadowTowardQiblaDate: اللحظة التي يكون فيها سمت الظل (= سمت الشمس + ١٨٠°) مساويا لسمت
 *    القبلة (ظل أي عمود عمودي يشير تماما نحو القبلة - وهي طريقة "رصد القبلة بالظل" المعروفة).
 * تُحسب فقط بين شروق الشمس وغروبها (خارج ذلك لا ظل ولا معنى عملي للمحاذاة)؛ تُرجع null لكل
 * لحظة لم تحدث ذلك اليوم عند هذا الموقع (وارد فعلا - انظر findCrossing أعلاه).
 * @param {Date|null} sunriseDate
 * @param {Date|null} sunsetDate
 * @param {number} latDeg
 * @param {number} lonEastDeg
 * @param {number} qiblaAzDeg
 */
export function qiblaAlignmentTimes (sunriseDate, sunsetDate, latDeg, lonEastDeg, qiblaAzDeg) {
  if (!sunriseDate || !sunsetDate) return { sunTowardQiblaDate: null, shadowTowardQiblaDate: null }
  const fn = (t) => sunAzimuthAtUTC(t, latDeg, lonEastDeg)
  const shadowTargetDeg = normalizeDeg360(qiblaAzDeg + 180)
  return {
    sunTowardQiblaDate: findCrossing(sunriseDate, sunsetDate, fn, qiblaAzDeg),
    shadowTowardQiblaDate: findCrossing(sunriseDate, sunsetDate, fn, shadowTargetDeg)
  }
}

/** ارتفاع الشمس (بالدرجات) عند لحظة UTC معيّنة - أداة مستقلة عن sunAzimuthAtUTC (تكرار قصير
 * متعمَّد بدل تعميم تلك الدالة الداخلية، حتى لا يُلمَس منطق findCrossing المُختبَر بعناية). */
function sunAltitudeAtUTC (utcDate, latDeg, lonEastDeg) {
  const jdUT = julian.DateToJD(utcDate)
  const jde = julian.DateToJDE(utcDate)
  const { eq } = sunModule.sunEclipticAndEquatorial(jde)
  return sunModule.horizontalFromEquatorial(jdUT, eq, latDeg, lonEastDeg).altitudeDeg
}

/**
 * ارتفاع الشمس عند لحظة استقبالها للقبلة (sunTowardQiblaDate من qiblaAlignmentTimes أعلاه) -
 * أو null إن لم تحدث هذه اللحظة أصلا ذلك اليوم عند هذا الموقع (نفس احتمال findCrossing أعلاه).
 * @param {Date|null} alignmentDate
 * @param {number} latDeg
 * @param {number} lonEastDeg
 */
export function sunAltitudeAtDate (alignmentDate, latDeg, lonEastDeg) {
  if (!alignmentDate) return null
  return sunAltitudeAtUTC(alignmentDate, latDeg, lonEastDeg)
}

/**
 * "مثلث الظل والقبلة": طريقة معروفة لتحديد اتجاه القبلة عمليا بالظل - نرسم (ذهنيا) خطا مستقيما
 * يمر بقاعدة الشاخص في اتجاه سمت القبلة (ونظيره المضاد)، ثم نسقط رأس الظل الحالي عموديا على هذا
 * الخط؛ طول هذا العمود هو "ساق" مثلث قائم الزاوية (الساق الآخر على خط القبلة نفسه، والوتر هو
 * الظل)، وهو بالضبط المسافة بين رأس الظل وأقرب نقطة من خط القبلة - فيُفيد عمليا بمقدار ومكان
 * الانحراف عن القبلة باستعمال الظل وحده، بلا حاجة لبوصلة.
 *
 * مبنية على طريقة مشروع "الهادي الناطق" (الإصدار الرابع، عبد العزيز محمد الهادي تورى) التي
 * أرفقها المستخدم (دالة CalTriangleZlAndSmq في ClAlhady.vb)، مع تصحيح ثغرة حدّية وُجدت في
 * منطقها الأصلي: تحديد "مكانالعمل" (العمل على سمت القبلة نفسه أم على نظيره المضاد) كان يعتمد
 * هناك على فحص تقريبي (هل السمتان كلاهما بين ٠-١٨٠° أم كلاهما بين ١٨٠-٣٦٠°) ثم تصحيحا جزئيا
 * واحدا فقط (حين تتجاوز الزاوية ٩٠° موجبة) بلا نظيره لو تجاوزتها سالبة - مما يقلب إشارة الفرق
 * (وبالتالي جهة "شمالا/جنوبا" المعروضة، أي ينصح بالاتجاه المعاكس تماما!) في نحو ربع الحالات
 * الممكنة لزاويتي السمت، تحقَّقنا منها عدديا، وبعضها واقع فعلا لمستخدمين غربي الكعبة (كهذا
 * المستخدم نفسه) في فصل الصيف حين تميل الشمس شمال سَمْت الرأس عند الزوال. الصيغة أدناه تحسب
 * نفس "الفرق السمتي" مباشرة من الفرق المُطبَّع بين ١٨٠- و١٨٠° (بلا فحص تقريبي ولا تصحيح جزئي)،
 * فتبقى صحيحة ومستمرة في كل الحالات - وتتفق تماما مع المنطق الأصلي في كل الحالات غير الحدّية.
 * جدول تحديد الجهة (شمالا/جنوبا من رأس الظل) وتوجيه الوقوف نفس جدول المصدر الأصلي بلا تغيير
 * (تحقَّقنا هندسيا من صحته بمثالين، أحدهما غربي الكعبة والآخر شرقيها).
 *
 * @param {number} shadowLengthCm - طول الظل الآن (ظل الوقت الآن، بنفس طول الشاخص المُعتمَد)
 * @param {number} shadowAzimuthDeg - سمت الظل الآن (٠-٣٦٠)
 * @param {number} qiblaAzDeg - سمت القبلة من هذا الموقع (من qiblaAzimuthDeg أعلاه)
 * @param {number} lonEastDeg - خط طول الموقع (شرقا موجب) - لتحديد هل هو غربي الكعبة أم شرقيها
 * @returns {{legCm:number, directionSign:('north'|'south'|null), standingMode:('qibla'|'nadir')}}
 *   legCm: طول ساق المثلث (=المسافة بين رأس الظل وأقرب نقطة من خط القبلة)، بوحدة شدة الظل نفسها.
 *   directionSign: جهة أقرب نقطة من خط القبلة بالنسبة لرأس الظل - 'north'/'south'، أو null إذا
 *     كان الظل على خط القبلة تماما عمليا (فارق أقل من ٣ دقائق قوسية، كما في المصدر الأصلي).
 *   standingMode: 'qibla' (الشاخص على سمت القبلة نفسه تقريبا) أو 'nadir' (على نظيره المضاد) -
 *     يحدِّد صيغة توجيه الوقوف (انظر reader.js/i18n.js).
 *
 * ملحوظة (بلاغ 2026-12-12): "أقرب نقطة من خط القبلة" المذكورة في legCm/directionSign هي نقطة
 * مختلفة عن رأس الظل نفسه (تبعد عنه بمقدار legCm بالضبط) - تُسمَّى "نقطة القبلة" حين standingMode
 * تساوي 'qibla'، أو "نقطة نظير القبلة" حين تساوي 'nadir' (تماشيا مع تسمية مشروع "الهادي الناطق"
 * المرجعي). استعمال رأس الظل ذاته بدل هذه النقطة في نصوص render.js/reader.js (كما كان قبل هذا
 * البلاغ) كان يصلح فقط حين legCm صغيرة جدا، ويُضلِّل عمليا حين تكبر - فنُقِّحت تلك النصوص لتسمية
 * النقطة الصحيحة صراحة، بلا حاجة لتغيير الحساب هنا (الذي كان صحيحا أصلا ومطابقا تماما للمصدر).
 */
export function shadowQiblaTriangle (shadowLengthCm, shadowAzimuthDeg, qiblaAzDeg, lonEastDeg) {
  const d = normalizeDegSigned180(shadowAzimuthDeg - qiblaAzDeg)
  let standingMode; let frqSmt
  if (d > 90) { standingMode = 'nadir'; frqSmt = d - 180 } else if (d <= -90) { standingMode = 'nadir'; frqSmt = d + 180 } else { standingMode = 'qibla'; frqSmt = d }

  const legCm = Math.abs(shadowLengthCm * Math.sin(frqSmt * D2R))

  const ON_TARGET_EPS_DEG = 3 / 60 // نفس عتبة "٣ دقائق قوسية" في المصدر الأصلي
  let directionSign = null
  if (Math.abs(frqSmt) >= ON_TARGET_EPS_DEG) {
    const westOfMecca = lonEastDeg <= KAABA_LON_EAST_DEG
    const negIsSouth = westOfMecca ? (standingMode === 'qibla') : (standingMode === 'nadir')
    const isNeg = frqSmt < 0
    directionSign = (isNeg === negIsSouth) ? 'south' : 'north'
  }

  return { legCm, directionSign, standingMode }
}

const QIBLA_DIR_QUAD_NAMES_AR = [['شمالية', 'شرقية'], ['شرقية', 'جنوبية'], ['جنوبية', 'غربية'], ['غربية', 'شمالية']]
const QIBLA_DIR_PURE_AXES_AR = [[0, 'شمالية'], [90, 'شرقية'], [180, 'جنوبية'], [270, 'غربية'], [360, 'شمالية']]

/**
 * اسم جهة القبلة بالعربية بصيغة مركَّبة، على اصطلاح "الجهة الرئيسية الأقرب للسمت تُذكر أولا"
 * (مثلا سمت بين الشمال والشرق لكنه أقرب للشرق يُسمَّى "شرقية شمالية" لا "شمالية شرقية") - بتأكيد
 * من مثال المستخدم الخاص بموقعه (قِبلتهم "شرقية شمالية"، شرق مذكورة أولا). عند قرب السمت من
 * أحد المحاور الأربعة الرئيسية (بفارق درجتين أو أقل) يُرجَع اسم مفرد بلا تركيب.
 * @param {number} azimuthDeg
 * @returns {string}
 */
export function qiblaDirectionNameArabic (azimuthDeg) {
  const az = normalizeDeg360(azimuthDeg)
  for (const [axisDeg, name] of QIBLA_DIR_PURE_AXES_AR) {
    if (Math.abs(az - axisDeg) <= 2) return name
  }
  const quadIndex = Math.floor(az / 90)
  const offsetInQuad = az - quadIndex * 90
  const [fromName, toName] = QIBLA_DIR_QUAD_NAMES_AR[quadIndex]
  return offsetInQuad <= 45 ? `${fromName} ${toName}` : `${toName} ${fromName}`
}

const QIBLA_DIR_NAMES_FR = ['Nord', 'Nord-Est', 'Est', 'Sud-Est', 'Sud', 'Sud-Ouest', 'Ouest', 'Nord-Ouest']

/** نظيرتها الفرنسية - على الاصطلاح الفرنسي المعتاد لثمانية الاتجاهات (بلا تركيب "الأقرب أولا"،
 * فالفرنسية لا تُفرِّق عند دقة ٨ جهات - "Nord-Est" دائما لكل الزاوية 22.5°-67.5° مثلا). */
export function qiblaDirectionNameFrench (azimuthDeg) {
  const az = normalizeDeg360(azimuthDeg)
  return QIBLA_DIR_NAMES_FR[Math.round(az / 45) % 8]
}

export default {
  KAABA_LAT_DEG,
  KAABA_LON_EAST_DEG,
  qiblaAzimuthDeg,
  qiblaAlignmentTimes,
  sunAltitudeAtDate,
  shadowQiblaTriangle,
  qiblaDirectionNameArabic,
  qiblaDirectionNameFrench
}
