/**
 * src/core/reader.js
 * القارئ الصوتي العربي: يحوّل نتيجة engine.computeAll() إلى نص عربي مكتوب مُعَدّ للنطق
 * (بكامل مضمون الواجهة: الوقت، التاريخان، مواقيت الصلاة، معطيات الشمس والقمر، الوقت النجمي)،
 * ثم ينطقه عبر Web Speech API (متوفرة في متصفح Chromium على ويندوز، وفي متصفح أندرويد، فتعمل
 * في كلا النسختين بلا أي حزمة صوت إضافية)، مع جدولة تلقائية عند الدقيقة 15 والدقيقة 45 من كل ساعة.
 *
 * ملاحظة على دقة القواعد: تذكير الاسم المعدود (دقيقة/دقيقتان/دقائق...) هنا مُبسَّط عمليا
 * (يغطي الحالات الشائعة 0،1،2،3-10،11+) ولا يطبّق كل تفصيلات الإعراب العربي الكاملة - خيار
 * عملي مقصود لغرض النطق الآلي المسموع، لا الكتابة الأدبية.
 */

import format from './format.js'

// ------------------------- الأرقام عربيا (0-9999) -------------------------

const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة']
const TEN_TO_19 = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر']
const TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون']
// كلمات مركَّبة ثابتة (لا تُشتق قياسيا من ONES؛ صيغة المئات تحذف تاء التأنيث: ثلاثمائة لا ثلاثةمائة)
const HUNDREDS_COMPOUND = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة']

/** يحوّل عددا صحيحا غير سالب (0-9999) إلى كلمات عربية (أرقام أصلية، بلا تذكير/تأنيث للمعدود) */
export function arabicNumberToWords (n) {
  n = Math.round(n)
  if (n === 0) return 'صفر'
  if (n < 0) return 'سالب ' + arabicNumberToWords(-n)
  if (n > 9999) return String(n) // خارج المدى المدعوم؛ يُترك رقما كما هو (احتياطي)

  const thousands = Math.floor(n / 1000)
  const hundreds = Math.floor((n % 1000) / 100)
  const rest = n % 100

  const parts = []

  if (thousands > 0) {
    if (thousands === 1) parts.push('ألف')
    else if (thousands === 2) parts.push('ألفان')
    else if (thousands >= 3 && thousands <= 10) parts.push(arabicNumberToWords(thousands) + ' آلاف')
    else parts.push(arabicNumberToWords(thousands) + ' ألفا')
  }

  if (hundreds > 0) {
    parts.push(HUNDREDS_COMPOUND[hundreds])
  }

  if (rest > 0) {
    if (rest < 10) parts.push(ONES[rest])
    else if (rest < 20) parts.push(TEN_TO_19[rest - 10])
    else {
      const t = Math.floor(rest / 10)
      const o = rest % 10
      if (o === 0) parts.push(TENS[t])
      else parts.push(ONES[o] + ' و' + TENS[t])
    }
  }

  return joinArabicList(parts)
}

/** يربط عناصر عربية بحرف العطف "و" متصلا بكل عنصر تال */
export function joinArabicList (parts) {
  const p = parts.filter(Boolean)
  if (p.length === 0) return ''
  if (p.length === 1) return p[0]
  return p[0] + p.slice(1).map((x) => ' و' + x).join('')
}

// ------------------------- الأرقام فرنسيا (0-9999) -------------------------
// ملاحظة: خلافا للعربية (حيث يأخذ المعدود 3-10 جنس العدد المعاكس)، التذكير/التأنيث الفرنسي
// في الأعداد يقتصر عمليا على "un/une" (بما في ذلك مركّباتها: vingt et un/une، quatre-vingt-un/une)
// - بقية الآحاد والعشرات ثابتة اللفظ بصرف النظر عن جنس المعدود، ما يجعل القاعدة الفرنسية هنا
// أبسط بنيويا من العربية رغم اختلاف شكلها.

const FR_ONES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf']
const FR_TEENS = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']
const FR_TENS_WORDS = { 2: 'vingt', 3: 'trente', 4: 'quarante', 5: 'cinquante', 6: 'soixante' }

function frenchOnesWord (n, feminine) {
  if (n === 1 && feminine) return 'une'
  return FR_ONES[n]
}

/** يحوّل عددا بين 0 و99 إلى كلمات فرنسية، بمراعاة شواذّ 70-79 و80-99 المعروفة */
function frenchUnder100 (n, feminine) {
  if (n < 10) return frenchOnesWord(n, feminine)
  if (n < 20) return FR_TEENS[n - 10]
  const tens = Math.floor(n / 10)
  const ones = n % 10
  if (tens === 7 || tens === 9) {
    // 70-79: soixante + (dix..dix-neuf)؛ 90-99: quatre-vingt + (dix..dix-neuf)
    const base = tens === 7 ? 'soixante' : 'quatre-vingt'
    if (tens === 7 && ones === 1) return base + ' et onze' // الاستثناء الوحيد هنا: 71
    return base + '-' + FR_TEENS[ones]
  }
  if (tens === 8) {
    if (ones === 0) return 'quatre-vingts' // "s" فقط عند التمام (لا يتبعها عدد آخر ضمن نفس الرقم)
    return 'quatre-vingt-' + frenchOnesWord(ones, feminine)
  }
  const tensWord = FR_TENS_WORDS[tens]
  if (ones === 0) return tensWord
  if (ones === 1) return tensWord + ' et ' + (feminine ? 'une' : 'un') // vingt et un/une...
  return tensWord + '-' + frenchOnesWord(ones, feminine)
}

/** يحوّل عددا صحيحا (موجبا أو سالبا، 0-9999) إلى كلمات فرنسية */
export function frenchNumberToWords (n, { feminine = false } = {}) {
  n = Math.round(n)
  if (n === 0) return 'zéro'
  if (n < 0) return 'moins ' + frenchNumberToWords(-n, { feminine })
  if (n > 9999) return String(n) // خارج المدى المدعوم؛ يُترك رقما كما هو (احتياطي)

  const thousands = Math.floor(n / 1000)
  const remainder = n % 1000
  const hundreds = Math.floor(remainder / 100)
  const rest = remainder % 100

  const parts = []
  if (thousands > 0) {
    parts.push(thousands === 1 ? 'mille' : frenchOnesWord(thousands, false) + ' mille')
  }
  if (hundreds > 0) {
    if (hundreds === 1) parts.push('cent')
    else parts.push(frenchOnesWord(hundreds, false) + (rest === 0 ? ' cents' : ' cent')) // "s" تُحذف إن تبعها رقم
  }
  if (rest > 0) {
    parts.push(frenchUnder100(rest, feminine))
  }
  return parts.join(' ')
}

/** يربط عناصر فرنسية: فاصلة بين الكل، و"et" قبل الأخير فقط (الأسلوب الفرنسي الطبيعي للتعداد) */
export function joinFrenchList (parts) {
  const p = parts.filter(Boolean)
  if (p.length === 0) return ''
  if (p.length === 1) return p[0]
  if (p.length === 2) return p[0] + ' et ' + p[1]
  return p.slice(0, -1).join(', ') + ' et ' + p[p.length - 1]
}

/** @type {Object<string, {singular:string, plural:string, gender:'m'|'f'}>} */
export const FRENCH_NOUN_FORMS = {
  degree: { singular: 'degré', plural: 'degrés', gender: 'm' },
  minute: { singular: 'minute', plural: 'minutes', gender: 'f' },
  second: { singular: 'seconde', plural: 'secondes', gender: 'f' },
  hour: { singular: 'heure', plural: 'heures', gender: 'f' },
  day: { singular: 'jour', plural: 'jours', gender: 'm' },
  km: { singular: 'kilomètre', plural: 'kilomètres', gender: 'm' },
  cm: { singular: 'centimètre', plural: 'centimètres', gender: 'm' }
}

/** يُرجع عبارة "عدد + اسم معدود" فرنسيا بصيغتها الصحيحة (المفرد لـ0/1، الجمع لما فوق) */
export function frenchCountedNoun (n, forms) {
  const rounded = Math.round(n)
  const absN = Math.abs(rounded)
  if (absN === 0) return 'zéro ' + forms.singular
  const words = frenchNumberToWords(absN, { feminine: forms.gender === 'f' })
  return absN === 1 ? (words + ' ' + forms.singular) : (words + ' ' + forms.plural)
}

// ------------------------- تذكير المعدود (مبسَّط) -------------------------

/** @typedef {{singular:string, dual:string, plural:string}} NounForms */
/** @type {Object<string, NounForms>} */
export const NOUN_FORMS = {
  degree: { singular: 'درجة', dual: 'درجتان', plural: 'درجات' },
  minute: { singular: 'دقيقة', dual: 'دقيقتان', plural: 'دقائق' },
  second: { singular: 'ثانية', dual: 'ثانيتان', plural: 'ثوان' },
  hour: { singular: 'ساعة', dual: 'ساعتان', plural: 'ساعات' },
  day: { singular: 'يوم', dual: 'يومان', plural: 'أيام' },
  km: { singular: 'كيلومتر', dual: 'كيلومتران', plural: 'كيلومترا' }
}

/** يُرجع عبارة "عدد + اسم معدود" بصيغة مبسَّطة (مفرد للمفرد والـ11+، مثنى لـ2، جمع لـ3-10) */
export function arabicCountedNoun (n, forms) {
  const rounded = Math.round(n)
  if (rounded === 0) return 'صفر ' + forms.plural
  if (rounded === 1) return forms.singular + ' واحدة'
  if (rounded === 2) return forms.dual
  if (rounded >= 3 && rounded <= 10) return arabicNumberToWords(rounded) + ' ' + forms.plural
  return arabicNumberToWords(rounded) + ' ' + forms.singular
}

// ------------------------- قراءة الزوايا الستينية (DMS) -------------------------

/**
 * يحوّل زاوية عشرية إلى عبارة "X درجة وY دقيقة وZ ثانية" مع وصف العلامة بحسب mode،
 * مناسب للقراءة الصوتية (الثواني تُقرَّب لأقرب ثانية صحيحة).
 * @param {number} deg
 * @param {'plain'|'latitude'|'longitude'|'declination'} [mode='plain']
 */
export function dmsToArabicWords (deg, mode = 'plain') {
  if (!Number.isFinite(deg)) return 'غير متوفر'
  const sign = deg < 0 ? -1 : 1
  const a = Math.abs(deg)
  let d = Math.floor(a)
  let mFull = (a - d) * 60
  let m = Math.floor(mFull)
  let s = Math.round((mFull - m) * 60)
  if (s >= 60) { s -= 60; m += 1 }
  if (m >= 60) { m -= 60; d += 1 }

  const parts = [arabicCountedNoun(d, NOUN_FORMS.degree)]
  if (m > 0 || s > 0) parts.push(arabicCountedNoun(m, NOUN_FORMS.minute))
  if (s > 0) parts.push(arabicCountedNoun(s, NOUN_FORMS.second))
  const magnitude = joinArabicList(parts)

  if (mode === 'latitude') return magnitude + (sign < 0 ? ' جنوبا' : ' شمالا')
  if (mode === 'longitude') return magnitude + (sign < 0 ? ' غربا' : ' شرقا')
  if (mode === 'declination') return magnitude + (sign < 0 ? ' جنوبيا' : ' شماليا')
  return (sign < 0 ? 'سالب ' : '') + magnitude
}

/**
 * تصحيح نطق اسمي الشهر الهجري "جمادى الأولى"/"جمادى الآخرة" للقراءة الصوتية تحديدا (بلاغ
 * المستخدم 2026-12-09): كان محرك النطق يقرأ "جمادى" بفتح الجيم وكسر الدال، والصواب بضم الجيم
 * وفتح الدال ممدودا (جُمادَى) - فتُضاف هاتان الحركتان هنا فقط (لا في format.js الذي يبقى يُرجع
 * الاسم كما هو بلا تشكيل للعرض النصي ولغرض الاتساق مع بقية الشهور). تُطبَّق على كل اسم شهر هجري
 * قبل قراءته (لا أثر لها على الشهور العشرة الأخرى التي لا تحوي "جمادى" أصلا).
 * @param {string} monthNameArabic - كما يُرجعه format.hijriMonthNameArabic (بلا تشكيل)
 */
function hijriMonthNameArabicSpoken (monthNameArabic) {
  return monthNameArabic.replace('جمادى', 'جُمادَى')
}

/**
 * تصحيح نطق اسم المنزلة "الشولة" (إحدى المنازل الثمانية والعشرين) للقراءة الصوتية تحديدا (بلاغ
 * المستخدم 2026-12-09): كان محرك النطق يقرأها بضم الشين ممدودة، والصواب بفتح الشين وسكون الواو
 * (الشَوْلة) - بلا تغيير في بقية أسماء المنازل (لا دليل على خطأ نطق مماثل فيها).
 * @param {string} manzilNameArabic - كما يُرجعه zodiacModule.manzilName (بلا تشكيل)
 */
function manzilNameArabicSpoken (manzilNameArabic) {
  return manzilNameArabic === 'الشولة' ? 'الشَوْلة' : manzilNameArabic
}

/**
 * يحوّل زاوية عشرية (بالدرجات) إلى عبارة "X ساعة وY دقيقة وZ ثانية" - للمطلع المستقيم والزاوية
 * الساعية تحديدا، فهما فلكيا قياس زمني (توقيت عبور خط الزوال) يُعبَّر عنه بالساعات لا بالدرجات
 * (الساعة الواحدة = 15 درجة)، بخلاف الميل والارتفاع والسمت فتبقى بالدرجات عبر dmsToArabicWords.
 * تُطبَّع الزاوية دوما إلى مدى ٠-٢٤ ساعة (٠-٣٦٠°) قبل التحويل، فتُقرأ الزاوية الساعية بنفس
 * الاصطلاح المعروض في النسخة المرئية تماما (render.js يستعمل format.formatHMS بعد
 * normalizeDeg360 أيضا) بلا أي إضافة كـ"قبل/بعد الزوال" - بطلب المستخدم صراحة (بلاغ
 * 2026-12-08 الرابع: "ذكر قيمة الزاوية الساعية كما هي في النسخة النصية دون إضافة").
 * @param {number} deg
 */
export function hmsAngleToArabicWords (deg) {
  if (!Number.isFinite(deg)) return 'غير متوفر'
  const hoursDecimal = format.normalizeDeg360(deg) / 15
  let h = Math.floor(hoursDecimal)
  let mFull = (hoursDecimal - h) * 60
  let m = Math.floor(mFull)
  let s = Math.round((mFull - m) * 60)
  if (s >= 60) { s -= 60; m += 1 }
  if (m >= 60) { m -= 60; h += 1 }

  const parts = [arabicCountedNoun(h, NOUN_FORMS.hour)]
  if (m > 0 || s > 0) parts.push(arabicCountedNoun(m, NOUN_FORMS.minute))
  if (s > 0) parts.push(arabicCountedNoun(s, NOUN_FORMS.second))
  return joinArabicList(parts)
}

// ------------------------- قراءة الوقت والتاريخ -------------------------

// أسماء ساعات الوقت تُقال في العربية بصيغة التأنيث/الترتيب (الواحدة، الثانية...) لا بالعدد
// الأصلي (واحد، اثنان...) - فتُفرَد عن arabicNumberToWords لأنها مفردات ثابتة خاصة بالساعة.
// مصفوفة ممتدة ٠-٢٣ (نظام ٢٤ ساعة الكامل، بطلب المستخدم صريحا، بدل تحويل قديم لنظام ١٢ ساعة
// ثم إلحاق صباحا/مساء/ظهرا/ليلا - فنظام ٢٤ ساعة نفسه يرفع اللبس فلا حاجة لهذه اللاحقة إطلاقا،
// ويتفادى أيضا علة سابقة: الساعة ٠ كانت تتحول عبر "% 12" إلى ١٢ (انظر CLOCK_HOUR_NAMES القديمة
// ومنطق h12raw===0؟12:h12raw الذي حُذف هنا بالكامل) فتُقرأ خطأ "الثانية عشرة" بدل "صفر".
const CLOCK_HOUR_NAMES_24 = [
  'صفر',
  'الواحدة', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة',
  'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة', 'الثانية عشرة',
  'الثالثة عشرة', 'الرابعة عشرة', 'الخامسة عشرة', 'السادسة عشرة', 'السابعة عشرة', 'الثامنة عشرة', 'التاسعة عشرة',
  'العشرون', 'الحادية والعشرون', 'الثانية والعشرون', 'الثالثة والعشرون'
]

/** يحوّل ساعة (0-23) ودقيقة (وثانية اختياريا) إلى عبارة "الساعة ... و... دقيقة وكذا ثانية"
 * بنظام ٢٤ ساعة الصرف (بلا صباحا/مساء) - second تُذكر فقط إذا مُرِّرت وكانت أكبر من صفر، حتى لا
 * يتغيّر سلوك المواضع التي لا تمرّر ثواني أصلا (الوقت الحالي، الاقتران القادم). */
export function hmsClockToArabicWords (hour24, minute, second = 0) {
  const hourWord = CLOCK_HOUR_NAMES_24[hour24]
  if (minute === 0 && second === 0) return `الساعة ${hourWord} تماما`
  const parts = []
  if (minute > 0) parts.push(arabicCountedNoun(minute, NOUN_FORMS.minute))
  if (second > 0) parts.push(arabicCountedNoun(second, NOUN_FORMS.second))
  return `الساعة ${hourWord} و${joinArabicList(parts)}`
}

/** يحوّل مدة بالساعات العشرية (مثل طول النهار) إلى عبارة "H ساعة وM دقيقة" */
export function hoursDecimalToArabicDuration (hoursDecimal) {
  if (!Number.isFinite(hoursDecimal)) return 'غير متوفر'
  const totalMinutes = Math.round(hoursDecimal * 60)
  const hh = Math.floor(totalMinutes / 60)
  const mm = totalMinutes % 60
  const hourPart = arabicCountedNoun(hh, NOUN_FORMS.hour)
  if (mm === 0) return hourPart
  return hourPart + ' و' + arabicCountedNoun(mm, NOUN_FORMS.minute)
}

/** يحوّل كائن Date (أو null) إلى عبارة وقت محلي - يحتاج دالة تحويل لأجزاء محلية مناسبة.
 * تُذكر الثواني أيضا (بطلب المستخدم صريحا: القراءة الصوتية لمواقيت الصلاة كانت تُسقط الثواني
 * رغم ذكرها كتابة في الواجهة) - وهذه الدالة مُستعملة أيضا لشروق/زوال/غروب الشمس والقمر ومحاذاة
 * القبلة الزمنية، فتستفيد كلها من نفس الدقة اتساقا مع ما هو مكتوب. */
function dateToClockWords (date, localPartsFn) {
  if (!date) return 'غير محقَّق (الجسم لا يعبر هذا الارتفاع اليوم)'
  const parts = localPartsFn(date)
  return hmsClockToArabicWords(parts.hour, parts.minute, parts.second)
}

/** كـdateToClockWords، لكن برسالة بديلة مخصَّصة عند غياب القيمة (لأوقات لا يُفسِّرها "عدم عبور
 * ارتفاع معيّن" بل سبب آخر: محاذاة سمتية كالقبلة، أو عدم تحقق حسابي كالثلث الأخير من الليل) */
function dateToClockWordsOr (date, localPartsFn, fallbackMsg) {
  if (!date) return fallbackMsg
  const parts = localPartsFn(date)
  return hmsClockToArabicWords(parts.hour, parts.minute, parts.second)
}

/** يبني عبارة الاقتران القادم بالتوقيتين العالمي والمحلي معا (كما طلب المستخدم صريحا) - مع اسم
 * يوم الأسبوع والسنة الكاملة والثواني لكل من التوقيتين (بطلب المستخدم صريحا أيضا، على نسق
 * crescentConjunctionSentenceArabic أدناه بالضبط - انظر تعليقها لتفصيل حساب يومي الأسبوع العالمي
 * والمحلي كليهما بشكل مستقل، إذ قد يختلفان يوما قرب منتصف الليل). */
function nextNewMoonSentence (nextNewMoon) {
  const u = nextNewMoon.utcDate
  const l = nextNewMoon.local
  const utcWeekdayIdx = u.getUTCDay()
  const utcPart =
    `${format.weekdayNameArabic(utcWeekdayIdx)}، ${arabicNumberToWords(u.getUTCDate())} ${format.gregorianMonthNameArabic(u.getUTCMonth() + 1)} سنة ${arabicNumberToWords(u.getUTCFullYear())}، ` +
    `${hmsClockToArabicWords(u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds())} بالتوقيت العالمي`
  const localWeekdayIdx = format.weekdayIndexFromYMD(l.year, l.month, l.day)
  const localPart =
    `${format.weekdayNameArabic(localWeekdayIdx)}، ${arabicNumberToWords(l.day)} ${format.gregorianMonthNameArabic(l.month)} سنة ${arabicNumberToWords(l.year)}، ` +
    `${hmsClockToArabicWords(l.hour, l.minute, l.second)} بتوقيتكم المحلي`
  return `الاقتران القادم - أي المُحاق - يكون يوم ${utcPart}، أي يوم ${localPart}.`
}

// ------------------------- قراءة الزوايا والوقت فرنسيا -------------------------
// نظائر فرنسية لدوال القراءة العربية أعلاه (dmsToArabicWords، hmsAngleToArabicWords،
// hmsClockToArabicWords، hoursDecimalToArabicDuration، dateToClockWords، nextNewMoonSentence).
// ملاحظة: الفرنسية لا تحتاج مصفوفة "ساعات ترتيبية" خاصة كالعربية (التاسعة، العاشرة...) - يكفي
// العدد الأصلي ("il est neuf heures" لا "l'heure neuvième") فالقراءة هنا أبسط من ذلك الجانب.

/** نظير dmsToArabicWords بالفرنسية */
export function dmsToFrenchWords (deg, mode = 'plain') {
  if (!Number.isFinite(deg)) return 'non disponible'
  const sign = deg < 0 ? -1 : 1
  const a = Math.abs(deg)
  let d = Math.floor(a)
  let mFull = (a - d) * 60
  let m = Math.floor(mFull)
  let s = Math.round((mFull - m) * 60)
  if (s >= 60) { s -= 60; m += 1 }
  if (m >= 60) { m -= 60; d += 1 }

  const parts = [frenchCountedNoun(d, FRENCH_NOUN_FORMS.degree)]
  if (m > 0 || s > 0) parts.push(frenchCountedNoun(m, FRENCH_NOUN_FORMS.minute))
  if (s > 0) parts.push(frenchCountedNoun(s, FRENCH_NOUN_FORMS.second))
  const magnitude = joinFrenchList(parts)

  if (mode === 'latitude') return magnitude + (sign < 0 ? ' sud' : ' nord')
  if (mode === 'longitude') return magnitude + (sign < 0 ? ' ouest' : ' est')
  if (mode === 'declination') return magnitude + (sign < 0 ? ' sud' : ' nord')
  return (sign < 0 ? 'moins ' : '') + magnitude
}

/**
 * نظير hmsAngleToArabicWords بالفرنسية (للمطلع المستقيم والزاوية الساعية، بالساعات-دقائق-ثواني).
 * تُطبَّع الزاوية دوما إلى مدى ٠-٢٤ ساعة قبل التحويل لتطابق الاصطلاح المعروض في النسخة المرئية
 * (بلا أي إضافة من نوع "قبل/بعد الزوال" - انظر تعليق hmsAngleToArabicWords أعلاه لنفس السبب).
 */
export function hmsAngleToFrenchWords (deg) {
  if (!Number.isFinite(deg)) return 'non disponible'
  const hoursDecimal = format.normalizeDeg360(deg) / 15
  let h = Math.floor(hoursDecimal)
  let mFull = (hoursDecimal - h) * 60
  let m = Math.floor(mFull)
  let s = Math.round((mFull - m) * 60)
  if (s >= 60) { s -= 60; m += 1 }
  if (m >= 60) { m -= 60; h += 1 }

  const parts = [frenchCountedNoun(h, FRENCH_NOUN_FORMS.hour)]
  if (m > 0 || s > 0) parts.push(frenchCountedNoun(m, FRENCH_NOUN_FORMS.minute))
  if (s > 0) parts.push(frenchCountedNoun(s, FRENCH_NOUN_FORMS.second))
  return joinFrenchList(parts)
}


/** نظير hmsClockToArabicWords بالفرنسية - بنظام ٢٤ ساعة الصرف أيضا (بلا تحويل لـ١٢ ساعة ولا
 * "du matin/de l'après-midi"...)، ويُرجع العبارة بلا "Il est" البادئة (يضيفها المستدعي حسب
 * السياق: "Il est..." للوقت الحالي، أو "...à..." لوقت حدث مثل صلاة أو شروق). */
export function hmsClockToFrenchWords (hour24, minute, second = 0) {
  const hourWords = frenchCountedNoun(hour24, FRENCH_NOUN_FORMS.hour)
  if (minute === 0 && second === 0) return `${hourWords} pile`
  const parts = []
  if (minute > 0) parts.push(frenchCountedNoun(minute, FRENCH_NOUN_FORMS.minute))
  if (second > 0) parts.push(frenchCountedNoun(second, FRENCH_NOUN_FORMS.second))
  return `${hourWords} et ${joinFrenchList(parts)}`
}

/** نظير hoursDecimalToArabicDuration بالفرنسية */
export function hoursDecimalToFrenchDuration (hoursDecimal) {
  if (!Number.isFinite(hoursDecimal)) return 'non disponible'
  const totalMinutes = Math.round(hoursDecimal * 60)
  const hh = Math.floor(totalMinutes / 60)
  const mm = totalMinutes % 60
  const hourPart = frenchCountedNoun(hh, FRENCH_NOUN_FORMS.hour)
  if (mm === 0) return hourPart
  return hourPart + ' et ' + frenchCountedNoun(mm, FRENCH_NOUN_FORMS.minute)
}

/** نظير dateToClockWords بالفرنسية (بلا "à" بادئة - يضيفها المستدعي) */
function dateToClockWordsFrench (date, localPartsFn) {
  if (!date) return "non atteint (l'astre ne passe pas par cette hauteur aujourd'hui)"
  const parts = localPartsFn(date)
  return hmsClockToFrenchWords(parts.hour, parts.minute, parts.second)
}

/** نظير dateToClockWordsOr بالفرنسية (بلا "à" بادئة - يضيفها المستدعي) */
function dateToClockWordsFrenchOr (date, localPartsFn, fallbackMsg) {
  if (!date) return fallbackMsg
  const parts = localPartsFn(date)
  return hmsClockToFrenchWords(parts.hour, parts.minute, parts.second)
}

/** نظير nextNewMoonSentence بالفرنسية - انظر تعليقها وتعليق crescentConjunctionSentenceFrench
 * لتفصيل إضافة السنة واسم يوم الأسبوع والثواني؛ لا فاصلة بعد اسم اليوم بالفرنسية (خلافا للعربية)
 * - نفس العادة الإملائية الفرنسية المعتمدة أصلا هناك. */
function nextNewMoonSentenceFrench (nextNewMoon) {
  const u = nextNewMoon.utcDate
  const l = nextNewMoon.local
  const utcWeekdayIdx = u.getUTCDay()
  const utcPart =
    `${format.weekdayNameFrench(utcWeekdayIdx)} ${frenchNumberToWords(u.getUTCDate())} ${format.gregorianMonthNameFrench(u.getUTCMonth() + 1)} ${frenchNumberToWords(u.getUTCFullYear())}, ` +
    `à ${hmsClockToFrenchWords(u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds())} en temps universel (UTC)`
  const localWeekdayIdx = format.weekdayIndexFromYMD(l.year, l.month, l.day)
  const localPart =
    `${format.weekdayNameFrench(localWeekdayIdx)} ${frenchNumberToWords(l.day)} ${format.gregorianMonthNameFrench(l.month)} ${frenchNumberToWords(l.year)}, ` +
    `à ${hmsClockToFrenchWords(l.hour, l.minute, l.second)} à votre heure locale`
  return `La prochaine conjonction - c'est-à-dire la nouvelle lune - aura lieu le ${utcPart}, soit le ${localPart}.`
}

/**
 * يبني النص الفرنسي الكامل المُعَدّ للنطق من نتيجة engine.computeAll() - نظير كامل لـ
 * buildNarrationScript العربية، بنفس الترتيب والمحتوى بالضبط.
 */
export function buildNarrationScriptFrench (r, localPartsFn) {
  const sections = []

  // 1) الوقت والتاريخان
  sections.push(
    `Il est ${hmsClockToFrenchWords(r.time.local.hour, r.time.local.minute)}. Nous sommes ${r.time.local.weekdayNameFrench}.`
  )
  sections.push(
    `Date du calendrier hégirien : ${frenchNumberToWords(r.time.hijri.day)} ${r.time.hijri.monthNameFrench} de l'an ${frenchNumberToWords(r.time.hijri.year)} de l'hégire.`
  )
  sections.push(
    `Date du calendrier grégorien : ${frenchNumberToWords(r.time.gregorian.day)} ${r.time.gregorian.monthNameFrench} ${frenchNumberToWords(r.time.gregorian.year)}.`
  )

  // 2) مواقيت الصلاة (مدمَجة في تسلسل زمني واحد: الثلث الأخير، الفجر، الإسفار الأعلى، الشروق،
  // حل النافلة، الزوال (الدهر)، العصر، نهاية المختار للعصر، المغرب، العشاء - كما طلب المستخدم)
  const p = r.prayerTimes
  sections.push(
    "Horaires de prière aujourd'hui : " +
    `début du dernier tiers de la nuit à ${dateToClockWordsFrenchOr(p.lastThirdOfNightStart, localPartsFn, 'non déterminé cette nuit à votre position')}, ` +
    `puis le Fajr à ${dateToClockWordsFrench(p.fajr, localPartsFn)}, ` +
    `puis l'Isfar à ${dateToClockWordsFrench(p.isfarAlaStart, localPartsFn)}, ` +
    `puis le lever du soleil à ${dateToClockWordsFrench(p.sunrise, localPartsFn)}, ` +
    `puis l'heure de licéité de la prière surérogatoire à ${dateToClockWordsFrench(p.naflTime, localPartsFn)}, ` +
    `puis le Dhuhr à ${dateToClockWordsFrench(p.dhuhr, localPartsFn)}, ` +
    `puis l'Asr à ${dateToClockWordsFrench(p.asr, localPartsFn)}, ` +
    `puis la fin du temps préféré de l'Asr à ${dateToClockWordsFrench(p.asrMukhtarEnd, localPartsFn)}, ` +
    `puis le Maghrib à ${dateToClockWordsFrench(p.maghrib, localPartsFn)}, ` +
    `et enfin l'Isha à ${dateToClockWordsFrench(p.isha, localPartsFn)}.`
  )

  // 3) الشمس (ثم اتجاه القبلة مباشرة بعدها - مدمَج هنا بعد طول الليل، كما طلب المستخدم، بدل
  // قسم مستقل في آخر النص كما كان سابقا)
  const s = r.sun
  const q = r.qibla
  const sq = s.shadowQibla
  // طول الظل قد يكبر كثيرا قرب الشروق/الغروب فيتحوّل تلقائيا من سم إلى م فوق ١٠٠سم (بطلب
  // المستخدم صراحة) - بنفس المنطق والحدّ المستعملين في العرض المرئي تماما (format.js، render.js).
  const shadowPhraseFr = (cm) => {
    const { value, unit } = format.formatShadowLengthValue(cm)
    return unit === 'm' ? `${value.toFixed(2)} mètres` : `${value.toFixed(1)} centimètres`
  }
  sections.push(
    'Données du Soleil : ' +
    `longitude écliptique ${dmsToFrenchWords(s.ecliptic.longitudeDeg)}, distance à la Terre ${s.ecliptic.distanceAU.toFixed(4)} unités astronomiques. ` +
    `Il se trouve actuellement à ${dmsToFrenchWords(s.zodiac.degreeInSign)} de son signe zodiacal véritable : ${s.zodiac.nameFrench}, et à ${dmsToFrenchWords(s.manzil.degreeInManzil)} de sa demeure lunaire : ${s.manzil.nameFrench}. ` +
    `Ascension droite ${hmsAngleToFrenchWords(s.equatorial.rightAscensionDeg)}, déclinaison ${dmsToFrenchWords(s.equatorial.declinationDeg, 'declination')}. ` +
    `Hauteur actuelle ${dmsToFrenchWords(s.horizontal.altitudeDeg)}, azimut ${dmsToFrenchWords(s.horizontal.azimuthDeg)}, angle horaire ${hmsAngleToFrenchWords(s.horizontal.hourAngleDeg)}. ` +
    `Lever à ${dateToClockWordsFrench(s.riseTransitSet.riseDate, localPartsFn)}, passage au méridien à ${dateToClockWordsFrench(s.riseTransitSet.transitDate, localPartsFn)}, coucher à ${dateToClockWordsFrench(s.riseTransitSet.setDate, localPartsFn)}. ` +
    (s.shadowAtZawalCm != null ? `La longueur de l'ombre au passage au méridien, pour un gnomon de ${frenchCountedNoun(s.gnomonCm, FRENCH_NOUN_FORMS.cm)}, est de ${shadowPhraseFr(s.shadowAtZawalCm)}. ` : '') +
    (s.shadowNowCm != null ? `La longueur de l'ombre actuelle est de ${shadowPhraseFr(s.shadowNowCm)}. ` : "Le Soleil est actuellement sous l'horizon, il n'y a donc pas d'ombre. ") +
    (s.shadowAzimuthNowDeg != null ? `Et l'azimut de cette ombre est de ${dmsToFrenchWords(s.shadowAzimuthNowDeg)}. ` : '') +
    // Triangle ombre-Qibla (demande de l'utilisateur du 2026-12-09, d'après le projet "Al-Hadi
    // An-Natiq" fourni - voir l'explication complète dans qibla.js:shadowQiblaTriangle) : quatre
    // nouvelles données juste après l'azimut de l'ombre ci-dessus, dans le même ordre que la
    // version texte (render.js).
    // Signalé 2026-12-12 : voir le commentaire équivalent dans le bloc arabe ci-dessous - le point
    // réel sur la ligne de la Qibla (le "point de la Qibla", ou son "anti-Qibla") n'est pas l'ombre
    // elle-même, il en est distant de la longueur du côté (legCm) ; il est donc nommé explicitement
    // ici au lieu de désigner l'ombre à sa place.
    (sq != null ? `La longueur du côté du triangle ombre-Qibla est de ${shadowPhraseFr(sq.legCm)}. ` : '') +
    (sq != null
      ? (sq.directionSign != null
          ? `Le point de ${sq.standingMode === 'qibla' ? 'la Qibla' : "l'anti-Qibla"} est ${sq.directionSign === 'north' ? 'au nord' : 'au sud'} de l'ombre, à ${shadowPhraseFr(sq.legCm)}. `
          : "L'ombre est actuellement exactement sur la Qibla. ")
      : '') +
    (sq != null
      ? (sq.standingMode === 'qibla'
          ? "Pour faire face à la Qibla : mettez le point de la Qibla devant vous, le gnomon entre vous et lui. "
          : "Pour faire face à la Qibla : mettez le gnomon devant vous, le point de l'anti-Qibla entre vous et lui. ")
      : '') +
    // حُذف هنا تكرار "سمت القِبلة" (طلب المستخدم 2026-12-09: موجود أصلا في أعمدة تبويب القبلة
    // التالية مباشرة فلا داعي له هنا)، ونُقل "طول النهار/الليل" (بطلب المستخدم، في القراءة الصوتية
    // فقط - تبقى النسخة النصية كما كانت) إلى ما بعد أعمدة تبويب القبلة كلها، فتتوالى أعمدة القبلة
    // (سمتها وجهتها، ثم محاذاتا الشمس والظل لها) مباشرة بعد "أين تقف لتتجه إلى القبلة" بلا فاصل.
    `L'arc de l'azimut de la Qibla depuis votre position est de ${dmsToFrenchWords(q.azimuthDeg)}, soit en direction ${q.directionNameFrench}. ` +
    `La hauteur du Soleil au moment où il fait face à la Qibla est de ${q.sunAltitudeAtFacingDeg != null ? dmsToFrenchWords(q.sunAltitudeAtFacingDeg) : "cela ne se produit pas aujourd'hui à votre position"}. ` +
    `Le Soleil fait face à la Qibla aujourd'hui à ${dateToClockWordsFrenchOr(q.sunTowardQiblaDate, localPartsFn, "cela ne se produit pas aujourd'hui à votre position")}, ` +
    `et l'ombre indique la Qibla à ${dateToClockWordsFrenchOr(q.shadowTowardQiblaDate, localPartsFn, "cela ne se produit pas aujourd'hui à votre position")}. ` +
    `Durée du jour ${hoursDecimalToFrenchDuration(s.dayLengthHours)}, durée de la nuit ${hoursDecimalToFrenchDuration(s.nightLengthHours)}.`
  )

  // 4) القمر
  const m = r.moon
  sections.push(
    'Données de la Lune : ' +
    `longitude écliptique ${dmsToFrenchWords(m.ecliptic.longitudeDeg)}, latitude écliptique ${dmsToFrenchWords(m.ecliptic.latitudeDeg, 'latitude')}. ` +
    `Elle se trouve actuellement à ${dmsToFrenchWords(m.zodiac.degreeInSign)} de son signe zodiacal véritable : ${m.zodiac.nameFrench}, et à ${dmsToFrenchWords(m.manzil.degreeInManzil)} de sa demeure lunaire : ${m.manzil.nameFrench}. ` +
    `Ascension droite ${hmsAngleToFrenchWords(m.equatorial.rightAscensionDeg)}, déclinaison ${dmsToFrenchWords(m.equatorial.declinationDeg, 'declination')}. ` +
    `Hauteur actuelle ${dmsToFrenchWords(m.horizontal.altitudeDeg)}, azimut ${dmsToFrenchWords(m.horizontal.azimuthDeg)}, angle horaire ${hmsAngleToFrenchWords(m.horizontal.hourAngleDeg)}. ` +
    `Lever à ${dateToClockWordsFrench(m.riseTransitSet.riseDate, localPartsFn)}, passage au méridien à ${dateToClockWordsFrench(m.riseTransitSet.transitDate, localPartsFn)}, coucher à ${dateToClockWordsFrench(m.riseTransitSet.setDate, localPartsFn)}. ` +
    `Élongation par rapport au Soleil ${dmsToFrenchWords(m.elongationDeg)}, âge ${m.ageDays.toFixed(1)} jours, distance à la Terre ${Math.round(m.distanceKm).toLocaleString('en-US')} kilomètres, ` +
    `parallaxe horizontale ${m.parallaxArcmin.toFixed(1)} minutes d'arc, et demi-diamètre apparent ${m.semiDiameterArcmin.toFixed(1)} minutes d'arc. ` +
    `Phase actuelle : ${m.phaseNameFrench}, taux d'éclairement ${Math.round(m.illuminatedFraction * 100)} pour cent. ` +
    nextNewMoonSentenceFrench(m.nextNewMoon)
  )

  // 5) الوقت النجمي: ليس وقت ساعة حائط (لا معنى لـ"الثانية عشرة ليلا" هنا) بل مقدار زاوي-ساعي
  // كالمطلع المستقيم والزاوية الساعية تماما - فيُقرأ بنفس أسلوبهما (hmsAngleToFrenchWords، بعد
  // تحويل الساعات العشرية إلى درجات ×١٥) لا بأسلوب الساعة الحائطية - يصلح هذا أيضا علة كانت
  // تجعل الساعة ٠ (مثل GST=٠٠:٥٨) تُقرأ خطأ "zéro heure" مُحوَّلة أولا عبر منطق ١٢/٢٤ القديم
  // (محذوف الآن من hmsClockToFrenchWords نفسها، لكن هذا المقدار لا ينبغي أصلا أن يمر بتلك الدالة).
  const sd = r.sidereal
  const siderealHoursToWordsFr = (hoursDecimal) => hmsAngleToFrenchWords(hoursDecimal * 15)
  sections.push(
    'Enfin, le temps sidéral : ' +
    `le temps sidéral de Greenwich à minuit temps universel était de ${siderealHoursToWordsFr(sd.gst0Hours)}. ` +
    `Le temps sidéral actuel de Greenwich est de ${siderealHoursToWordsFr(sd.gstHours)}. ` +
    `Et le temps sidéral local de votre position est actuellement de ${siderealHoursToWordsFr(sd.lstHours)}.`
  )

  return sections.join('\n\n')
}

// ------------------------- بناء نص القراءة الكامل -------------------------

/**
 * يبني النص العربي الكامل المُعَدّ للنطق من نتيجة engine.computeAll().
 * @param {ReturnType<import('./engine.js').computeAll>} r
 * @param {(utcDate:Date)=>{year:number,month:number,day:number,hour:number,minute:number,second:number}} localPartsFn
 *   دالة تحويل لحظة UTC إلى أجزاء محلية (مرّر timeutil.localPartsFromUTC مُقيَّدة بـobserverTime المستعمل)
 */
export function buildNarrationScriptArabic (r, localPartsFn) {
  const sections = []

  // 1) الوقت والتاريخان
  sections.push(
    `الوقت الآنَ ${hmsClockToArabicWords(r.time.local.hour, r.time.local.minute)}، يوم ${r.time.local.weekdayNameArabic}.`
  )
  sections.push(
    `التاريخ الهجري: ${arabicNumberToWords(r.time.hijri.day)} ${hijriMonthNameArabicSpoken(r.time.hijri.monthNameArabic)} سنة ${arabicNumberToWords(r.time.hijri.year)} للهجرة.`
  )
  sections.push(
    `التاريخ الميلادي: ${arabicNumberToWords(r.time.gregorian.day)} ${r.time.gregorian.monthNameArabic} سنة ${arabicNumberToWords(r.time.gregorian.year)} ميلادية.`
  )

  // 2) مواقيت الصلاة (مدمَجة في تسلسل زمني واحد: الثلث الأخير، الفجر، الإسفار الأعلى، الشروق،
  // حل النافلة، الزوال، العصر، نهاية المختار للعصر، المغرب، العشاء - كما طلب المستخدم صريحا)
  const p = r.prayerTimes
  sections.push(
    'مواقيت الصلاة اليوم: ' +
    `بداية الثلث الأخير من الليل ${dateToClockWordsOr(p.lastThirdOfNightStart, localPartsFn, 'غير متحقق عند موقعكم هذه الليلة')}، ` +
    `ثم الفجر ${dateToClockWords(p.fajr, localPartsFn)}، ` +
    `ثم الإسفار الأعلى ${dateToClockWords(p.isfarAlaStart, localPartsFn)}، ` +
    `ثم الشروق ${dateToClockWords(p.sunrise, localPartsFn)}، ` +
    `ثم وقت حِلِّ النافلة ${dateToClockWords(p.naflTime, localPartsFn)}، ` +
    `ثم الزوال ${dateToClockWords(p.dhuhr, localPartsFn)}، ` +
    `ثم العصر ${dateToClockWords(p.asr, localPartsFn)}، ` +
    `ثم نهاية الوقت المختار للعصر ${dateToClockWords(p.asrMukhtarEnd, localPartsFn)}، ` +
    `ثم المغرب ${dateToClockWords(p.maghrib, localPartsFn)}، ` +
    `والعشاء ${dateToClockWords(p.isha, localPartsFn)}.`
  )

  // 3) الشمس (ثم اتجاه القبلة مباشرة بعدها - مدمَج هنا بعد طول الليل، كما طلب المستخدم صريحا،
  // بدل قسم مستقل في آخر النص كما كان سابقا)
  const s = r.sun
  const q = r.qibla
  const sq = s.shadowQibla
  // طول الظل قد يكبر كثيرا قرب الشروق/الغروب فيتحوّل تلقائيا من سم إلى م فوق ١٠٠سم (بطلب
  // المستخدم صراحة) - بنفس المنطق والحدّ المستعملين في العرض المرئي تماما (format.js، render.js).
  const shadowPhraseAr = (cm) => {
    const { value, unit } = format.formatShadowLengthValue(cm)
    return unit === 'm' ? `${value.toFixed(2)} مترا` : `${value.toFixed(1)} سنتيمترا`
  }
  sections.push(
    'أما بيانات الشمس: ' +
    `طولها البروجي ${dmsToArabicWords(s.ecliptic.longitudeDeg)}، وبُعْدُها عن الأرض ${s.ecliptic.distanceAU.toFixed(4)} وحدة فلكية. ` +
    `وهي الآن عند ${dmsToArabicWords(s.zodiac.degreeInSign)} من بُرْجِها الحقيقي: ${s.zodiac.nameArabic}، وعند ${dmsToArabicWords(s.manzil.degreeInManzil)} من منزلتها: ${manzilNameArabicSpoken(s.manzil.nameArabic)}. ` +
    `مطلعها المستقيم ${hmsAngleToArabicWords(s.equatorial.rightAscensionDeg)}، ومَيْلُها ${dmsToArabicWords(s.equatorial.declinationDeg, 'declination')}. ` +
    `ارتفاعها الآن ${dmsToArabicWords(s.horizontal.altitudeDeg)}، وسَمْتُها ${dmsToArabicWords(s.horizontal.azimuthDeg)}، وزاويتها الساعية ${hmsAngleToArabicWords(s.horizontal.hourAngleDeg)}. ` +
    `شروقها ${dateToClockWords(s.riseTransitSet.riseDate, localPartsFn)}، وزوالها ${dateToClockWords(s.riseTransitSet.transitDate, localPartsFn)}، وغروبها ${dateToClockWords(s.riseTransitSet.setDate, localPartsFn)}. ` +
    (s.shadowAtZawalCm != null ? `طول ظل الزوال لعود ${arabicNumberToWords(s.gnomonCm)} سنتيمترا هو ${shadowPhraseAr(s.shadowAtZawalCm)}. ` : '') +
    (s.shadowNowCm != null ? `وطول الظل الآن ${shadowPhraseAr(s.shadowNowCm)}. ` : 'والشمس الآن تحت الأفق فلا ظل لها. ') +
    (s.shadowAzimuthNowDeg != null ? `وسَمْتُ هذا الظل ${dmsToArabicWords(s.shadowAzimuthNowDeg)}. ` : '') +
    // مثلث الظل والقِبلة (طلب المستخدم 2026-12-09، عن مشروع "الهادي الناطق" المرفق - انظر الشرح
    // الكامل في qibla.js:shadowQiblaTriangle): أربعة أعمدة جديدة مباشرة بعد سمت الظل الآن أعلاه،
    // بنفس ترتيب النسخة النصية تماما (render.js). لا تكرار لعبارة "لا ظل" حين sq تكون null (كما
    // في سمت الظل الآن أعلاه مباشرة) إذ قيلت للتو ضمن جملة طول الظل الآن. تشكيل "طُول" بضم الطاء
    // كما طلب المستخدم صراحة، و"القِبلة" بكسر القاف كبقية هذا الملف (تفاديا للخلط مع "قُبلة").
    // بلاغ 2026-12-12: جملتا المسافة والموقف كانتا تسمّيان "الظل" نفسه كأنه هو النقطة الواقعة
    // على خط القبلة - والصواب أن تلك نقطة أخرى (نقطة القبلة، أو نظيرها) تبعد عن رأس الظل بمقدار
    // الساق (legCm) ذاته، فسُمِّيت صراحة الآن (راجع تعليق render.js/i18n.js لتفصيل كامل مطابق
    // لمشروع "الهادي الناطق"). "نقطة" مؤنثة، فضمير "بينها/بينه" في جملة الموقف يطابق أول الاسمين
    // المذكورين لا الثاني (كما في الأصل الفرنسي: "devant vous...entre vous et lui/elle").
    (sq != null ? `وطُولُ ساق مثلث الظل والقِبلة ${shadowPhraseAr(sq.legCm)}. ` : '') +
    (sq != null
      ? (sq.directionSign != null
          ? `و${sq.standingMode === 'qibla' ? 'القِبلة' : 'نظير القِبلة'} ${sq.directionSign === 'north' ? 'شمالي' : 'جنوبي'} الظل ب${shadowPhraseAr(sq.legCm)}. `
          : 'والظل الآن على القِبلة تماما. ')
      : '') +
    (sq != null
      ? (sq.standingMode === 'qibla'
          ? 'ولمواجهة القِبلة: اجعلوا نقطة القِبلة أمامكم والعود بينكم وبينها. '
          : 'ولمواجهة القِبلة: اجعلوا العود أمامكم ونقطة نظير القِبلة بينكم وبينه. ')
      : '') +
    // حُذف هنا تكرار "سمت القِبلة" (طلب المستخدم 2026-12-09: موجود أصلا في أعمدة تبويب القبلة
    // التالية مباشرة فلا داعي له هنا)، ونُقل "طول النهار/الليل" (بطلب المستخدم، في القراءة الصوتية
    // فقط - تبقى النسخة النصية كما كانت) إلى ما بعد أعمدة تبويب القبلة كلها، فتتوالى أعمدة القبلة
    // (سمتها وجهتها، ثم محاذاتا الشمس والظل لها) مباشرة بعد "أين تقف لتتجه إلى القبلة" بلا فاصل.
    `ثم قوس سَمْتِ القِبلة من موقعكم ${dmsToArabicWords(q.azimuthDeg)}، وَجِهَتُها ${q.directionNameArabic}. ` +
    `وارتفاع الشمس عند استقبال القِبلة ${q.sunAltitudeAtFacingDeg != null ? dmsToArabicWords(q.sunAltitudeAtFacingDeg) : 'لا يحدث اليوم عند موقعكم'}. ` +
    `ويكون اتجاه الشمس نحو القِبلة اليوم ${dateToClockWordsOr(q.sunTowardQiblaDate, localPartsFn, 'لا يحدث اليوم عند موقعكم')}، ` +
    `واتجاه الظل نحو القِبلة ${dateToClockWordsOr(q.shadowTowardQiblaDate, localPartsFn, 'لا يحدث اليوم عند موقعكم')}. ` +
    `طول النهار ${hoursDecimalToArabicDuration(s.dayLengthHours)}، وطول الليل ${hoursDecimalToArabicDuration(s.nightLengthHours)}.`
  )

  // 4) القمر
  const m = r.moon
  sections.push(
    'وأما بيانات القمر: ' +
    `طوله البروجي ${dmsToArabicWords(m.ecliptic.longitudeDeg)}، وعَرْضُه البروجي ${dmsToArabicWords(m.ecliptic.latitudeDeg, 'latitude')}. ` +
    `وهو الآن عند ${dmsToArabicWords(m.zodiac.degreeInSign)} من بُرْجِه الحقيقي: ${m.zodiac.nameArabic}، وعند ${dmsToArabicWords(m.manzil.degreeInManzil)} من منزلته: ${manzilNameArabicSpoken(m.manzil.nameArabic)}. ` +
    `مطلعه المستقيم ${hmsAngleToArabicWords(m.equatorial.rightAscensionDeg)}، ومَيْلُه ${dmsToArabicWords(m.equatorial.declinationDeg, 'declination')}. ` +
    `ارتفاعه الآن ${dmsToArabicWords(m.horizontal.altitudeDeg)}، وسَمْتُه ${dmsToArabicWords(m.horizontal.azimuthDeg)}، وزاويته الساعية ${hmsAngleToArabicWords(m.horizontal.hourAngleDeg)}. ` +
    `شروقه ${dateToClockWords(m.riseTransitSet.riseDate, localPartsFn)}، وعبوره ${dateToClockWords(m.riseTransitSet.transitDate, localPartsFn)}، وغروبه ${dateToClockWords(m.riseTransitSet.setDate, localPartsFn)}. ` +
    `مطاله عن الشمس ${dmsToArabicWords(m.elongationDeg)}، وعُمْرُه ${m.ageDays.toFixed(1)} يوما، وبُعْدُه عن الأرض ${Math.round(m.distanceKm).toLocaleString('en-US')} كيلومترا، ` +
    `واختلاف منظره الأفقي ${m.parallaxArcmin.toFixed(1)} دقيقة قوسية، ونصف قُطْرِه الظاهري ${m.semiDiameterArcmin.toFixed(1)} دقيقة قوسية. ` +
    `طَوْرُه الحالي: ${m.phaseNameArabic}، بنسبة إضاءة ${Math.round(m.illuminatedFraction * 100)} بالمئة. ` +
    nextNewMoonSentence(m.nextNewMoon)
  )

  // 5) الوقت النجمي: ليس وقت ساعة حائط (فلا معنى لقراءة الساعة ٠ بوصفها "الثانية عشرة ليلا")
  // بل مقدار زاوي-ساعي كالمطلع المستقيم والزاوية الساعية تماما - فيُقرأ بنفس أسلوبهما
  // (hmsAngleToArabicWords، بعد تحويل الساعات العشرية إلى درجات ×١٥) لا بأسلوب الساعة الحائطية
  // (هذا هو إصلاح العلة التي رصدها المستخدم صراحة: الساعة ٠ تُقرأ "الثانية عشرة ليلا" بدل "صفر").
  const sd = r.sidereal
  const siderealHoursToWords = (hoursDecimal) => hmsAngleToArabicWords(hoursDecimal * 15)
  sections.push(
    'وأخيرا الوقت النجمي: ' +
    `الوقت النجمي بغرينتش عند منتصف الليل العالمي كان ${siderealHoursToWords(sd.gst0Hours)}. ` +
    `الوقت النجمي الحالي بغرينتش ${siderealHoursToWords(sd.gstHours)}. ` +
    `والوقت النجمي المحلي لموقعكم الآن ${siderealHoursToWords(sd.lstHours)}.`
  )

  return sections.join('\n\n')
}

// ------------------------- قراءة الموقع الجغرافي وفرق التوقيت (مقدمة القراءة) -------------------------
// طلب المستخدم: تذكر القراءة الصوتية موقعكم الجغرافي (خط العرض وخط الطول) وفرق التوقيت (الشقة
// الساعية) عن التوقيت العالمي، قبل البدء في قراءة الوقت والتاريخ وبيانات الشمس والقمر - حتى يعرف
// من يستمع (لا يرى الشاشة بالضرورة) فورا عن أي موقع وتوقيت تتحدث كل البيانات التالية، خصوصا أن
// التطبيق يدعم عدة طرق لتحديد الموقع (تلقائي/يدوي/اختيار مدينة) وقد يسافر المستخدم بين مواضع عدة.
// اسم الموقع (إن وُجد) لا يأتي من r (محرك الحساب لا يعرف أسماء الأماكن إطلاقا) بل يُمرَّر من app.js
// مباشرة (راجع currentLocationName هناك) - يبقى null في وضع "إدخال يدوي" أو حين لا يتوفر اسم بعد.

/** يحوّل فرق التوقيت عن التوقيت العالمي (بالساعات، قد يكون كسريا) إلى عبارة عربية مقروءة، بلا
 * اختصار "UTC" اللاتيني (يصعب نطقه آليا أو يُنطق خطأ) - "التوقيت العالمي" فقط، كبقية هذا الملف. */
function utcOffsetToArabicWords (utcOffsetHours) {
  if (!Number.isFinite(utcOffsetHours)) return 'غير متوفر'
  if (utcOffsetHours === 0) return 'بلا أي فَرْقِ عن التوقيت العالمي (بتوقيت غرينتش نفسه)'
  const magnitude = hoursDecimalToArabicDuration(Math.abs(utcOffsetHours))
  return utcOffsetHours > 0
    ? `بفَرْقِ توقيت قدره ${magnitude}، متقدما على التوقيت العالمي`
    : `بفَرْقِ توقيت قدره ${magnitude}، متأخرا عن التوقيت العالمي`
}

/** يبني جملة الافتتاح المقروءة: اسم الموقع إن وُجد، ثم خط العرض وخط الطول (بصيغة الدرجات-الدقائق-
 * الثواني المعتادة في هذا الملف)، ثم فرق التوقيت - تُقال قبل أي قراءة أخرى (راجع buildNarrationScript). */
export function buildLocationIntroArabic (location, utcOffsetHours, placeName) {
  const latWords = dmsToArabicWords(location.latDeg, 'latitude')
  const lonWords = dmsToArabicWords(location.lonEastDeg, 'longitude')
  const offsetWords = utcOffsetToArabicWords(utcOffsetHours)
  const core = `موقعكم الحالي عند خط عرض ${latWords}، وخط طول ${lonWords}، ${offsetWords}.`
  return placeName ? `${placeName}. ${core}` : core
}

/** نظير utcOffsetToArabicWords بالفرنسية */
function utcOffsetToFrenchWords (utcOffsetHours) {
  if (!Number.isFinite(utcOffsetHours)) return 'non disponible'
  if (utcOffsetHours === 0) return "sans aucun décalage par rapport au temps universel (à l'heure de Greenwich)"
  const magnitude = hoursDecimalToFrenchDuration(Math.abs(utcOffsetHours))
  return utcOffsetHours > 0
    ? `en avance de ${magnitude} sur le temps universel`
    : `en retard de ${magnitude} sur le temps universel`
}

/** نظير buildLocationIntroArabic بالفرنسية */
export function buildLocationIntroFrench (location, utcOffsetHours, placeName) {
  const latWords = dmsToFrenchWords(location.latDeg, 'latitude')
  const lonWords = dmsToFrenchWords(location.lonEastDeg, 'longitude')
  const offsetWords = utcOffsetToFrenchWords(utcOffsetHours)
  const core = `Votre position actuelle est à une latitude de ${latWords}, et une longitude de ${lonWords}, ${offsetWords}.`
  return placeName ? `${placeName}. ${core}` : core
}

/**
 * يبني نص القراءة الكامل باللغة المطلوبة (عربي افتراضيا، أو فرنسي) - نقطة الدخول الموحَّدة
 * التي يستعملها app.js، فلا يحتاج استدعاؤها إلى معرفة وجود نسختين منفصلتين داخليا. تبدأ دوما
 * بجملة الموقع/الإحداثيات/فرق التوقيت (placeName اختياري: اسم الموقع الحالي إن توفر من app.js،
 * null في وضع الإدخال اليدوي أو حين لا يتوفر اسم بعد) - بطلب المستخدم صراحة: تُذكر هذه المعطيات
 * قبل البدء في قراءة الوقت والتاريخ وبيانات الشمس والقمر.
 * @param {ReturnType<import('./engine.js').computeAll>} r
 * @param {(utcDate:Date)=>{year:number,month:number,day:number,hour:number,minute:number,second:number}} localPartsFn
 * @param {'ar'|'fr'} [lang='ar']
 * @param {string|null} [placeName=null]
 */
export function buildNarrationScript (r, localPartsFn, lang = 'ar', placeName = null) {
  const intro = lang === 'fr'
    ? buildLocationIntroFrench(r.location, r.time.utcOffsetHours, placeName)
    : buildLocationIntroArabic(r.location, r.time.utcOffsetHours, placeName)
  const body = lang === 'fr' ? buildNarrationScriptFrench(r, localPartsFn) : buildNarrationScriptArabic(r, localPartsFn)
  return intro + '\n\n' + body
}

// ------------------------- قراءة تحري الهلال (كل أيام المسح دفعة واحدة) -------------------------
// طلب المستخدم أولا: تُضاف بيانات تحري الهلال إلى القراءة الصوتية فقط حين تقع لحظة القراءة فعليا
// ضمن نافذة المسح (من مساء يوم الاقتران إلى يوم الرؤية) - عبر بوابة findCrescentDayForMoment في
// app.js/engine.js. ثم طلب المستخدم تغيير *محتوى* القراءة: لا تُقرأ بيانات "اليوم الحالي" فقط
// (كما كانت)، بل كل أيام المسح معا دفعة واحدة - بادئة بتاريخ ووقت الاقتران، ثم كل يوم بالتتابع،
// ثم خاتمة واحدة بيوم الفاتح في آخر القسم.
// طلب المستخدم أخيرا (بعد تجربة فعلية): لا تُسكَت القراءة خارج أيام المسح، بل تُقرأ بيانات أقرب
// مسح كل يوم - تماما كما تُقرأ بيانات "الاقتران القادم" (nextNewMoonSentence أعلاه) كل يوم بصرف
// النظر عن اليوم الحالي، لا فقط يوم الاقتران نفسه. فحُذفت بوابة findCrescentDayForMoment من
// engine.js كليا (كانت تُغلق القراءة في أغلب أيام الشهر بعد تضييق نافذة المسح لاحقا - انظر رأس
// crescentVisibility.js)، وأصبحت هاتان الدالتان تُستدعيان من app.js دوما عند كل بناء لنص القراءة
// (لا بشرط)، بـ survey = engine.computeCrescentSurvey(...) مباشرة - التي تُعيد دوما مسح أقرب
// اقتران لـ"الآن" (سابقا كان أو تاليا)، فلا حاجة لبوابة أصلا. لذا صيغة جملة الاقتران الافتتاحية
// (crescentConjunctionSentenceArabic/French) محايدة زمنيا عمدا (لا "كان"/"a eu lieu") لأن ذلك
// الاقتران قد يكون ماضيا أو مستقبلا نسبة لـ"الآن" بالتساوي الآن (لا ماضيا حصرا كما كان الحال وحيدا
// حين كانت البوابة تضمن وقوع "الآن" داخل نافذة المسح نفسها).

/** الجملة الافتتاحية: تاريخ ووقت الاقتران (جيومركزي) بالتوقيتين العالمي والمحلي معا - على نسق
 * nextNewMoonSentence أعلاه (الاقتران *القادم* في قسم القمر العادي)، لكن لهذا الاقتران بعينه
 * (survey.conjunction: أقرب اقتران لـ"الآن")، الذي قد يكون ماضيا أو حاضرا نسبة لـ"الآن" - فالصياغة
 * هنا محايدة زمنيا عمدا.
 * بطلب المستخدم صريحا: تُذكر السنة واسم يوم الأسبوع مع كل من التاريخين (العالمي والمحلي)، وتُذكر
 * الثواني أيضا مع الساعة والدقيقة - لا تبقى هذه اللحظة بعيدة في الدقة عن بقية اللحظات الفلكية
 * الدقيقة في القراءة الصوتية (كمواقيت الصلاة وشروق/غروب الشمس والقمر، انظر تعليق dateToClockWords
 * أعلى الملف). يوم الأسبوع العالمي محسوب من u.getUTCDay() مباشرة (صفة تقويمية للتاريخ العالمي
 * نفسه، لا علاقة لها بالتوقيت المحلي)، ويوم الأسبوع المحلي من format.weekdayIndexFromYMD على
 * التاريخ المحلي (قد يختلف يوما عن العالمي قرب منتصف الليل حسب فرق التوقيت). */
function crescentConjunctionSentenceArabic (conjunction) {
  const u = conjunction.utcDate
  const l = conjunction.local
  const utcWeekdayIdx = u.getUTCDay()
  const utcPart =
    `${format.weekdayNameArabic(utcWeekdayIdx)}، ${arabicNumberToWords(u.getUTCDate())} ${format.gregorianMonthNameArabic(u.getUTCMonth() + 1)} سنة ${arabicNumberToWords(u.getUTCFullYear())}، ` +
    `${hmsClockToArabicWords(u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds())} بالتوقيت العالمي`
  const localWeekdayIdx = format.weekdayIndexFromYMD(l.year, l.month, l.day)
  const localPart =
    `${format.weekdayNameArabic(localWeekdayIdx)}، ${arabicNumberToWords(l.day)} ${format.gregorianMonthNameArabic(l.month)} سنة ${arabicNumberToWords(l.year)}، ` +
    `${hmsClockToArabicWords(l.hour, l.minute, l.second)} بتوقيتكم المحلي`
  return `أما تحري رؤية الهلال، فأقرب اقتران فلكي (مُحاق) يقع يوم ${utcPart}، أي يوم ${localPart}.`
}

/** جملة تسمية الشهر الهجري المستطلع بهذا المسح (عربيا) - تُقرأ بعد جملة الاقتران مباشرة وقبل
 * البدء في بيانات أيام المسح، وتحمل أيضا عبارة الانتقال إليها (نُقلت من آخر جملة الاقتران
 * السابقة). الشهر المستطلع هو شهر الفاتح، أي التالي لذلك الذي يقع فيه يوم الاقتران محليا -
 * محسوب في crescentVisibility.crescentSurvey (survey.surveyedHijriYear/Month) بنفس قاعدة
 * "اقتران+غروب" المستعملة في حساب المسح نفسه، فيضمن الاتساق بين الشهر المُسمّى هنا وأيام المسح. */
function crescentSurveyedMonthSentenceArabic (survey) {
  const monthName = hijriMonthNameArabicSpoken(format.hijriMonthNameArabic(survey.surveyedHijriMonth))
  return (
    `والشهر الهجري المستطلع بهذا التحري هو شهر ${monthName} سنة ${arabicNumberToWords(survey.surveyedHijriYear)} للهجرة. ` +
    'وفيما يلي بيانات التحري من يوم الاقتران إلى يوم الرؤية:'
  )
}

/** بيانات يوم واحد من أيام المسح (عربيا) - تُستدعى مرة لكل يوم في survey.days. دورا الاقتران
 * والرؤية غير متنافيين عمدا (كما في badges بطاقة التبويب في render.js): لو تطابق يوم الاقتران
 * مع يوم الرؤية نفسه (رؤية الهلال مساء يوم الاقتران) تُذكر الصفتان معا بدل إسقاط إحداهما. يحمل
 * تاريخ كل يوم اسم يوم الأسبوع أيضا (مبدأ الاستطلاع: كل تاريخ ميلادي يُذكر معه اسم اليوم). */
function crescentDaySentenceArabic (day, idx, survey, localPartsFn) {
  const g = day.gregorian
  const weekdayIdx = format.weekdayIndexFromYMD(g.year, g.month, g.day)
  const dateWords = `${format.weekdayNameArabic(weekdayIdx)}، ${arabicNumberToWords(g.day)} ${format.gregorianMonthNameArabic(g.month)} سنة ${arabicNumberToWords(g.year)}`

  const isConjunctionDay = idx === 0
  const isSightingDay = idx === survey.sightingDayIndex
  let roleText
  if (isConjunctionDay && isSightingDay) roleText = 'وهو يوم الاقتران الفلكي نفسه، وفيه أيضا اتفق معيارا يالوب وعودة معا على إمكان الرؤية، فكان يوم الرؤية أيضا'
  else if (isConjunctionDay) roleText = 'وهو يوم الاقتران الفلكي'
  else if (isSightingDay) roleText = 'وهو يوم الرؤية، إذ اتفق فيه معيارا يالوب وعودة معا على إمكان الرؤية'
  else roleText = 'ضمن أيام تحري رؤية الهلال'

  let body = `بياناتُ يومِ ${dateWords}، ${roleText}. `

  if (day.status === 'noSunset') {
    return body + 'ولم تغرب الشمس هذا اليوم عند موقعكم، فتعذّر حساب التحري له.'
  }

  const s = day.snapshots.sunset
  body +=
    `عند الغروب، أي ${dateToClockWords(day.sunsetDate, localPartsFn)}: عُمْرُ الهلال ${hoursDecimalToArabicDuration(s.ageHours)}، ` +
    `ومُكْثُه بعد الغروب ${s.lagMinutes != null ? arabicCountedNoun(Math.round(s.lagMinutes), NOUN_FORMS.minute) : 'غير متحقق، إذ يغرب القمر قبل الشمس أو معها'}، ` +
    `وارتفاعه ${dmsToArabicWords(s.moonAltitudeDeg)}، واستطالته عن الشمس ${dmsToArabicWords(s.elongationDeg)}، ` +
    `ونسبة النور فيه ${Math.round(s.illuminatedFraction * 100)} بالمئة. `

  const s5 = day.snapshots.sunMinus5
  if (s5) {
    body +=
      `وعند كون الشمس خمس درجات تحت الأفق، أي ${dateToClockWords(day.sun5Date, localPartsFn)}: ` +
      `يكون ارتفاع القمر ${dmsToArabicWords(s5.moonAltitudeDeg)}، واستطالته ${dmsToArabicWords(s5.elongationDeg)}. `
  }

  if (day.yallop && day.odeh && day.bestTime) {
    const yVisible = day.yallop.visible ? 'مرئي' : 'غير مرئي'
    const oVisible = day.odeh.visible ? 'مرئي' : 'غير مرئي'
    body +=
      `وعند الوقت الأمثل لتقييم المعيارَيْنِ، أي ${dateToClockWords(day.bestTime, localPartsFn)}: ` +
      `نتيجة معيار يالوب هي المنطقة ${day.yallop.zone} بقيمة ${day.yallop.q.toFixed(3)}، أي ${yVisible}، ` +
      `ونتيجة معيار عودة هي المنطقة ${day.odeh.zone} بقيمة ${day.odeh.v.toFixed(2)}، أي ${oVisible}.`
  } else {
    body += 'ويغرب القمر هذا المساء قبل غروب الشمس أو معه، فلا نافذة رصد فيه، ولم تُحسب نتيجتا المعيارَيْنِ.'
  }

  return body
}

/** الخاتمة: يوم الفاتح، مرة واحدة فقط في آخر القسم كله (لا بعد كل يوم كما كانت قبل هذا التعديل) */
function crescentFatihSentenceArabic (survey) {
  if (survey.fatihDetermined) {
    const fg = survey.fatihGregorian
    const weekdayIdx = format.weekdayIndexFromYMD(fg.year, fg.month, fg.day)
    return `ويكون يوم الفاتح، أي غرة الشهر الجديد، يوم ${format.weekdayNameArabic(weekdayIdx)}، ${arabicNumberToWords(fg.day)} ${format.gregorianMonthNameArabic(fg.month)} سنة ${arabicNumberToWords(fg.year)}.`
  }
  return 'ولم تتحقق بعد رؤية متفق عليها بين المعيارَيْنِ ضمن نافذة المسح الحالية.'
}

/** يبني فقرة "تحري الهلال" الكاملة للقراءة الصوتية عربيا: جملة افتتاحية بتاريخ ووقت الاقتران،
 * ثم بيانات كل أيام المسح (survey.days كاملة - من يوم الاقتران إلى يوم الرؤية) بالتتابع، ثم
 * خاتمة واحدة بيوم الفاتح - بصرف النظر تماما عن اليوم الحالي (لا بوابة، انظر التعليق أعلى الكتلة).
 * @param {object} survey - ناتج engine.computeCrescentSurvey
 * @param {(utcDate:Date)=>object} localPartsFn
 */
export function buildCrescentNarrationArabic (survey, localPartsFn) {
  const parts = [
    crescentConjunctionSentenceArabic(survey.conjunction),
    crescentSurveyedMonthSentenceArabic(survey)
  ]
  survey.days.forEach((day, idx) => { parts.push(crescentDaySentenceArabic(day, idx, survey, localPartsFn)) })
  parts.push(crescentFatihSentenceArabic(survey))
  return parts.join('\n\n')
}

/** نظير crescentConjunctionSentenceArabic بالفرنسية - انظر تعليقها لتفصيل إضافة السنة واسم يوم
 * الأسبوع والثواني بطلب المستخدم. لا فاصلة بعد اسم اليوم بالفرنسية (خلافا للعربية) - نفس العادة
 * الإملائية الفرنسية المعتمدة أصلا في crescentDaySentenceFrench/crescentFatihSentenceFrench
 * أدناه ("lundi 12 octobre 2026" بلا فاصلة). */
function crescentConjunctionSentenceFrench (conjunction) {
  const u = conjunction.utcDate
  const l = conjunction.local
  const utcWeekdayIdx = u.getUTCDay()
  const utcPart =
    `${format.weekdayNameFrench(utcWeekdayIdx)} ${frenchNumberToWords(u.getUTCDate())} ${format.gregorianMonthNameFrench(u.getUTCMonth() + 1)} ${frenchNumberToWords(u.getUTCFullYear())}, ` +
    `à ${hmsClockToFrenchWords(u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds())} en temps universel (UTC)`
  const localWeekdayIdx = format.weekdayIndexFromYMD(l.year, l.month, l.day)
  const localPart =
    `${format.weekdayNameFrench(localWeekdayIdx)} ${frenchNumberToWords(l.day)} ${format.gregorianMonthNameFrench(l.month)} ${frenchNumberToWords(l.year)}, ` +
    `à ${hmsClockToFrenchWords(l.hour, l.minute, l.second)} à votre heure locale`
  return `Quant à l'observation du croissant lunaire, la conjonction astronomique la plus proche (nouvelle lune) a lieu le ${utcPart}, soit le ${localPart}.`
}

/** نظير crescentSurveyedMonthSentenceArabic بالفرنسية */
function crescentSurveyedMonthSentenceFrench (survey) {
  const monthName = format.hijriMonthNameFrench(survey.surveyedHijriMonth)
  return (
    `Le mois hégirien visé par cette analyse est le mois de ${monthName}, de l'année ${frenchNumberToWords(survey.surveyedHijriYear)} de l'hégire. ` +
    "Voici les données de l'analyse, du jour de la conjonction au jour de visibilité :"
  )
}

/** نظير crescentDaySentenceArabic بالفرنسية */
function crescentDaySentenceFrench (day, idx, survey, localPartsFn) {
  const g = day.gregorian
  const weekdayIdx = format.weekdayIndexFromYMD(g.year, g.month, g.day)
  const dateWords = `${format.weekdayNameFrench(weekdayIdx)} ${frenchNumberToWords(g.day)} ${format.gregorianMonthNameFrench(g.month)} ${frenchNumberToWords(g.year)}`

  const isConjunctionDay = idx === 0
  const isSightingDay = idx === survey.sightingDayIndex
  let roleText
  if (isConjunctionDay && isSightingDay) roleText = "c'est le jour de la conjonction astronomique lui-même, où les deux critères, Yallop et Odeh, se sont également accordés sur la possibilité de voir le croissant : c'est donc aussi le jour de visibilité"
  else if (isConjunctionDay) roleText = 'le jour de la conjonction astronomique'
  else if (isSightingDay) roleText = "le jour de visibilité, où les deux critères, Yallop et Odeh, se sont accordés sur la possibilité de voir le croissant"
  else roleText = "l'un des jours de l'analyse de visibilité du croissant"

  let body = `Données du ${dateWords}, ${roleText}. `

  if (day.status === 'noSunset') {
    return body + "Le Soleil ne s'est pas couché ce jour-là à votre position, l'analyse est donc impossible pour ce jour."
  }

  const s = day.snapshots.sunset
  body +=
    `Au coucher du soleil, à ${dateToClockWordsFrench(day.sunsetDate, localPartsFn)} : l'âge du croissant est de ${hoursDecimalToFrenchDuration(s.ageHours)}, ` +
    `son décalage après le coucher du soleil est de ${s.lagMinutes != null ? frenchCountedNoun(Math.round(s.lagMinutes), FRENCH_NOUN_FORMS.minute) : 'non applicable, car la Lune se couche avant le Soleil ou en même temps'}, ` +
    `sa hauteur est de ${dmsToFrenchWords(s.moonAltitudeDeg)}, son élongation par rapport au Soleil est de ${dmsToFrenchWords(s.elongationDeg)}, ` +
    `et son taux d'éclairement est de ${Math.round(s.illuminatedFraction * 100)} pour cent. `

  const s5 = day.snapshots.sunMinus5
  if (s5) {
    body +=
      `Et quand le Soleil est à cinq degrés sous l'horizon, soit à ${dateToClockWordsFrench(day.sun5Date, localPartsFn)} : ` +
      `la hauteur de la Lune est de ${dmsToFrenchWords(s5.moonAltitudeDeg)}, et son élongation de ${dmsToFrenchWords(s5.elongationDeg)}. `
  }

  if (day.yallop && day.odeh && day.bestTime) {
    const yVisible = day.yallop.visible ? 'visible' : 'non visible'
    const oVisible = day.odeh.visible ? 'visible' : 'non visible'
    body +=
      `Et au moment optimal d'évaluation des critères, à ${dateToClockWordsFrench(day.bestTime, localPartsFn)} : ` +
      `le résultat du critère de Yallop est la zone ${day.yallop.zone} avec une valeur de ${day.yallop.q.toFixed(3)}, soit ${yVisible}, ` +
      `et le résultat du critère d'Odeh est la zone ${day.odeh.zone} avec une valeur de ${day.odeh.v.toFixed(2)}, soit ${oVisible}.`
  } else {
    body += "La Lune se couche ce soir avant le coucher du soleil ou en même temps, il n'y a donc pas de fenêtre d'observation, et les deux critères n'ont pas été calculés."
  }

  return body
}

/** نظير crescentFatihSentenceArabic بالفرنسية */
function crescentFatihSentenceFrench (survey) {
  if (survey.fatihDetermined) {
    const fg = survey.fatihGregorian
    const weekdayIdx = format.weekdayIndexFromYMD(fg.year, fg.month, fg.day)
    return `Le jour d'ouverture du nouveau mois, c'est-à-dire le début du nouveau mois lunaire, est donc le ${format.weekdayNameFrench(weekdayIdx)} ${frenchNumberToWords(fg.day)} ${format.gregorianMonthNameFrench(fg.month)} ${frenchNumberToWords(fg.year)}.`
  }
  return "Aucune visibilité confirmée par les deux critères n'a encore été trouvée dans la fenêtre d'analyse actuelle."
}

/** نظير buildCrescentNarrationArabic بالفرنسية */
export function buildCrescentNarrationFrench (survey, localPartsFn) {
  const parts = [
    crescentConjunctionSentenceFrench(survey.conjunction),
    crescentSurveyedMonthSentenceFrench(survey)
  ]
  survey.days.forEach((day, idx) => { parts.push(crescentDaySentenceFrench(day, idx, survey, localPartsFn)) })
  parts.push(crescentFatihSentenceFrench(survey))
  return parts.join('\n\n')
}

/**
 * يبني فقرة تحري الهلال الكاملة (كل أيام المسح معا) باللغة المطلوبة - نقطة الدخول الموحَّدة التي
 * يستعملها app.js، بتمرير survey = engine.computeCrescentSurvey(...) مباشرة دوما (بلا شرط، انظر
 * التعليق أعلى الكتلة) لا غلاف found كما كان سابقا. تُعيد نصا فارغا فقط إن مُرِّر survey فارغ
 * (undefined/null) دفاعا، وهو لا يقع عمليا إذ computeCrescentSurvey تُعيد نتيجة صالحة دوما.
 * @param {object} survey
 * @param {(utcDate:Date)=>object} localPartsFn
 * @param {'ar'|'fr'} [lang='ar']
 */
export function buildCrescentNarration (survey, localPartsFn, lang = 'ar') {
  if (!survey) return ''
  return lang === 'fr' ? buildCrescentNarrationFrench(survey, localPartsFn) : buildCrescentNarrationArabic(survey, localPartsFn)
}

// ------------------------- النطق عبر Web Speech API (متصفح فقط) -------------------------

// الحد الأقصى الآمن لطول القطعة الواحدة المُرسَلة لمحرك النطق في نداء speak() واحد.
// السبب: محرك TextToSpeech في أندرويد يفرض حدا صارما على طول النص (TextToSpeech.getMaxSpeechInputLength()،
// عادة 4000 حرف)؛ تجاوزه يُسقط طلب النطق كليا بلا أي صوت، وفي كثير من إصدارات متصفح أندرويد بلا
// أي خطأ JS واضح يصل إلى onerror أيضا (مشكلة معروفة وموثقة في Chromium على أندرويد) - بخلاف أغلب
// محركات سطح المكتب (ويندوز/SAPI مثلا) التي لا تفرض هذا الحد عمليا فتنطق أي طول تقريبا.
// هذا يفسّر بدقة خللا ظاهره "الفرنسية لا تعمل على أندرويد بينما العربية تعمل، وكلتاهما تعمل على
// الكمبيوتر": نص القراءة الكامل المبني في reader.js (كل أقسام الواجهة مدمجة في نص واحد) أطول
// فرنسيا من عربيا للمحتوى نفسه (قياسا: نحو 4500 حرف فرنسيا مقابل نحو 3450 عربيا في حالة نموذجية) -
// فيقع العربي تحت حد أندرويد (4000) ويتجاوزه الفرنسي، فتبدو المشكلة متعلقة باللغة رغم أنها فعليا
// متعلقة بطول النص المُرسَل في نداء واحد. الحل: تقسيم النص الطويل لعدة نداءات speak متتالية (أقسام
// النص، المفصولة أصلا بسطر فارغ، أقصر بكثير من الحد - أطول قسم حاليا نحو 1750 حرفا فرنسيا) بدل
// نداء واحد بكل النص مدمجا - يعمل أيضا بلا أي تغيير محسوس على سطح المكتب (وقفة قصيرة جدا بين كل
// قسم والذي يليه، أقرب لوقفة طبيعية بين الجمل منها إلى عطل).
const MAX_UTTERANCE_CHARS = 2000

/**
 * يقسّم نصا طويلا إلى قطع أقصر لا تتجاوز maxChars، حتى لا تُرفض دفعة واحدة طويلة من محرك نطق
 * يفرض حدا على طول النص (انظر تعليق MAX_UTTERANCE_CHARS أعلاه). يُفضِّل الفصل على حدود الفقرات
 * (سطر فارغ - أقسام نص القراءة في هذا الملف مفصولة بها أصلا) لأنها نقاط وقف طبيعية مسموعة؛ فإن
 * ظلت فقرة واحدة بعد ذلك أطول من الحد (غير متوقع بمحتوى اليوم، احتياط للمستقبل) تُقسَّم إضافيا
 * على حدود الجمل (نقطة/علامة استفهام/تعجب متبوعة بفراغ، عربية أو فرنسية).
 * نص قصير أصلا (الحالة الشائعة: جملة اختبار الصوت) يُعاد كما هو بقطعة واحدة بلا أي تغيير.
 * @param {string} text
 * @param {number} [maxChars]
 * @returns {string[]}
 */
export function splitForSpeech (text, maxChars = MAX_UTTERANCE_CHARS) {
  if (!text) return []
  if (text.length <= maxChars) return [text]

  const chunks = []
  for (const para of text.split(/\n\n+/)) {
    if (!para.trim()) continue
    if (para.length <= maxChars) {
      chunks.push(para)
      continue
    }
    let current = ''
    for (const sentence of para.split(/(?<=[.!?؟])\s+/)) {
      const candidate = current ? current + ' ' + sentence : sentence
      if (candidate.length > maxChars && current) {
        chunks.push(current)
        current = sentence
      } else {
        current = candidate
      }
    }
    if (current.trim()) chunks.push(current)
  }
  return chunks
}

// تحسين أداء الصوت (بلاغ المستخدم 2026-12-08 الرابع: "يرجى تحسين أداء الصوت أكثر قدر الإمكان"):
// Web Speech API لا تكشف عن جودة الصوت الفعلية (محرك سحابي/عصبي عالي الجودة أم محرك مضغوط محلي
// آلي الطابع) - الاسم الذي يمنحه المتصفح/النظام هو الإشارة الوحيدة المتاحة أصلا. بعض الأجهزة
// (أندرويد تحديدا) تُدرج للغة واحدة عدة أصوات معا: صوتا سحابيا طبيعي النبرة (يحتاج اتصالا)
// وصوتا محليا مضغوطا (يعمل بلا اتصال لكنه أكثر آلية) - والمتصفح لا يُرتبهما بالضرورة حسب الجودة،
// فقد يُختار المضغوط تلقائيا رغم توفر الأفضل. السطور التالية تُرجِّح الأسماء الموحية بجودة أعلى
// تقريبيا فقط (لا معيار قياسيا موحدا بين المتصفحات/الأنظمة) - حياد تام (صفر) لاسم لا يطابق أيا
// من القائمتين، فلا يتغيّر ترتيبه الأصلي قط (sort مستقر/stable، قياسي من ES2019).
const HIGH_QUALITY_VOICE_NAME_HINTS = [/natural/i, /neural/i, /online/i, /enhanced/i, /premium/i, /wavenet/i, /\bgoogle\b/i]
const LOW_QUALITY_VOICE_NAME_HINTS = [/compact/i, /espeak/i, /\boffline\b/i, /\blite\b/i]

/** يُقدِّر جودة صوت نطق محتملة من اسمه فقط - ١ (أعلى)، ٠ (محايد/غير معروف)، أو ١- (أدنى). */
export function voiceQualityScore (voiceName) {
  if (!voiceName) return 0
  if (HIGH_QUALITY_VOICE_NAME_HINTS.some((re) => re.test(voiceName))) return 1
  if (LOW_QUALITY_VOICE_NAME_HINTS.some((re) => re.test(voiceName))) return -1
  return 0
}

/** يرتّب مصفوفة أصوات (SpeechSynthesisVoice) تنازليا حسب voiceQualityScore - ترتيب مستقر، فتبقى
 * الأصوات متساوية التقدير بترتيبها الأصلي (ترتيب المتصفح/النظام) فيما بينها بلا أي تغيير؛ هذا
 * احتياط تقريبي إضافي فوق اختيار المتصفح التلقائي، لا بديل عنه. */
export function sortVoicesByQuality (voices) {
  return [...voices].sort((a, b) => voiceQualityScore(b.name) - voiceQualityScore(a.name))
}

/**
 * ينطق قطعة نص واحدة عبر Web Speech API - اللبنة الأساسية التي يبنى عليها speak() أدناه.
 * المهم ألا يُخلَط نص لغة بصوت لغة أخرى (نص فرنسي بصوت عربي ينطق حروفا لا معنى لها، والعكس
 * بالعكس) - لذا يُشتق مرشَّح اختيار الصوت الاحتياطي من lang نفسها لا من افتراض ثابت.
 * @param {string} text
 * @param {{lang:string, rate:number, pitch:number, voiceNameHint?:string}} opts
 */
function speakOneUtterance (text, opts) {
  const { lang, rate, pitch, voiceNameHint } = opts
  const langPrefix = String(lang).slice(0, 2).toLowerCase()
  return new Promise((resolve, reject) => {
    const synth = window.speechSynthesis
    const utter = new window.SpeechSynthesisUtterance(text)
    utter.lang = lang
    utter.rate = rate
    utter.pitch = pitch

    const pickVoice = () => {
      const voices = synth.getVoices()
      let voice = null
      if (voiceNameHint) voice = voices.find((v) => v.name.includes(voiceNameHint))
      if (!voice) {
        // لا تفضيل مطلوب من المستخدم ("تلقائي") - نختار الأفضل تقريبا من كل أصوات هذه اللغة،
        // لا أول صوت يُصادف ترتيب المتصفح/النظام الأصلي له (انظر تعليق sortVoicesByQuality أعلاه).
        const matching = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith(langPrefix))
        voice = sortVoicesByQuality(matching)[0] || null
      }
      if (voice) utter.voice = voice
    }

    if (synth.getVoices().length > 0) {
      pickVoice()
    } else if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', pickVoice, { once: true })
    }

    utter.onend = () => resolve()
    utter.onerror = (e) => reject(e.error || e)
    synth.speak(utter)
  })
}

/**
 * ينطق نصا عبر Web Speech API إن توفرت (متصفح Chromium على ويندوز، أو متصفح أندرويد) - تعمل
 * بأي لغة يدعمها متصفح الجهاز، عربية كانت أو فرنسية. تُقسِّم النص الطويل تلقائيا إلى عدة قطع
 * (انظر splitForSpeech) تُنطَق الواحدة تلو الأخرى (لا تبدأ قطعة قبل انتهاء التي قبلها) حتى لا
 * يُرفض نداء النطق كليا على بعض متصفحات أندرويد بسبب طول النص - انظر تعليق MAX_UTTERANCE_CHARS.
 * فشل أي قطعة يوقف ما تبقى منها فورا وتُرفض الـPromise الكلية بخطأ تلك القطعة.
 * لا تأثير لها في بيئة بلا `window` (مثل بيئة الاختبار في Node) - تُرجع Promise تُرفض بهدوء.
 *
 * تُلغي أولا أي نطق سابق لم ينته بعد (speechSynthesis.speaking أو .pending) قبل البدء: نداءا
 * speak() يأتيان من مصدرين مختلفين بلا تنسيق بينهما (زر "قراءة الآن" اليدوي، والجدولة الآلية عند
 * الدقيقة 15/45 في scheduleHourlyReadings أدناه)، وWeb Speech API تُراكم طابورا بدل استبداله - فلو
 * تزامن نداءان (مثلا: ضغط الزر قريبا من إحدى علامتي الدقيقة 15/45 التي تطلق القراءة الآلية عندها) يُنطَق
 * النصان كلاهما متتاليين، وهذا يُسمَع كـ"تكرار القراءة بعد الانتهاء مباشرة" لأن محتوى النصين
 * متقارب جدا عادة (كلاهما من buildFullNarrationText بفارق ثوان). الإلغاء هنا يضمن أن كل نداء
 * speak() جديد يبدأ طابورا نظيفا خاصا به دوما - فيُستبدل أي نطق قديم متبقٍّ، ولا تتراكم القطع.
 * @param {string} text
 * @param {{lang?:string, rate?:number, pitch?:number, voiceNameHint?:string}} [opts]
 */
export function speak (text, opts = {}) {
  const { lang = 'ar-SA', rate = 0.95, pitch = 1, voiceNameHint } = opts

  if (typeof window === 'undefined' || !window.speechSynthesis) {
    return Promise.reject(new Error('Web Speech API غير متوفرة في هذه البيئة'))
  }

  const chunks = splitForSpeech(text).filter((c) => c && c.trim())
  if (chunks.length === 0) return Promise.resolve()

  const synth = window.speechSynthesis
  if (synth.speaking || synth.pending) synth.cancel()

  return chunks.reduce(
    (prevPromise, chunk) => prevPromise.then(() => speakOneUtterance(chunk, { lang, rate, pitch, voiceNameHint })),
    Promise.resolve()
  )
}

/** اسم قديم محفوظ للتوافق الخلفي (يستعمله أي كود سابق ما زال يستدعي speakArabic مباشرة) */
export function speakArabic (text, opts = {}) {
  return speak(text, { lang: 'ar-SA', ...opts })
}

// ------------------------- الجدولة التلقائية (الدقيقة 15 والدقيقة 45 من كل ساعة) -------------------------

/**
 * يُجدول قراءة تلقائية عند الدقيقة 15 والدقيقة 45 من كل ساعة (بطلب المستخدم 2026-12-09 - كانت
 * قبله عند الدقيقة 0 والدقيقة 30)، باستدعاء getTextFn() (التي يجب أن تُعيد نصا جديدا محسوبا من
 * أحدث بيانات الآن) ثم speakFn(text). تستعمل setTimeout متكررة محسوبة على حدود الساعة الفعلية
 * (أدق من setInterval الثابت، ولا تتراكم أخطاء التوقيت بمرور الوقت).
 * @param {() => string} getTextFn
 * @param {(text:string) => Promise<void>|void} speakFn
 * @returns {() => void} دالة لإيقاف الجدولة
 */
export function scheduleHourlyReadings (getTextFn, speakFn) {
  let stopped = false
  let timeoutId = null

  function msUntilNextBoundary () {
    const now = new Date()
    const next = new Date(now)
    const minute = now.getMinutes()
    if (minute < 15) {
      next.setMinutes(15, 0, 0)
    } else if (minute < 45) {
      next.setMinutes(45, 0, 0)
    } else {
      next.setHours(now.getHours() + 1, 15, 0, 0)
    }
    return next.getTime() - now.getTime()
  }

  function fireAndReschedule () {
    if (stopped) return
    try {
      const text = getTextFn()
      speakFn(text)
    } catch (e) {
      // لا نُسقط الجدولة بسبب خطأ عارض في القراءة الواحدة
      if (typeof console !== 'undefined') console.error('خطأ في القراءة الصوتية المجدولة:', e)
    }
    timeoutId = setTimeout(fireAndReschedule, msUntilNextBoundary())
  }

  timeoutId = setTimeout(fireAndReschedule, msUntilNextBoundary())

  return function stop () {
    stopped = true
    if (timeoutId) clearTimeout(timeoutId)
  }
}

export default {
  arabicNumberToWords,
  joinArabicList,
  arabicCountedNoun,
  NOUN_FORMS,
  dmsToArabicWords,
  hmsAngleToArabicWords,
  hmsClockToArabicWords,
  hoursDecimalToArabicDuration,
  frenchNumberToWords,
  joinFrenchList,
  frenchCountedNoun,
  FRENCH_NOUN_FORMS,
  dmsToFrenchWords,
  hmsAngleToFrenchWords,
  hmsClockToFrenchWords,
  hoursDecimalToFrenchDuration,
  buildNarrationScriptArabic,
  buildNarrationScriptFrench,
  buildNarrationScript,
  buildCrescentNarrationArabic,
  buildCrescentNarrationFrench,
  buildCrescentNarration,
  splitForSpeech,
  voiceQualityScore,
  sortVoicesByQuality,
  speak,
  speakArabic,
  scheduleHourlyReadings
}
