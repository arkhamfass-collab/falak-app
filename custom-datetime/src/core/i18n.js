/**
 * src/core/i18n.js
 * طبقة ترجمة الواجهة: قاموس عربي/فرنسي لكل النصوص الثابتة في index.html (عبر data-i18n
 * وdata-i18n-attr)، بالإضافة إلى العبارات التي تُبنى ديناميكيا في render.js/app.js (عناوين
 * الأقسام، رسائل تحديد الموقع، خيارات الأصوات...) بحيث تبقى الترجمتان في مكان واحد.
 *
 * التصميم: اللغة طبقة عرض بحتة - محرك الحساب (engine.js وما تحته) يبقى كما هو، يُرجع قيما
 * خاما وأسماء بكلتا اللغتين حيث يلزم (مثل phaseNameArabic/phaseNameFrench) - هذا الملف
 * مسؤول فقط عن النصوص الثابتة والقوالب، لا عن أي حساب فلكي أو شرعي.
 */

export const DEFAULT_LANG = 'ar'
export const SUPPORTED_LANGS = ['ar', 'fr']

export const STRINGS = {
  ar: {
    // عنوان مميَّز عن النسخة الأولى (لفظ "(تاريخ مخصص)" إضافي) حتى يسهل تمييز تبويبي المتصفح/
    // أيقونتي PWA عن بعضهما عند تثبيت النسختين معا على نفس الجهاز.
    'app.title': 'الحاسبة الفلكية الشرعية (تاريخ مخصص)',
    'header.locationTitle': 'الموقع الحالي',
    'header.settingsTitle': 'الإعدادات',

    // شارة الترويسة التي تظهر فقط في وضع "تاريخ ووقت محدد" (راجع app.js → updateCustomTimeBadge)
    'datetime.badgeCustom': '⏸ محسوبة عند: {datetime} — ثابتة، لا تتحدّث مع الساعة الحقيقية',

    'tabs.location': 'الموقع',
    'tabs.time': 'الصلاة والوقت',
    'tabs.sun': 'الشمس',
    'tabs.moon': 'القمر',
    'tabs.sidereal': 'الوقت النجمي',
    'tabs.qibla': 'القبلة',
    'tabs.crescent': 'تحري الهلال',

    'location.panelTitle': 'الموقع الجغرافي',
    'location.nameLabel': 'اسم الموقع',
    'location.nameNotSet': 'لم يُحدَّد (وضع الإدخال اليدوي للإحداثيات)',
    'location.latLabel': 'خط العرض',
    'location.lonLabel': 'خط الطول',
    'location.utcOffsetLabel': 'فرق التوقيت عن التوقيت العالمي',
    'location.hint': 'تُحدَّث هذه البيانات فورا عند تغيير طريقة تحديد الموقع من الإعدادات ⚙ (تحديد تلقائي، إدخال يدوي، أو اختيار مدينة)، وهي نفسها المستعملة في كل حسابات هذا التطبيق الأخرى.',

    'prayer.panelTitle': 'مواقيت الصلاة',
    'prayer.fajr': 'الفجر',
    'prayer.sunrise': 'الشروق',
    'prayer.dhuhr': 'الظهر',
    'prayer.asr': 'العصر',
    'prayer.maghrib': 'المغرب',
    'prayer.isha': 'العشاء',
    'prayer.hint': 'طريقة الحساب: فجر بزاوية {fajrAngle}، عصر بمذهب {asrMethod}، عشاء بعد المغرب بـ{ishaInfo} دقيقة. يمكن تعديل هذه القيم من الإعدادات ⚙.',
    'prayer.hintIshaAngleSuffix': '° (بزاوية)',
    'prayer.asrJumhurShort': 'الجمهور',
    'prayer.asrHanafiShort': 'الحنفية',
    'prayer.asrOptionJumhur': 'الجمهور (الشافعية/المالكية/الحنابلة)',
    'prayer.asrOptionHanafi': 'الحنفية',

    'prayer.extraGroupTitle': 'أوقات شرعية إضافية',
    'prayer.lastThirdLabel': 'بداية الثلث الأخير من الليل',
    'prayer.isfarAlaLabel': 'الإسفار الأعلى',
    'prayer.naflLabel': 'وقت حل النافلة',
    'prayer.asrMukhtarEndLabel': 'نهاية الوقت المختار للعصر',
    'prayer.extraNotTodayFallback': 'لم يقع اليوم عند موقعكم',
    'prayer.extraHint': 'الليلة الشرعية: من الغروب إلى طلوع الفجر. الإسفار الأعلى: ارتفاع الشمس ‑٦°. حل النافلة: ارتفاعها +٤° ("قيد رمح"). نهاية المختار للعصر: الظل = ظل الزوال + ضِعف طول العود. يمكن تعديل زاويتي الإسفار والنافلة من الإعدادات ⚙.',

    'common.eclLon': 'الطول البروجي',
    'common.distFromEarth': 'البعد عن الأرض',
    'common.eqGroupTitle': 'الإحداثيات الاستوائية',
    'common.ra': 'المطلع المستقيم',
    'common.dec': 'الميل',
    'common.hzGroupTitle': 'الإحداثيات الأفقية (الآن)',
    'common.altitude': 'الارتفاع',
    'common.azimuth': 'السمت',
    'common.hourAngle': 'الزاوية الساعية',
    'common.rise': 'الشروق',
    'common.set': 'الغروب',
    'common.transit': 'الزوال',
    'common.zodiacGroupTitle': 'البرج والمنزلة',
    'common.zodiacSignLabel': 'البرج',
    'common.degreeInSignLabel': 'الدرجة في البرج',
    'common.manzilLabel': 'المنزلة',
    'common.degreeInManzilLabel': 'الدرجة في المنزلة',

    'sun.panelTitle': 'بيانات الشمس',
    'sun.eclGroupTitle': 'الإحداثيات البروجية (السماوية)',
    'sun.rtsGroupTitle': 'الشروق والزوال والغروب',
    'sun.shadowGroupTitle': 'الظل (لعود ارتفاعه {gnomon} سم)',
    'sun.shadowZawalLabel': 'ظل الزوال',
    'sun.shadowNowLabel': 'ظل الوقت الحالي',
    'sun.shadowAzimuthNowLabel': 'سمت الظل الآن',
    'sun.shadowNowFallback': 'الشمس تحت الأفق',
    // مثلث الظل والقبلة (طلب المستخدم 2026-12-09، عن مشروع "الهادي الناطق" المرفق - انظر الشرح
    // الكامل في qibla.js:shadowQiblaTriangle): أربعة أعمدة جديدة مباشرة بعد سمت الظل الآن أعلاه.
    'sun.shadowQiblaLegLabel': 'طول ساق مثلث الظل والقبلة',
    'sun.shadowQiblaDistanceLabel': 'المسافة بين رأس الظل وجهة القبلة',
    'sun.shadowQiblaStandLabel': 'أين تقف لتتجه إلى القبلة',
    // بلاغ 2026-12-12: النقطة الفعلية على خط القبلة ("نقطة القبلة" أو "نظيرها" حسب standingMode)
    // تختلف عن رأس الظل نفسه بمقدار الساق (legCm) - فلا يصح تسمية رأس الظل نفسه في نص المسافة أو
    // استعماله حرفيا في توجيه الوقوف، بل يجب تسمية تلك النقطة صراحة؛ قارنّا ذلك بمشروع "الهادي
    // الناطق" (نسخة ثانية ب، دالة CalTriangleZlAndSmq) فوجدناه هناك يسمي الفرق بين الحالتين
    // ("القبلة"/"نظير القبلة") في نص المسافة، و"نقطة القبلة"/"نقطة نظير القبلة" في توجيه الوقوف -
    // نفس الفرق الذي أشار إليه المستخدم بمثاله. 'sun.shadowQiblaNorth'/'South' تحوّلتا من صيغة
    // الحال ("شمالا"/"جنوبا") إلى صيغة الإضافة ("شمالي"/"جنوبي") لأنهما تُستعملان الآن فقط ضمن
    // "{dir} الظل" (كـ"جنوبي الظل" لا "٧٩.٥سم جنوبا" كما كانتا سابقا) - منطق الإشارة (north/south)
    // نفسه بلا تغيير، فهو صحيح أصلا (تحقَّقنا من مطابقته التامة للمصدر في ٨ حالات ممكنة).
    'sun.shadowQiblaDistanceOnQibla': 'القبلة {dir} الظل ب{dist}',
    'sun.shadowQiblaDistanceOnNadir': 'نظير القبلة {dir} الظل ب{dist}',
    'sun.shadowQiblaStandOnQibla': 'اجعل نقطة القبلة أمامك والعود بينكما وأنت إلى القبلة',
    'sun.shadowQiblaStandOnNadir': 'اجعل العود أمامك ونقطة نظير القبلة بينكما وأنت إلى القبلة',
    'sun.shadowQiblaOnTarget': 'الظل على القبلة تماما',
    'sun.shadowQiblaNorth': 'شمالي',
    'sun.shadowQiblaSouth': 'جنوبي',
    'sun.dayNightGroupTitle': 'طول النهار والليل',
    'sun.dayLenLabel': 'طول النهار',
    'sun.nightLenLabel': 'طول الليل',
    'sun.auSuffix': ' و.ف',
    'sun.cmSuffix': ' سم',
    'sun.mSuffix': ' م',

    'moon.panelTitle': 'بيانات القمر',
    'moon.eclGroupTitle': 'الإحداثيات البروجية',
    'moon.eclLatLabel': 'العرض البروجي',
    // لاحقتان تُضافان بعد عنوان كل قسم في تبويب القمر (البروجي/البرج والمنزلة/الاستوائي) لتوضيح
    // الإطار الفعلي المعروض حاليا - راجع settings.moonFrame* أدناه وrenderMoon في render.js
    'moon.frameGeocentricSuffix': ' (جيومركزي)',
    'moon.frameTopocentricSuffix': ' (طوبوغرافي)',
    'moon.rtsGroupTitle': 'الشروق والعبور والغروب',
    'moon.transit': 'العبور',
    'moon.miscGroupTitle': 'المطال والعمر والبعد والطور',
    'moon.elongLabel': 'المطال (عن الشمس)',
    'moon.ageLabel': 'العمر',
    'moon.parallaxLabel': 'اختلاف المنظر الأفقي',
    'moon.semiDiameterLabel': 'نصف القطر الظاهري',
    'moon.phaseLabel': 'الطور الحالي',
    'moon.illumLabel': 'نسبة الإضاءة',
    'moon.nextNewGroupTitle': 'الاقتران القادم (المحاق)',
    'moon.nextNewUtcLabel': 'بالتوقيت العالمي UTC',
    'moon.nextNewLocalLabel': 'بالتوقيت المحلي',
    'moon.daySuffix': ' يوما',
    'moon.kmSuffix': ' كم',

    'sidereal.panelTitle': 'الوقت النجمي',
    'sidereal.gst0Label': 'GST0 — الوقت النجمي بغرينتش عند 0 سا عالمي',
    'sidereal.gstLabel': 'GST — الوقت النجمي بغرينتش الآن',
    'sidereal.lstLabel': 'LST — الوقت النجمي المحلي',
    'sidereal.hint': 'GST0 يُحسب عند منتصف الليل بالتوقيت العالمي لليوم الحالي، وGST هو امتداده الدائر مع الزمن الآن بغرينتش، وLST هو GST مضافا إليه خط طول موقعكم شرقا (بالساعات).',

    'qibla.panelTitle': 'اتجاه القبلة',
    'qibla.azimuthGroupTitle': 'سمت القبلة من موقعكم',
    'qibla.azimuthLabel': 'سمت القبلة',
    'qibla.directionLabel': 'جهة القبلة',
    'qibla.alignmentGroupTitle': 'محاذاة الشمس أو الظل للقبلة اليوم',
    'qibla.altitudeAtFacingLabel': 'ارتفاع الشمس عند الاستقبال',
    'qibla.sunTowardLabel': 'وقت اتجاه الشمس نحو القبلة',
    'qibla.shadowTowardLabel': 'وقت اتجاه الظل نحو القبلة',
    'qibla.notTodayFallback': 'لا يحدث اليوم عند موقعكم',
    'qibla.hint': 'سمت القبلة محسوب بالصيغة الكروية الدقيقة (دائرة عظمى)، لا بخط مستقيم على خريطة مسطَّحة. محاذاة الظل تعني أن ظل أي عمود عمودي يشير تماما نحو القبلة في تلك اللحظة؛ ومحاذاة الشمس تعني أنها هي نفسها في اتجاه القبلة تماما. قد لا تقع إحداهما أو كلتاهما في بعض الأيام بحسب خط العرض والفصل.',

    'crescent.panelTitle': 'تحري الهلال (معيارا يالوب وعودة)',
    'crescent.refreshBtn': '🔭 تحري الهلال الآن',
    'crescent.summaryGroupTitle': 'ملخص المسح',
    'crescent.conjunctionLabel': 'لحظة الاقتران (جيومركزي) بالتوقيت المحلي',
    'crescent.surveyedHijriMonthLabel': 'الشهر الهجري المستطلع',
    'crescent.fatihLabel': 'يوم الفاتح (غرة الشهر الجديد)',
    'crescent.fatihNotFoundText': 'لم تتحقَّق رؤية متفق عليها بين المعيارين ضمن نافذة المسح الحالية',
    'crescent.statusSummaryTemplate': 'تحقَّقت الرؤية باتفاق المعيارين (يالوب وعودة) مساء {sightDate}، فيبدأ الشهر الجديد (يوم الفاتح) في {fatihDate}.',
    'crescent.statusSummaryNotFound': 'لم تتحقَّق رؤية متفق عليها بين المعيارين ضمن نافذة المسح الحالية.',
    'crescent.badgeConjunctionDay': 'يوم الاقتران',
    'crescent.badgeSightingDay': 'يوم الرؤية (اتفاق المعيارين)',
    'crescent.statusNoSunset': 'لم تغرب الشمس هذا اليوم عند موقعكم (ارتفاع قطبي) - تعذّر حساب تحرٍّ لهذا اليوم.',
    'crescent.atSunsetTitle': 'عند الغروب ({time})',
    'crescent.atSun5Title': 'عند كون الشمس ٥° تحت الأفق ({time})',
    'crescent.bestTimeTitle': 'الوقت الأمثل لتقييم المعيارين ({time})',
    'crescent.ageLabel': 'العمر (منذ الاقتران)',
    'crescent.lagLabel': 'المكث (حتى غروب القمر)',
    'crescent.moonAltitudeLabel': 'ارتفاع القمر',
    'crescent.elongationLabel': 'الاستطالة',
    'crescent.illumLabel': 'نسبة النور',
    'crescent.hourSuffix': ' ساعة',
    'crescent.minuteSuffix': ' دقيقة',
    'crescent.yallopLabel': 'يالوب',
    'crescent.odehLabel': 'عودة',
    'crescent.criterionResultTemplate': 'المنطقة {zone} ({score}) — {visible}',
    'crescent.visibleYes': 'مرئي',
    'crescent.visibleNo': 'غير مرئي',
    'crescent.noEveningWindowHint': 'يغرب القمر قبل غروب الشمس أو معه هذا المساء - لا نافذة رصد فيه، فلا تُحسب معايير الرؤية.',
    'crescent.hint': 'يبدأ المسح مساء يوم الاقتران الفلكي (الجيومركزي)، وينتهي عند "يوم الرؤية" (أول يوم يتفق فيه معيارا يالوب وعودة معا على إمكان الرؤية - الأشد احتياطا عند اختلافهما) بلا أي تمديد بعده. تُقيَّم نتيجتا المعيارين (المنطقة وq/V) عند "الوقت الأمثل" الذي عُيِّرا عليه تجريبيا (غروب الشمس + ٤/٩ من مدة بقاء القمر فوق الأفق بعده)، بينما العمر والمكث وارتفاع القمر والاستطالة ونسبة النور تُعرض عند الغروب نفسه، مع إعادة حساب ارتفاع القمر واستطالته فقط عند كون الشمس ٥° تحت الأفق (قرب بداية الشفق). هذه تقديرات نظرية محضة من حسابات فلكية، لا تُغني عن الرصد الفعلي المتأثر أيضا بعوامل جوية (صفاء الأفق، الغبار، الرطوبة) لا تدخل في هذين المعيارين.',

    'footer.speakNow': '🔊 قراءة الآن',
    'footer.autoRead': 'القراءة الآلية عند الدقيقة ١٥ والدقيقة ٤٥ من كل ساعة',

    'settings.title': 'الإعدادات',
    'settings.languageHeading': 'اللغة',
    'settings.locationHeading': 'الموقع الجغرافي',
    'settings.locModeAuto': 'تحديد تلقائي',
    'settings.locModeManual': 'إدخال يدوي',
    'settings.locModeCity': 'اختيار مدينة',
    'settings.detectLocationBtn': '📍 تحديد الموقع تلقائيا',
    'settings.latLabel': 'خط العرض (شمالا +، جنوبا -)',
    'settings.lonLabel': 'خط الطول (شرقا +، غربا -)',
    'settings.cityModeHint': 'اختاروا مدينة من قاعدة بيانات مدن العالم (٢٠٦٨ مدينة) بكتابة اسمها أو رقمها في الجدول في الحقل أدناه، ثم اضغطوا عليها من نتائج البحث. خلافا لوضعي «تحديد تلقائي» و«إدخال يدوي» (حيث تُضبط المنطقة الزمنية دائما يدويا بشكل مستقل تماما) - اختيار مدينة هنا يضبط قسم «المنطقة الزمنية» أدناه تلقائيا أيضا من بيانات المدينة نفسها (إزاحة ثابتة عن UTC)، مع إمكانية تعديلها يدويا بعد ذلك إن أردتم.',
    'settings.citySearchLabel': 'ابحثوا بالاسم أو بالرقم في الجدول',
    'settings.citySearchPlaceholder': 'مثلا: Jakarta أو 502',
    'settings.cityNoResults': 'لا توجد نتيجة مطابقة. جرّبوا اسما آخر، أو رقما بين ١ و٢٠٦٨.',
    'settings.cityLoadError': 'تعذّر تحميل قاعدة مدن العالم (تحقّقوا من الاتصال بالإنترنت) - حاولوا مجددا، أو استعملوا الإدخال اليدوي.',
    'settings.cityResultTemplate': '{city} — {country} (رقم {number}) — {offset}',
    'settings.citySelectedNone': 'لم تُختَر أي مدينة بعد.',
    'settings.citySelectedTemplate': 'المدينة المختارة: {city} — {country} (رقم {number}) — خط العرض {lat}°، خط الطول {lon}° — {offset}',
    'settings.cityTzAutoNote': ' ضُبطت المنطقة الزمنية تلقائيا من بيانات هذه المدينة (إزاحة ثابتة عن UTC)؛ يمكنكم تعديلها يدويا من قسم «المنطقة الزمنية» أدناه إن رغبتم.',
    'settings.tzHeading': 'المنطقة الزمنية',
    'settings.tzIndependenceHint': 'تُضبط المنطقة الزمنية دائما يدويا هنا، بشكل مستقل تماما عن تحديد الموقع الجغرافي (تلقائيا كان أو يدويا) أعلاه.',
    'settings.tzModeTz': 'منطقة زمنية (تراعي التوقيت الصيفي تلقائيا)',
    'settings.tzModeOffset': 'إزاحة ثابتة عن UTC',
    'settings.tzSelectLabel': 'المنطقة الزمنية',
    'settings.tzOffsetLabel': 'الإزاحة عن UTC بالساعات',

    'settings.dateTimeHeading': 'التاريخ والوقت',
    'settings.dateTimeHint': 'اختاروا "الوقت الحالي" للحساب المستمر مع الساعة كالمعتاد، أو "تاريخ ووقت محدد" لتجميد كل الحسابات في هذه الصفحة على لحظة بعينها - تُفسَّر حسب المنطقة الزمنية المضبوطة أعلاه - لمقارنة النتائج ببرامج فلكية أو مواقيت أخرى.',
    'settings.dateTimeModeNow': 'الوقت الحالي (مستمر)',
    'settings.dateTimeModeCustom': 'تاريخ ووقت محدد (ثابت)',
    'settings.customDateLabel': 'التاريخ (بالتوقيت المحلي المضبوط أعلاه)',
    'settings.customTimeLabel': 'الوقت (بالتوقيت المحلي المضبوط أعلاه)',

    'settings.gnomonLabel': 'طول عود الظل (سم)',
    'settings.hijriHeading': 'التقويم الهجري',
    'settings.hijriMethodKuwaiti': 'التقويم الكويتي (حسابي جدولي)',
    'settings.hijriMethodUmmAlQura': 'تقويم أم القرى (الرسمي في السعودية)',
    'settings.hijriMethodAstronomical': 'تقويم فلكي محسوب (اقتران + غروب)',
    'settings.hijriMethodHint': 'التقويم الكويتي حسابي جدولي تقليدي بالتناوب بين شهور 30 و29 يوما، ولا يعتمد على رصد فلكي فعلي. تقويم أم القرى هو التقويم الرسمي المعتمد في المملكة العربية السعودية (متوفر فقط بين عامي 1318 و1500هـ، وخارج هذا المدى يُستخدم التقويم الكويتي تلقائيا بدلا عنه). التقويم الفلكي المحسوب يحسب بداية كل شهر فعليا بناء على لحظة الاقتران الفلكي للقمر وغروب الشمس في موقعكم الجغرافي. اختلاف التاريخ يوما واحدا بين الطرق الثلاث أمر طبيعي ومتوقع وليس خطأ.',

    'settings.moonFrameHeading': 'مرجع إحداثيات القمر',
    'settings.moonFrameGeocentric': 'جيومركزي (الافتراضي - مركز الأرض)',
    'settings.moonFrameTopocentric': 'طوبوغرافي (موقع الراصد - كبرنامج Sky Safari)',
    'settings.moonFrameHint': 'الإحداثيات الجيومركزية (الافتراضية) تُحسب كما لو كان الراصد في مركز الأرض، وهي القيم التقليدية في الزيجات والتقاويم الفلكية. الإحداثيات الطوبوغرافية تُصحَّح بمنظر (parallax) القمر انطلاقا من موقعكم الفعلي على سطح الأرض، وهي ما تعرضه بعض برامج الفلك مثل Sky Safari، وقد يبلغ الفرق بينهما نحو درجة تقريبا. يطال هذا الخيار الطول والعرض البروجيين والمطلع المستقيم والميل والبرج/المنزلة للقمر فقط، ولا يغيّر شيئا في الارتفاع/السمت (محسوبان دوما من موقعكم أصلا) ولا في الشروق/العبور/الغروب ولا في طور القمر وعمره وإنارته.',

    'settings.prayerHeading': 'مواقيت الصلاة',
    'settings.fajrAngleLabel': 'زاوية الفجر (تحت الأفق)',
    'settings.asrMethodLabel': 'مذهب العصر',
    'settings.ishaModeOffset': 'العشاء بعد المغرب بعدد دقائق',
    'settings.ishaModeAngle': 'العشاء بزاوية فلكية',
    'settings.ishaOffsetLabel': 'عدد الدقائق بعد المغرب',
    'settings.ishaAngleLabel': 'زاوية العشاء (تحت الأفق)',
    'settings.isfarAngleLabel': 'زاوية الإسفار الأعلى (تحت الأفق)',
    'settings.naflAltitudeLabel': 'ارتفاع حل النافلة ("قيد رمح")',
    'settings.maghribTamkinLabel': 'هامش تمكين الغروب (دقائق بعد الغروب الفلكي)',
    'settings.maghribTamkinHint': 'يؤخَّر إعلان دخول وقت المغرب بهذا القدر بعد الغروب الفلكي الخالص، احتياطا. يتأخر معه وقت العشاء بالتبعية (في وضع "مغرب+دقائق" أدناه)، لكن بداية الثلث الأخير من الليل تبقى محسوبة من الغروب الفلكي الخالص بلا هذا الهامش. اجعلوه صفرا لإلغائه (حساب فلكي خالص).',
    'settings.adhanHeading': 'الأذان',
    'settings.adhanEnabledLabel': 'تفعيل الأذان عند دخول وقت كل صلاة',
    'settings.adhanChoiceMakkah': 'أذان الكعبة المشرفة (مكة)',
    'settings.adhanChoiceEgypt': 'أذان جمهورية مصر (القاهرة - الشيخ محمد رفعت)',
    'settings.adhanChoiceQuds': 'أذان القدس (تسجيل من فلسطين)',
    'settings.testAdhanBtn': '🔊 تجربة الأذان المختار',
    'settings.tahajjudEnabledLabel': 'تنبيه أذان سادس للتهجد قبل الفجر',
    'settings.tahajjudOffsetLabel': 'عدد الدقائق قبل أذان الفجر',
    'settings.adhanHint': 'يرنّ الأذان المختار تلقائيا عند دخول كل وقت من الأوقات الخمسة (وتنبيه التهجد السادس إن فُعِّل)، بصرف النظر تماما عن نافذة القراءة الآلية أدناه (تلك خاصة بالنطق الآلي عند الدقيقة ١٥ والدقيقة ٤٥ من كل ساعة فقط، لا بالأذان). يعمل هذا ما دامت الصفحة مفتوحة فعليا على الجهاز - لا يرن والجهاز نائم أو الصفحة مغلقة. ملاحظة: أذان القدس هنا تسجيل عام من فلسطين، لا تسجيل مؤكد من المسجد الأقصى بعينه.',
    'settings.voiceHeading': 'القارئ الصوتي',
    'settings.voiceSelectLabel': 'صوت القراءة',
    'settings.voiceAutoOption': 'تلقائي (أول صوت عربي يوفّره الجهاز)',
    'settings.voiceNoneFound': 'لم يُعثر على صوت عربي مثبَّت على هذا الجهاز',
    'settings.rateLabel': 'سرعة النطق',
    'settings.testVoiceBtn': '🔊 تجربة الصوت',
    'settings.voiceTestSentence': 'هذا اختبار لجودة النطق: الساعة الآن الخامسة عشرة والنصف.',
    'settings.voiceHint': 'جودة النطق تعتمد على الصوت العربي المثبَّت على جهازكم لا على التطبيق نفسه - إن توفر أكثر من صوت عربي جرّبوها هنا واختاروا الأوضح. تقليل السرعة قد يحسّن وضوح بعض الأصوات.',
    'settings.autoReadStartLabel': 'بداية نافذة القراءة التلقائية',
    'settings.autoReadEndLabel': 'نهاية نافذة القراءة التلقائية',
    'settings.autoReadWindowHint': 'تسري على "القراءة الآلية عند الدقيقة ١٥ والدقيقة ٤٥ من كل ساعة" فقط (زر "قراءة الآن" يعمل دائما بصرف النظر عنها) - تبقى ساكتة خارج هذه النافذة الزمنية بدل القراءة طوال اليوم والليل، وتعاود القراءة تلقائيا عند دخول النافذة من جديد دون أي تدخل. اجعلا الوقتين متساويين لإلغاء القيد والقراءة طوال اليوم.',
    'settings.save': 'حفظ',
    'settings.close': 'إغلاق',

    'status.testingVoice': 'جارٍ تجربة الصوت...',
    'status.testDone': 'تمت التجربة.',
    'status.reading': 'جارٍ القراءة...',
    'status.readDone': 'تمت القراءة.',
    'status.speechFailed': 'تعذّر النطق الصوتي في هذا المتصفح.',

    'geo.notSupported': 'خدمة تحديد الموقع غير متوفرة في هذا المتصفح. استعملوا الإدخال اليدوي.',
    'geo.locating': 'جارٍ تحديد الموقع...',
    'geo.successTemplate': 'تم تحديد الموقع: {lat}°, {lon}°',
    'geo.accuracyNote': ' (نصف قطر الدقة التقديري حسب المتصفح: ~{accuracy})',
    'geo.lowAccuracyTip': ' — تلميح: دقة بهذا الاتساع تشير غالبا إلى تحديد تقريبي عبر الشبكة/الأبراج لا GPS حقيقي - إن استمرت رغم وجودكم خارج المبنى، تحقّقوا من أن إذن الموقع الممنوح لهذا المتصفح تحديدا هو "دقيق" لا "تقريبي" من إعدادات الموقع في نظام جهازكم (قد يختلف عن إذن تطبيقات أخرى مثبَّتة).',
    'geo.detectedTzNote': ' — ملاحظة: المنطقة الزمنية المكتشَفة من جهازكم هي {tz}، ولم تُطبَّق تلقائيا؛ يمكنكم ضبطها يدويا من قسم «المنطقة الزمنية» أدناه إن رغبتم.',
    'geo.resolvingPlaceName': ' — جارٍ تحديد اسم المكان...',
    'geo.placeNameCatalogNote': ' — المكان: {city}، {country} (طابقت الإحداثياتُ المكتشَفة مدينةً في قاعدة بياناتنا، رقمها {number} في الجدول).',
    'geo.placeNameNote': ' — المكان التقريبي: {place} (أقرب اسم تعرفه خدمة الترميز العكسي الخارجية - في المناطق الريفية قد يكون اسم محلة أو منطقة إدارية أوسع من قريتكم بعينها، لا اسمها الدقيق؛ الإحداثيات أعلاه تبقى الأدق دائما، ويمكن اختيار قريتكم مباشرة بدقة تامة عبر «اختيار مدينة» إن كانت موجودة في قاعدة بياناتنا).',
    'geo.errorDenied': 'تم رفض إذن الموقع. تحقّقوا من: أيقونة القفل/الموقع 🔒 بجانب شريط العنوان، ثم من صلاحية "الموقع" الممنوحة للمتصفح نفسه من إعدادات نظام الجهاز (أندرويد: الإعدادات ← التطبيقات ← المتصفح ← الأذونات ← الموقع)، وأن خدمة الموقع في النظام مفعّلة عموما. ثم أعيدوا المحاولة، أو استعملوا الإدخال اليدوي.',
    'geo.errorTimeout': 'انتهى الوقت المسموح دون نتيجة (يحدث غالبا في الأماكن المغلقة). نعاود المحاولة بدقة أقل...',
    'geo.errorUnavailable': 'تعذّر تحديد الموقع حاليا (الموضع غير متوفر). نعاود المحاولة...',
    'geo.errorGeneric': 'تعذّر تحديد الموقع ({message}). يمكنكم استعمال الإدخال اليدوي.',
    'geo.errorUnknown': 'خطأ غير معروف',
    'geo.watchdogTimeout': 'لم يستجب المتصفح لطلب الموقع لا بنجاح ولا برفض صريح — يُحتمل أن تحديد الموقع غير مسموح به في بيئة العرض هذه (مثلا صفحة مفتوحة ضمن معاينة مُضمَّنة). جرّبوا فتح الرابط في نافذة متصفح مستقلة كاملة، وتأكدوا من تفعيل خدمة الموقع للمتصفح من إعدادات النظام، أو استعملوا الإدخال اليدوي أدناه.',

    'compass.north': 'ش',
    'compass.south': 'ج',
    'compass.east': 'شرق',
    'compass.west': 'غرب'
  },

  fr: {
    'app.title': 'Calculateur astronomique des prières (date personnalisée)',
    'header.locationTitle': 'Position actuelle',
    'header.settingsTitle': 'Réglages',

    'datetime.badgeCustom': "⏸ Calculé pour : {datetime} — figé, ne suit pas l'horloge réelle",

    'tabs.location': 'Position',
    'tabs.time': 'Prière et heure',
    'tabs.sun': 'Soleil',
    'tabs.moon': 'Lune',
    'tabs.sidereal': 'Temps sidéral',
    'tabs.qibla': 'Qibla',
    'tabs.crescent': 'Observation du croissant',

    'location.panelTitle': 'Position géographique',
    'location.nameLabel': 'Nom du lieu',
    'location.nameNotSet': 'Non défini (mode de saisie manuelle des coordonnées)',
    'location.latLabel': 'Latitude',
    'location.lonLabel': 'Longitude',
    'location.utcOffsetLabel': "Décalage par rapport au temps universel",
    'location.hint': "Ces données se mettent à jour immédiatement dès que vous changez le mode de localisation dans les réglages ⚙ (détection automatique, saisie manuelle, ou choix d'une ville) ; ce sont elles qui servent à tous les autres calculs de cette application.",

    'prayer.panelTitle': 'Horaires de prière',
    'prayer.fajr': 'Fajr',
    'prayer.sunrise': 'Lever du soleil',
    'prayer.dhuhr': 'Dhuhr',
    'prayer.asr': 'Asr',
    'prayer.maghrib': 'Maghrib',
    'prayer.isha': 'Isha',
    'prayer.hint': "Méthode de calcul : Fajr à {fajrAngle}, Asr selon l'école {asrMethod}, Isha {ishaInfo} minutes après le Maghrib. Ces valeurs se modifient depuis les réglages ⚙.",
    'prayer.hintIshaAngleSuffix': '° (par angle)',
    'prayer.asrJumhurShort': 'Jumhur',
    'prayer.asrHanafiShort': 'Hanafite',
    'prayer.asrOptionJumhur': 'Jumhur (chaféite/malikite/hanbalite)',
    'prayer.asrOptionHanafi': 'Hanafite',

    'prayer.extraGroupTitle': 'Horaires chariatiques supplémentaires',
    'prayer.lastThirdLabel': 'Début du dernier tiers de la nuit',
    'prayer.isfarAlaLabel': "Isfar (clarté avancée avant l'aube)",
    'prayer.naflLabel': 'Heure de licéité de la prière surérogatoire',
    'prayer.asrMukhtarEndLabel': "Fin du temps préféré de l'Asr",
    'prayer.extraNotTodayFallback': "Ne survient pas aujourd'hui à votre position",
    'prayer.extraHint': "Nuit chariatique : du coucher du soleil au lever du Fajr. Isfar : hauteur du Soleil -6°. Licéité de la Nafl : hauteur +4° (\"qid rumh\"). Fin du temps préféré de l'Asr : ombre = ombre au méridien + deux fois la hauteur du gnomon. Les angles de l'Isfar et de la Nafl se modifient depuis les réglages ⚙.",

    'common.eclLon': 'Longitude écliptique',
    'common.distFromEarth': 'Distance à la Terre',
    'common.eqGroupTitle': 'Coordonnées équatoriales',
    'common.ra': 'Ascension droite',
    'common.dec': 'Déclinaison',
    'common.hzGroupTitle': 'Coordonnées horizontales (maintenant)',
    'common.altitude': 'Hauteur',
    'common.azimuth': 'Azimut',
    'common.hourAngle': 'Angle horaire',
    'common.rise': 'Lever',
    'common.set': 'Coucher',
    'common.transit': 'Passage au méridien',
    'common.zodiacGroupTitle': 'Signe du zodiaque et demeure lunaire',
    'common.zodiacSignLabel': 'Signe du zodiaque',
    'common.degreeInSignLabel': 'Degré dans le signe',
    'common.manzilLabel': 'Demeure lunaire (manzil)',
    'common.degreeInManzilLabel': 'Degré dans la demeure',

    'sun.panelTitle': 'Données du Soleil',
    'sun.eclGroupTitle': 'Coordonnées écliptiques (célestes)',
    'sun.rtsGroupTitle': 'Lever, passage au méridien et coucher',
    'sun.shadowGroupTitle': "Ombre (pour un gnomon de {gnomon} cm)",
    'sun.shadowZawalLabel': 'Ombre au passage au méridien',
    'sun.shadowNowLabel': 'Ombre actuelle',
    'sun.shadowAzimuthNowLabel': "Azimut de l'ombre actuelle",
    'sun.shadowNowFallback': "Le Soleil est sous l'horizon",
    'sun.shadowQiblaLegLabel': "Longueur du côté du triangle ombre-Qibla",
    'sun.shadowQiblaDistanceLabel': "Distance entre l'extrémité de l'ombre et la direction de la Qibla",
    'sun.shadowQiblaStandLabel': 'Où se tenir pour faire face à la Qibla',
    // Signalé 2026-12-12 : voir le commentaire équivalent dans le dictionnaire arabe ci-dessus.
    'sun.shadowQiblaDistanceOnQibla': "Le point de la Qibla est {dir} de l'ombre, à {dist}",
    'sun.shadowQiblaDistanceOnNadir': "Le point de l'anti-Qibla est {dir} de l'ombre, à {dist}",
    'sun.shadowQiblaStandOnQibla': "Mettez le point de la Qibla devant vous, le gnomon entre vous deux, face à la Qibla.",
    'sun.shadowQiblaStandOnNadir': "Mettez le gnomon devant vous, le point de l'anti-Qibla entre vous deux, face à la Qibla.",
    'sun.shadowQiblaOnTarget': "L'ombre indique exactement la Qibla",
    'sun.shadowQiblaNorth': 'au nord',
    'sun.shadowQiblaSouth': 'au sud',
    'sun.dayNightGroupTitle': 'Durée du jour et de la nuit',
    'sun.dayLenLabel': 'Durée du jour',
    'sun.nightLenLabel': 'Durée de la nuit',
    'sun.auSuffix': ' UA',
    'sun.cmSuffix': ' cm',
    'sun.mSuffix': ' m',

    'moon.panelTitle': 'Données de la Lune',
    'moon.eclGroupTitle': 'Coordonnées écliptiques',
    'moon.eclLatLabel': 'Latitude écliptique',
    'moon.frameGeocentricSuffix': ' (géocentrique)',
    'moon.frameTopocentricSuffix': ' (topocentrique)',
    'moon.rtsGroupTitle': 'Lever, passage au méridien et coucher',
    'moon.transit': 'Passage au méridien',
    'moon.miscGroupTitle': 'Élongation, âge, distance et phase',
    'moon.elongLabel': 'Élongation (par rapport au Soleil)',
    'moon.ageLabel': 'Âge',
    'moon.parallaxLabel': 'Parallaxe horizontale',
    'moon.semiDiameterLabel': 'Demi-diamètre apparent',
    'moon.phaseLabel': 'Phase actuelle',
    'moon.illumLabel': "Taux d'éclairement",
    'moon.nextNewGroupTitle': 'Prochaine conjonction (nouvelle lune)',
    'moon.nextNewUtcLabel': 'En temps universel (UTC)',
    'moon.nextNewLocalLabel': "À l'heure locale",
    'moon.daySuffix': ' j',
    'moon.kmSuffix': ' km',

    'sidereal.panelTitle': 'Temps sidéral',
    'sidereal.gst0Label': 'GST0 — Temps sidéral de Greenwich à 0h temps universel',
    'sidereal.gstLabel': 'GST — Temps sidéral actuel de Greenwich',
    'sidereal.lstLabel': 'LST — Temps sidéral local',
    'sidereal.hint': "GST0 est calculé à minuit temps universel du jour courant ; GST en est le prolongement continu avec le temps à Greenwich ; LST est GST additionné de la longitude est de votre position (en heures).",

    'qibla.panelTitle': 'Direction de la Qibla',
    'qibla.azimuthGroupTitle': 'Azimut de la Qibla depuis votre position',
    'qibla.azimuthLabel': 'Azimut de la Qibla',
    'qibla.directionLabel': 'Direction de la Qibla',
    'qibla.alignmentGroupTitle': "Alignement du Soleil ou de l'ombre avec la Qibla aujourd'hui",
    'qibla.altitudeAtFacingLabel': 'Hauteur du Soleil face à la Qibla',
    'qibla.sunTowardLabel': 'Heure où le Soleil fait face à la Qibla',
    'qibla.shadowTowardLabel': "Heure où l'ombre indique la Qibla",
    'qibla.notTodayFallback': "Ne se produit pas aujourd'hui à votre position",
    'qibla.hint': "L'azimut de la Qibla est calculé par la formule sphérique exacte (grand cercle), et non par une ligne droite sur une carte plane. L'alignement de l'ombre signifie que l'ombre de tout objet vertical pointe exactement vers la Qibla à cet instant ; l'alignement du Soleil signifie que le Soleil lui-même se trouve exactement dans la direction de la Qibla. L'un ou l'autre - ou les deux - peut ne pas se produire certains jours, selon la latitude et la saison.",

    'crescent.panelTitle': 'Observation du croissant (critères Yallop et Odeh)',
    'crescent.refreshBtn': '🔭 Vérifier le croissant maintenant',
    'crescent.summaryGroupTitle': "Résumé de l'analyse",
    'crescent.conjunctionLabel': 'Instant de la conjonction (géocentrique), heure locale',
    'crescent.surveyedHijriMonthLabel': "Mois hégirien visé par l'analyse",
    'crescent.fatihLabel': "Jour d'ouverture du nouveau mois",
    'crescent.fatihNotFoundText': "Aucune visibilité confirmée par les deux critères n'a été trouvée dans la fenêtre d'analyse actuelle",
    'crescent.statusSummaryTemplate': "La visibilité a été confirmée par les deux critères (Yallop et Odeh) le soir du {sightDate} ; le nouveau mois (jour d'ouverture) commence donc le {fatihDate}.",
    'crescent.statusSummaryNotFound': "Aucune visibilité confirmée par les deux critères n'a été trouvée dans la fenêtre d'analyse actuelle.",
    'crescent.badgeConjunctionDay': 'Jour de la conjonction',
    'crescent.badgeSightingDay': 'Jour de visibilité (accord des deux critères)',
    'crescent.statusNoSunset': "Le Soleil ne s'est pas couché ce jour-là à votre position (latitude polaire) - analyse impossible pour ce jour.",
    'crescent.atSunsetTitle': 'Au coucher du soleil ({time})',
    'crescent.atSun5Title': "Quand le Soleil est à 5° sous l'horizon ({time})",
    'crescent.bestTimeTitle': "Moment optimal d'évaluation des critères ({time})",
    'crescent.ageLabel': 'Âge (depuis la conjonction)',
    'crescent.lagLabel': "Décalage (jusqu'au coucher de la Lune)",
    'crescent.moonAltitudeLabel': 'Hauteur de la Lune',
    'crescent.elongationLabel': 'Élongation',
    'crescent.illumLabel': "Taux d'éclairement",
    'crescent.hourSuffix': ' h',
    'crescent.minuteSuffix': ' min',
    'crescent.yallopLabel': 'Yallop',
    'crescent.odehLabel': 'Odeh',
    'crescent.criterionResultTemplate': 'Zone {zone} ({score}) — {visible}',
    'crescent.visibleYes': 'visible',
    'crescent.visibleNo': 'non visible',
    'crescent.noEveningWindowHint': "La Lune se couche avant le coucher du soleil ou en même temps ce soir - aucune fenêtre d'observation, les critères de visibilité ne sont pas calculés.",
    'crescent.hint': "L'analyse commence le soir de la conjonction astronomique (géocentrique) et se termine au « jour de visibilité » (premier jour où les critères de Yallop et d'Odeh s'accordent tous deux sur la visibilité - l'option la plus prudente en cas de désaccord), sans aucune prolongation après lui. Les résultats des deux critères (zone et q/V) sont évalués au « moment optimal » sur lequel ils ont été calibrés empiriquement (coucher du soleil + 4/9 de la durée pendant laquelle la Lune reste au-dessus de l'horizon après lui), tandis que l'âge, le décalage, la hauteur de la Lune, l'élongation et le taux d'éclairement sont donnés au coucher du soleil lui-même, avec un nouveau calcul de la hauteur de la Lune et de son élongation uniquement lorsque le Soleil est à 5° sous l'horizon (proche du début du crépuscule). Ce ne sont que des estimations théoriques issues de calculs astronomiques ; elles ne remplacent pas l'observation réelle, qui dépend aussi de facteurs atmosphériques (clarté de l'horizon, poussière, humidité) non pris en compte par ces deux critères.",

    'footer.speakNow': '🔊 Lire maintenant',
    'footer.autoRead': 'Lecture automatique aux minutes 15 et 45 de chaque heure',

    'settings.title': 'Réglages',
    'settings.languageHeading': 'Langue',
    'settings.locationHeading': 'Position géographique',
    'settings.locModeAuto': 'Détection automatique',
    'settings.locModeManual': 'Saisie manuelle',
    'settings.locModeCity': 'Choisir une ville',
    'settings.detectLocationBtn': '📍 Détecter ma position',
    'settings.latLabel': 'Latitude (nord +, sud -)',
    'settings.lonLabel': 'Longitude (est +, ouest -)',
    'settings.cityModeHint': "Choisissez une ville dans la base de données des villes du monde (2068 villes) en tapant son nom ou son numéro dans le tableau dans le champ ci-dessous, puis en cliquant dessus parmi les résultats. Contrairement aux modes « Détection automatique » et « Saisie manuelle » (où le fuseau horaire se règle toujours manuellement, en totale indépendance) - choisir une ville ici règle aussi automatiquement la section « Fuseau horaire » ci-dessous à partir des données de la ville elle-même (décalage fixe par rapport à UTC), tout en restant modifiable manuellement ensuite si vous le souhaitez.",
    'settings.citySearchLabel': 'Recherchez par nom ou par numéro dans le tableau',
    'settings.citySearchPlaceholder': 'Par ex. : Jakarta ou 502',
    'settings.cityNoResults': "Aucun résultat. Essayez un autre nom, ou un numéro entre 1 et 2068.",
    'settings.cityLoadError': "Impossible de charger la base des villes du monde (vérifiez votre connexion Internet) - réessayez, ou utilisez la saisie manuelle.",
    'settings.cityResultTemplate': '{city} — {country} (n° {number}) — {offset}',
    'settings.citySelectedNone': "Aucune ville n'a encore été choisie.",
    'settings.citySelectedTemplate': 'Ville choisie : {city} — {country} (n° {number}) — latitude {lat}°, longitude {lon}° — {offset}',
    'settings.cityTzAutoNote': " Le fuseau horaire a été réglé automatiquement à partir des données de cette ville (décalage fixe par rapport à UTC) ; vous pouvez le modifier manuellement dans la section « Fuseau horaire » ci-dessous si vous le souhaitez.",
    'settings.tzHeading': 'Fuseau horaire',
    'settings.tzIndependenceHint': "Le fuseau horaire se règle toujours ici manuellement, indépendamment de la détection de la position géographique ci-dessus (automatique ou manuelle).",
    'settings.tzModeTz': "Fuseau horaire nommé (heure d'été gérée automatiquement)",
    'settings.tzModeOffset': 'Décalage fixe par rapport à UTC',
    'settings.tzSelectLabel': 'Fuseau horaire',
    'settings.tzOffsetLabel': 'Décalage par rapport à UTC (en heures)',

    'settings.dateTimeHeading': 'Date et heure',
    'settings.dateTimeHint': "Choisissez « Heure actuelle » pour un calcul continu comme d'habitude, ou « Date et heure précises » pour figer tous les calculs de cette page sur un instant donné - interprété selon le fuseau horaire réglé ci-dessus - afin de comparer les résultats avec d'autres logiciels astronomiques ou horaires de prière.",
    'settings.dateTimeModeNow': 'Heure actuelle (continue)',
    'settings.dateTimeModeCustom': 'Date et heure précises (figée)',
    'settings.customDateLabel': 'Date (selon le fuseau horaire réglé ci-dessus)',
    'settings.customTimeLabel': 'Heure (selon le fuseau horaire réglé ci-dessus)',

    'settings.gnomonLabel': 'Longueur du gnomon (cm)',
    'settings.hijriHeading': 'Calendrier hégirien',
    'settings.hijriMethodKuwaiti': 'Calendrier koweïtien (tabulaire)',
    'settings.hijriMethodUmmAlQura': 'Calendrier Umm al-Qura (officiel en Arabie saoudite)',
    'settings.hijriMethodAstronomical': 'Calendrier astronomique calculé (conjonction + coucher du soleil)',
    'settings.hijriMethodHint': "Le calendrier koweïtien est un calendrier tabulaire traditionnel alternant des mois de 30 et 29 jours, sans observation astronomique réelle. Le calendrier Umm al-Qura est le calendrier officiel du Royaume d'Arabie saoudite (disponible uniquement entre 1318 et 1500 AH ; en dehors de cette plage, le calendrier koweïtien est utilisé automatiquement à la place). Le calendrier astronomique calculé détermine le début de chaque mois à partir du moment réel de la conjonction lunaire et de l'heure du coucher du soleil à votre position géographique. Il est normal et attendu que la date diffère d'un jour entre ces trois méthodes - ce n'est pas une erreur.",

    'settings.moonFrameHeading': 'Référentiel des coordonnées de la Lune',
    'settings.moonFrameGeocentric': 'Géocentrique (par défaut - centre de la Terre)',
    'settings.moonFrameTopocentric': "Topocentrique (position de l'observateur - comme Sky Safari)",
    'settings.moonFrameHint': "Les coordonnées géocentriques (par défaut) sont calculées comme si l'observateur se trouvait au centre de la Terre ; ce sont les valeurs traditionnelles des éphémérides et calendriers astronomiques. Les coordonnées topocentriques sont corrigées de la parallaxe de la Lune depuis votre position réelle à la surface de la Terre, comme l'affichent certains logiciels d'astronomie tels que Sky Safari ; l'écart peut atteindre environ un degré. Cette option affecte uniquement la longitude et la latitude écliptiques, l'ascension droite, la déclinaison, ainsi que le signe du zodiaque et la demeure lunaire de la Lune ; elle ne change rien à l'altitude/azimut (déjà toujours calculés depuis votre position), ni au lever/passage au méridien/coucher, ni à la phase, l'âge ou l'illumination de la Lune.",

    'settings.prayerHeading': 'Horaires de prière',
    'settings.fajrAngleLabel': "Angle du Fajr (sous l'horizon)",
    'settings.asrMethodLabel': "École de calcul de l'Asr",
    'settings.ishaModeOffset': 'Isha un nombre de minutes après le Maghrib',
    'settings.ishaModeAngle': 'Isha selon un angle astronomique',
    'settings.ishaOffsetLabel': 'Nombre de minutes après le Maghrib',
    'settings.ishaAngleLabel': "Angle de l'Isha (sous l'horizon)",
    'settings.isfarAngleLabel': "Angle de l'Isfar supérieur (sous l'horizon)",
    'settings.naflAltitudeLabel': 'Hauteur de licéité de la Nafl ("qid rumh")',
    'settings.maghribTamkinLabel': "Marge de tamkin du coucher du soleil (minutes après le coucher astronomique)",
    'settings.maghribTamkinHint': "L'entrée du Maghrib est annoncée ce nombre de minutes après le coucher du soleil astronomique pur, par précaution. L'Isha se décale d'autant (en mode « Maghrib + minutes » ci-dessous), mais le début du dernier tiers de la nuit reste calculé depuis le coucher astronomique pur, sans cette marge. Mettez 0 pour l'annuler (calcul astronomique pur).",
    'settings.adhanHeading': 'Adhan (appel à la prière)',
    'settings.adhanEnabledLabel': "Activer l'adhan à l'entrée de chaque heure de prière",
    'settings.adhanChoiceMakkah': 'Adhan de la Mecque (Kaaba)',
    'settings.adhanChoiceEgypt': "Adhan d'Égypte (Le Caire - cheikh Mohammad Rif'at)",
    'settings.adhanChoiceQuds': 'Adhan de Jérusalem (enregistrement de Palestine)',
    'settings.testAdhanBtn': '🔊 Tester cet adhan',
    'settings.tahajjudEnabledLabel': "Alerte d'un sixième appel pour le Tahajjud avant le Fajr",
    'settings.tahajjudOffsetLabel': "Minutes avant l'adhan du Fajr",
    'settings.adhanHint': "L'adhan choisi sonne automatiquement à l'entrée de chacune des cinq heures de prière (et à l'alerte Tahajjud si activée), indépendamment de la fenêtre de lecture automatique ci-dessous (celle-ci ne concerne que la narration vocale aux minutes 15 et 45 de chaque heure, pas l'adhan). Cela fonctionne seulement tant que la page reste ouverte sur l'appareil - rien ne sonne si l'appareil est en veille ou la page fermée. Remarque : l'adhan de Jérusalem ici est un enregistrement général de Palestine, pas un enregistrement confirmé de la mosquée Al-Aqsa elle-même.",
    'settings.voiceHeading': 'Lecture vocale',
    'settings.voiceSelectLabel': 'Voix de lecture',
    'settings.voiceAutoOption': 'Automatique (première voix française disponible)',
    'settings.voiceNoneFound': "Aucune voix française installée n'a été trouvée sur cet appareil",
    'settings.rateLabel': 'Vitesse de lecture',
    'settings.testVoiceBtn': '🔊 Tester la voix',
    'settings.voiceTestSentence': "Ceci est un test de qualité vocale : il est actuellement quinze heures et demie.",
    'settings.voiceHint': "La qualité de la voix dépend de la voix française installée sur votre appareil, pas de l'application elle-même - si plusieurs voix françaises sont disponibles, essayez-les ici et choisissez la plus claire. Réduire la vitesse peut améliorer la clarté de certaines voix.",
    'settings.autoReadStartLabel': 'Début de la fenêtre de lecture automatique',
    'settings.autoReadEndLabel': 'Fin de la fenêtre de lecture automatique',
    'settings.autoReadWindowHint': "S'applique uniquement à la « lecture automatique aux minutes 15 et 45 de chaque heure » (le bouton « Lire maintenant » fonctionne toujours, quelle que soit cette fenêtre) - elle reste silencieuse en dehors de cette plage horaire au lieu de lire jour et nuit, et reprend automatiquement dès l'entrée dans la plage, sans aucune intervention. Mettez les deux heures à égalité pour supprimer la restriction et lire toute la journée.",
    'settings.save': 'Enregistrer',
    'settings.close': 'Fermer',

    'status.testingVoice': 'Test de la voix en cours...',
    'status.testDone': 'Test terminé.',
    'status.reading': 'Lecture en cours...',
    'status.readDone': 'Lecture terminée.',
    'status.speechFailed': 'La synthèse vocale a échoué dans ce navigateur.',

    'geo.notSupported': "Le service de géolocalisation n'est pas disponible dans ce navigateur. Utilisez la saisie manuelle.",
    'geo.locating': 'Détection de la position en cours...',
    'geo.successTemplate': 'Position détectée : {lat}°, {lon}°',
    'geo.accuracyNote': ' (rayon de précision estimé par le navigateur : ~{accuracy})',
    'geo.lowAccuracyTip': " — Conseil : une précision aussi large indique généralement une localisation approximative par réseau/antennes plutôt qu'un vrai GPS - si cela persiste malgré une position à l'extérieur, vérifiez que l'autorisation de localisation accordée à ce navigateur précisément est « Précise » et non « Approximative » dans les réglages de localisation de votre appareil (elle peut différer de celle d'autres applications installées).",
    'geo.detectedTzNote': ' — remarque : le fuseau horaire détecté sur votre appareil est {tz}, mais il n\'a pas été appliqué automatiquement ; réglez-le vous-même dans la section « Fuseau horaire » ci-dessous si besoin.',
    'geo.resolvingPlaceName': ' — Recherche du nom du lieu en cours...',
    'geo.placeNameCatalogNote': ' — Lieu : {city}, {country} (les coordonnées détectées correspondent à une ville de notre base de données, n°{number} du tableau).',
    'geo.placeNameNote': " — Lieu approximatif : {place} (le nom le plus proche connu du service de géocodage inversé externe - dans les zones rurales, il peut s'agir d'une localité ou zone administrative plus large que votre village précis, pas son nom exact ; les coordonnées ci-dessus restent toujours les plus fiables, et vous pouvez choisir directement votre village avec une précision totale via « Choisir une ville » s'il figure dans notre base de données).",
    'geo.errorDenied': "L'autorisation de localisation a été refusée. Vérifiez : l'icône de verrou/position 🔒 à côté de la barre d'adresse, puis l'autorisation « Position » accordée au navigateur lui-même dans les réglages système de l'appareil (Android : Paramètres ← Applications ← Navigateur ← Autorisations ← Position), et que le service de localisation du système est activé. Réessayez ensuite, ou utilisez la saisie manuelle.",
    'geo.errorTimeout': "Le délai a expiré sans résultat (fréquent en intérieur). Nouvelle tentative avec une précision réduite...",
    'geo.errorUnavailable': "Impossible de déterminer la position actuellement (position indisponible). Nouvelle tentative...",
    'geo.errorGeneric': 'Impossible de déterminer la position ({message}). Vous pouvez utiliser la saisie manuelle.',
    'geo.errorUnknown': 'erreur inconnue',
    'geo.watchdogTimeout': "Le navigateur n'a répondu ni par un succès ni par un refus explicite à la demande de position — la géolocalisation n'est peut-être pas autorisée dans ce contexte d'affichage (par exemple une page ouverte dans un aperçu intégré). Essayez d'ouvrir le lien dans une fenêtre de navigateur complète et indépendante, vérifiez que le service de localisation est activé pour le navigateur dans les réglages système, ou utilisez la saisie manuelle ci-dessous.",

    'compass.north': 'N',
    'compass.south': 'S',
    'compass.east': 'E',
    'compass.west': 'O'
  }
}

/**
 * يُرجع نص الترجمة لمفتاح key باللغة lang، مع استبدال أي عناصر نائبة {var} بقيم vars إن
 * وُجدت، ومع العودة إلى العربية فالمفتاح نفسه إن تعذّر إيجاد ترجمة (حماية من انهيار العرض
 * بسبب مفتاح ناقص بدل اختفاء النص كليا).
 * @param {string} key
 * @param {'ar'|'fr'} [lang]
 * @param {Object<string,string|number>} [vars]
 */
export function t (key, lang = DEFAULT_LANG, vars) {
  const dict = STRINGS[lang] || STRINGS[DEFAULT_LANG]
  let s = (key in dict) ? dict[key] : ((STRINGS[DEFAULT_LANG] && STRINGS[DEFAULT_LANG][key]) || key)
  if (vars) {
    s = s.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match))
  }
  return s
}

/** اتجاه الصفحة المناسب للغة (الفرنسية من اليسار لليمين، خلافا للعربية) */
export function dirForLang (lang) {
  return lang === 'fr' ? 'ltr' : 'rtl'
}

/**
 * يطبّق الترجمة على كل عناصر DOM الثابتة التي تحمل data-i18n (نص العنصر) أو data-i18n-attr
 * (خاصية أو أكثر، بصيغة "attr1:key1,attr2:key2"). لا يمسّ القيم الديناميكية (data-f) التي
 * يتولاها render.js في كل دورة تحديث.
 */
export function applyTranslations (root, lang) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.getAttribute('data-i18n'), lang)
  })
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    const spec = el.getAttribute('data-i18n-attr') || ''
    spec.split(',').forEach((pair) => {
      const [attr, key] = pair.split(':').map((x) => x && x.trim())
      if (attr && key) el.setAttribute(attr, t(key, lang))
    })
  })
}

export default { DEFAULT_LANG, SUPPORTED_LANGS, STRINGS, t, dirForLang, applyTranslations }
