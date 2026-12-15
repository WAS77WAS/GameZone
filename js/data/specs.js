/* =====================================================================
   GameZone — Specification schema (the "dictionary" of every spec).
   ---------------------------------------------------------------------
   Each comparison group (gpu, cpu, console, game …) lists sections, and
   each section lists fields. A field is described once here and every
   page (product details, compare table, charts, filters) reads it.

   field(key, English label, Arabic label, unit, better, kind)
     better:  1 = higher is better, -1 = lower is better,
              0 = no winner (different ≠ better, e.g. socket, playtime)
     kind:    "o" official specification   (manufacturer / publisher)
              "m" independently measured   (review lab / benchmark)
              "c" critic score             (keeps its original scale)
              "u" player / user score      (kept separate from critics)
              "p" community data           (e.g. HowLongToBeat averages)
              "t" catalogue fact           (release date, platforms …)
   Values in products: numbers are stored in the unit written here,
   booleans as true/false, text as strings. A missing key = Not available.
   Adding a new category = add one entry to GZ.specs + products. No other
   code has to change.
   ===================================================================== */
window.GZ = window.GZ || {};

(function () {
  "use strict";
  const HIGH = 1, LOW = -1, NONE = 0;
  const field = (key, en, ar, unit = "", better = NONE, kind = "o") => ({ key, en, ar, unit, better, kind });
  const section = (id, en, ar, fields) => ({ id, en, ar, fields });

  GZ.specs = {
    /* ---------------------------------------------------------------- GAMES */
    game: [
      section("info", "Game information", "معلومات اللعبة", [
        field("developer", "Developer", "المطوّر", "", NONE, "t"),
        field("publisher", "Publisher", "الناشر", "", NONE, "t"),
        field("engine", "Game engine", "محرك اللعبة", "", NONE, "t"),
        field("released", "First release", "تاريخ الإصدار الأول", "", NONE, "t"),
        field("pcReleased", "PC release (Steam)", "تاريخ الإصدار على PC (Steam)", "", NONE, "o"),
        field("genreText", "Genre", "النوع", "", NONE, "t"),
        field("platformText", "Platforms", "المنصات", "", NONE, "t"),
        field("editions", "Editions", "الإصدارات", "", NONE, "t"),
        field("ageRating", "Age rating", "التصنيف العمري", "", NONE, "t"),
        field("languages", "Supported languages (Steam)", "عدد اللغات المدعومة (Steam)", "", HIGH, "o"),
        field("arabicInterface", "Arabic interface", "واجهة عربية", "", HIGH, "o"),
        field("arabicSubtitles", "Arabic subtitles", "ترجمة عربية", "", HIGH, "o"),
        field("arabicAudio", "Arabic voice acting", "دبلجة عربية", "", HIGH, "o"),
        field("storageGb", "PC storage required", "مساحة التخزين على PC", "GB", NONE, "o"),
      ]),
      section("playtime", "Playtime (HowLongToBeat)", "مدة اللعب (HowLongToBeat)", [
        field("main", "Main story", "القصة الرئيسية", "h", NONE, "p"),
        field("extras", "Main + extras", "القصة + المحتوى الجانبي", "h", NONE, "p"),
        field("complete", "Completionist", "الإكمال 100%", "h", NONE, "p"),
        field("allStyles", "All play styles", "متوسط جميع الأساليب", "h", NONE, "p"),
      ]),
      section("critics", "Critic reviews", "تقييمات النقاد", [
        field("metacritic", "Metacritic Metascore", "Metacritic للنقاد", "/100", HIGH, "c"),
        field("opencritic", "OpenCritic — critics recommend", "OpenCritic — نسبة النقاد الذين يوصون بها", "%", HIGH, "c"),
        field("ign", "IGN", "IGN", "/10", HIGH, "c"),
        field("gamespot", "GameSpot", "GameSpot", "/10", HIGH, "c"),
        field("pcgamer", "PC Gamer", "PC Gamer", "/100", HIGH, "c"),
        field("eurogamer", "Eurogamer", "Eurogamer", "/5", HIGH, "c"),
      ]),
      section("players", "Player reviews", "تقييمات اللاعبين", [
        field("steamPositive", "Steam positive reviews (English)", "مراجعات Steam الإيجابية (الإنجليزية)", "%", HIGH, "u"),
        field("steamReviews", "Steam user recommendations (count)", "عدد توصيات مستخدمي Steam", "", NONE, "u"),
        field("steamSummary", "Steam summary", "ملخص Steam", "", NONE, "u"),
      ]),
      section("features", "Game features", "خصائص اللعبة", [
        field("singlePlayer", "Single player", "لعب فردي", "", NONE, "o"),
        field("multiplayer", "Online multiplayer", "متعدد اللاعبين", "", NONE, "o"),
        field("onlineCoop", "Online co-op", "تعاوني عبر الإنترنت", "", NONE, "o"),
        field("localCoop", "Local co-op", "تعاوني محلي", "", NONE, "o"),
        field("splitScreen", "Split screen", "تقسيم الشاشة", "", NONE, "o"),
        field("crossplay", "Crossplay", "لعب مشترك بين المنصات", "", NONE, "o"),
        field("openWorld", "Open world", "عالم مفتوح", "", NONE, "t"),
        field("storyMode", "Story campaign", "حملة قصصية", "", NONE, "t"),
        field("newGamePlus", "New Game Plus", "New Game Plus", "", NONE, "t"),
        field("controller", "Controller support (PC)", "دعم يد التحكم (PC)", "", NONE, "o"),
        field("achievements", "Steam achievements", "إنجازات Steam", "", NONE, "o"),
        field("dlc", "Paid DLC / expansions", "محتوى إضافي مدفوع", "", NONE, "o"),
        field("microtransactions", "In-game purchases", "مشتريات داخل اللعبة", "", NONE, "o"),
        field("drm", "DRM / account", "حماية DRM / الحساب", "", NONE, "o"),
      ]),
      section("tech", "PC & technical features", "الخصائص التقنية وPC", [
        field("rayTracing", "Ray tracing", "تتبع الأشعة", "", NONE, "o"),
        field("pathTracing", "Path tracing", "تتبع المسار", "", NONE, "o"),
        field("dlss", "NVIDIA DLSS", "NVIDIA DLSS", "", NONE, "o"),
        field("fsr", "AMD FSR", "AMD FSR", "", NONE, "o"),
        field("xess", "Intel XeSS", "Intel XeSS", "", NONE, "o"),
        field("pcMin", "Minimum PC (Steam)", "الحد الأدنى PC", "", NONE, "o"),
        field("pcRec", "Recommended PC (Steam)", "المواصفات الموصى بها PC", "", NONE, "o"),
      ]),
    ],

    /* ------------------------------------------- CONSOLES & HANDHELDS */
    console: [
      section("overview", "Overview", "نظرة عامة", [
        field("released", "Release date", "تاريخ الإصدار", "", NONE, "t"),
        field("msrpUsd", "Launch price (US)", "سعر الإطلاق (أمريكا)", "USD", NONE, "o"),
        field("formFactor", "Form factor", "نوع الجهاز", "", NONE, "t"),
        field("os", "Operating system", "نظام التشغيل", "", NONE, "o"),
      ]),
      section("cpu", "CPU", "المعالج CPU", [
        field("cpu", "Processor", "المعالج", "", NONE, "o"),
        field("cpuArch", "CPU architecture", "معمارية المعالج", "", NONE, "o"),
        field("cpuCores", "CPU cores", "أنوية المعالج", "", HIGH, "o"),
        field("cpuThreads", "CPU threads", "مسارات المعالج", "", HIGH, "o"),
        field("cpuClock", "CPU max clock", "أقصى تردد للمعالج", "GHz", HIGH, "o"),
      ]),
      section("gpu", "GPU", "الرسوميات GPU", [
        field("gpuArch", "GPU architecture", "معمارية الرسوميات", "", NONE, "o"),
        field("gpuCu", "Compute units", "وحدات الحوسبة", "", HIGH, "o"),
        field("gpuClock", "GPU max clock", "أقصى تردد للرسوميات", "MHz", HIGH, "o"),
        field("tflops", "FP32 compute (theoretical)", "القدرة الحسابية النظرية FP32", "TFLOPS", HIGH, "o"),
        field("rayTracing", "Hardware ray tracing", "تتبع الأشعة بالعتاد", "", NONE, "o"),
        field("upscaling", "Upscaling technology", "تقنية رفع الدقة", "", NONE, "o"),
      ]),
      section("memory", "Memory", "الذاكرة", [
        field("ram", "Memory", "الذاكرة", "GB", HIGH, "o"),
        field("ramType", "Memory type", "نوع الذاكرة", "", NONE, "o"),
        field("memBandwidth", "Memory bandwidth", "عرض نطاق الذاكرة", "GB/s", HIGH, "o"),
        field("unifiedMemory", "Unified memory", "ذاكرة موحدة", "", NONE, "o"),
      ]),
      section("storage", "Storage", "التخزين", [
        field("storage", "Built-in storage", "التخزين الداخلي", "GB", HIGH, "o"),
        field("storageUsable", "Usable storage", "المساحة المتاحة للمستخدم", "GB", HIGH, "m"),
        field("storageType", "Storage type", "نوع التخزين", "", NONE, "o"),
        field("storageRead", "Raw read speed", "سرعة القراءة الخام", "MB/s", HIGH, "o"),
        field("expansion", "Storage expansion", "توسعة التخزين", "", NONE, "o"),
        field("disc", "Disc drive", "مشغل الأقراص", "", NONE, "o"),
      ]),
      section("output", "Display & output", "العرض والإخراج", [
        field("maxOutput", "Max video output", "أقصى دقة إخراج", "", NONE, "o"),
        field("maxFps", "Max frame rate output", "أقصى معدل إطارات", "Hz", HIGH, "o"),
        field("vrr", "VRR", "VRR", "", NONE, "o"),
        field("hdr", "HDR", "HDR", "", NONE, "o"),
        field("hdmi", "HDMI", "HDMI", "", NONE, "o"),
      ]),
      section("handheld", "Handheld screen & battery", "الشاشة والبطارية (محمول)", [
        field("screenSize", "Screen size", "حجم الشاشة", "in", NONE, "o"),
        field("screenRes", "Screen resolution", "دقة الشاشة", "", NONE, "o"),
        field("screenType", "Screen type", "نوع الشاشة", "", NONE, "o"),
        field("screenHz", "Screen refresh rate", "معدل تحديث الشاشة", "Hz", HIGH, "o"),
        field("battery", "Battery capacity", "سعة البطارية", "Wh", HIGH, "o"),
        field("batteryLife", "Battery life (official range)", "عمر البطارية (رسمي)", "", NONE, "o"),
        field("tdpModes", "Power / TDP modes", "أوضاع الطاقة TDP", "", NONE, "o"),
      ]),
      section("physical", "Hardware & connectivity", "العتاد والاتصال", [
        field("weight", "Weight", "الوزن", "g", LOW, "o"),
        field("dimensions", "Dimensions", "الأبعاد", "", NONE, "o"),
        field("powerSupply", "Power supply rating", "قدرة مزود الطاقة", "W", NONE, "o"),
        field("ports", "Ports", "المنافذ", "", NONE, "o"),
        field("wifi", "Wi-Fi", "Wi-Fi", "", NONE, "o"),
        field("bluetooth", "Bluetooth", "Bluetooth", "", NONE, "o"),
      ]),
      section("ecosystem", "Library & services", "المكتبة والخدمات", [
        field("backCompat", "Backward compatibility", "التوافق مع الأجيال السابقة", "", NONE, "o"),
        field("subscriptions", "Subscriptions", "الاشتراكات", "", NONE, "o"),
        field("exclusives", "Notable exclusives", "أبرز الحصريات", "", NONE, "t"),
      ]),
    ],

    /* ------------------------------------------------------ GRAPHICS CARDS */
    gpu: [
      section("overview", "Overview", "نظرة عامة", [
        field("arch", "Architecture", "المعمارية", "", NONE, "o"),
        field("chip", "GPU chip", "الشريحة", "", NONE, "o"),
        field("process", "Manufacturing process", "دقة التصنيع", "", NONE, "o"),
        field("released", "Release date", "تاريخ الإصدار", "", NONE, "t"),
        field("msrpUsd", "Launch MSRP (US)", "سعر الإطلاق الرسمي (أمريكا)", "USD", NONE, "o"),
      ]),
      section("cores", "Cores & clocks", "الأنوية والترددات", [
        field("shaders", "Shading units (CUDA / Stream / Xe)", "وحدات التظليل", "", HIGH, "o"),
        field("computeUnits", "SMs / CUs / Xe-cores", "وحدات الحوسبة", "", HIGH, "o"),
        field("rtCores", "RT cores / accelerators", "أنوية تتبع الأشعة", "", HIGH, "o"),
        field("baseClock", "Base clock", "التردد الأساسي", "MHz", HIGH, "o"),
        field("boostClock", "Boost clock", "تردد التعزيز", "MHz", HIGH, "o"),
        field("fp32", "FP32 compute (theoretical)", "القدرة الحسابية FP32 (نظرية)", "TFLOPS", HIGH, "o"),
      ]),
      section("memory", "Memory", "الذاكرة", [
        field("vram", "VRAM", "ذاكرة الفيديو", "GB", HIGH, "o"),
        field("memType", "Memory type", "نوع الذاكرة", "", NONE, "o"),
        field("memSpeed", "Memory speed", "سرعة الذاكرة", "Gbps", HIGH, "o"),
        field("memBus", "Memory bus", "ناقل الذاكرة", "bit", HIGH, "o"),
        field("bandwidth", "Memory bandwidth", "عرض نطاق الذاكرة", "GB/s", HIGH, "o"),
        field("cache", "L2 / Infinity Cache", "الذاكرة المخبئية L2 / Infinity", "MB", HIGH, "o"),
      ]),
      section("features", "Features", "التقنيات", [
        field("upscaling", "Upscaling", "رفع الدقة", "", NONE, "o"),
        field("frameGen", "Frame generation", "توليد الإطارات", "", NONE, "o"),
        field("multiFrameGen", "Multi frame generation", "توليد إطارات متعددة", "", NONE, "o"),
        field("encoder", "Video encoder", "مشفّر الفيديو", "", NONE, "o"),
        field("av1", "AV1 encode", "ترميز AV1", "", NONE, "o"),
      ]),
      section("board", "Power & board", "الطاقة واللوحة", [
        field("tbp", "Total board power", "استهلاك الطاقة", "W", LOW, "o"),
        field("psu", "Recommended PSU", "مزود الطاقة الموصى به", "W", LOW, "o"),
        field("powerConn", "Power connectors", "موصلات الطاقة", "", NONE, "o"),
        field("pcie", "PCIe interface", "واجهة PCIe", "", NONE, "o"),
        field("outputs", "Display outputs", "منافذ العرض", "", NONE, "o"),
        field("length", "Reference card length", "طول البطاقة المرجعية", "mm", NONE, "o"),
        field("slots", "Slot width", "عرض الفتحات", "", NONE, "o"),
      ]),
      /* The card in the photo is often a board-partner model (ASUS, Gigabyte,
         Sapphire …). Its own values are kept apart from the GPU-chip values
         above so a factory overclock is never mistaken for the reference. */
      section("partner", "Pictured partner card", "نسخة الشركة المصنّعة (في الصورة)", [
        field("partnerModel", "Exact card model", "الموديل الدقيق للبطاقة", "", NONE, "o"),
        field("partnerBoost", "Partner boost clock", "تردد التعزيز لنسخة الشركة", "MHz", HIGH, "o"),
        field("partnerPower", "Partner board power", "طاقة بطاقة الشركة", "W", LOW, "o"),
        field("partnerConn", "Partner power connectors", "موصلات طاقة نسخة الشركة", "", NONE, "o"),
        field("partnerLength", "Partner card length", "طول بطاقة الشركة", "mm", NONE, "o"),
        field("partnerSlots", "Partner slot width", "عرض فتحات بطاقة الشركة", "", NONE, "o"),
        field("partnerCooling", "Cooler", "نظام التبريد", "", NONE, "o"),
      ]),
    ],

    /* ----------------------------------------------------------- PROCESSORS */
    cpu: [
      section("overview", "Overview", "نظرة عامة", [
        field("arch", "Architecture", "المعمارية", "", NONE, "o"),
        field("codename", "Codename", "الاسم الرمزي", "", NONE, "o"),
        field("process", "Manufacturing process", "دقة التصنيع", "", NONE, "o"),
        field("socket", "Socket", "المقبس", "", NONE, "o"),
        field("released", "Release date", "تاريخ الإصدار", "", NONE, "t"),
        field("msrpUsd", "Launch price (US)", "سعر الإطلاق (أمريكا)", "USD", NONE, "o"),
      ]),
      section("cores", "Cores & clocks", "الأنوية والترددات", [
        field("cores", "Cores", "الأنوية", "", HIGH, "o"),
        field("threads", "Threads", "المسارات", "", HIGH, "o"),
        field("pCores", "Performance cores", "أنوية الأداء", "", HIGH, "o"),
        field("eCores", "Efficiency cores", "أنوية الكفاءة", "", NONE, "o"),
        field("baseClock", "Base clock", "التردد الأساسي", "GHz", HIGH, "o"),
        field("boostClock", "Max boost clock", "أقصى تردد", "GHz", HIGH, "o"),
      ]),
      section("cache", "Cache", "الذاكرة المخبئية", [
        field("l2", "L2 cache (total)", "ذاكرة L2", "MB", HIGH, "o"),
        field("l3", "L3 cache", "ذاكرة L3", "MB", HIGH, "o"),
      ]),
      section("platform", "Platform", "المنصة", [
        field("memSupport", "Memory support", "الذاكرة المدعومة", "", NONE, "o"),
        field("memSpeed", "Max official memory speed", "أقصى سرعة ذاكرة رسمية", "MT/s", HIGH, "o"),
        field("pcie", "PCIe support", "دعم PCIe", "", NONE, "o"),
        field("igpu", "Integrated graphics", "رسوميات مدمجة", "", NONE, "o"),
        field("unlocked", "Unlocked multiplier", "قابل لكسر السرعة", "", NONE, "o"),
      ]),
      section("power", "Power & thermals", "الطاقة والحرارة", [
        field("tdp", "TDP / base power", "TDP / الطاقة الأساسية", "W", LOW, "o"),
        field("maxPower", "Max turbo / PPT power", "أقصى طاقة", "W", LOW, "o"),
        field("tjmax", "Max operating temperature", "أقصى حرارة تشغيل", "°C", NONE, "o"),
      ]),
    ],

    /* -------------------------------------------------------------- MONITORS */
    monitor: [
      section("panel", "Panel", "اللوحة", [
        field("size", "Screen size", "حجم الشاشة", "in", NONE, "o"),
        field("resolution", "Resolution", "الدقة", "", NONE, "o"),
        field("refresh", "Max refresh rate", "أقصى معدل تحديث", "Hz", HIGH, "o"),
        field("panel", "Panel technology", "تقنية اللوحة", "", NONE, "o"),
        field("aspect", "Aspect ratio", "نسبة العرض", "", NONE, "o"),
        field("curve", "Flat / curved", "مسطحة / منحنية", "", NONE, "o"),
        field("coating", "Screen coating", "طلاء الشاشة", "", NONE, "o"),
        field("ppi", "Pixel density", "كثافة البكسل", "PPI", HIGH, "o"),
        field("response", "Response time (GtG, claimed)", "زمن الاستجابة (معلن)", "ms", LOW, "o"),
      ]),
      section("image", "Picture quality", "جودة الصورة", [
        field("brightness", "Brightness (SDR, typical)", "السطوع SDR", "nits", HIGH, "o"),
        field("brightnessHdr", "Peak brightness (HDR)", "ذروة السطوع HDR", "nits", HIGH, "o"),
        field("contrast", "Contrast ratio", "نسبة التباين", "", NONE, "o"),
        field("gamut", "Color gamut", "نطاق الألوان", "", NONE, "o"),
        field("hdr", "HDR certification", "شهادة HDR", "", NONE, "o"),
      ]),
      section("sync", "Adaptive sync", "المزامنة التكيفية", [
        field("vrr", "VRR", "VRR", "", NONE, "o"),
        field("freesync", "AMD FreeSync", "AMD FreeSync", "", NONE, "o"),
        field("gsync", "NVIDIA G-SYNC", "NVIDIA G-SYNC", "", NONE, "o"),
      ]),
      section("io", "Connectivity", "المنافذ", [
        field("hdmi", "HDMI", "HDMI", "", NONE, "o"),
        field("displayPort", "DisplayPort", "DisplayPort", "", NONE, "o"),
        field("usbc", "USB-C", "USB-C", "", NONE, "o"),
      ]),
      section("other", "Care & warranty", "الحماية والضمان", [
        field("oledCare", "OLED care features", "ميزات حماية OLED", "", NONE, "o"),
        field("warranty", "Warranty", "الضمان", "", NONE, "o"),
        field("released", "Release year", "سنة الإصدار", "", NONE, "t"),
      ]),
    ],

    /* ------------------------------------------------------------ CONTROLLERS */
    controller: [
      section("overview", "Overview", "نظرة عامة", [
        field("platforms", "Compatible platforms", "المنصات المتوافقة", "", NONE, "o"),
        field("connection", "Connection", "الاتصال", "", NONE, "o"),
        field("released", "Release date", "تاريخ الإصدار", "", NONE, "t"),
      ]),
      section("input", "Sticks & triggers", "العصي والأزرار", [
        field("sticks", "Stick sensor technology", "تقنية حساسات العصي", "", NONE, "o"),
        field("adaptiveTriggers", "Adaptive triggers", "أزرار تكيفية", "", NONE, "o"),
        field("triggerStops", "Trigger stops", "أقفال الأزرار الخلفية", "", NONE, "o"),
        field("backButtons", "Back buttons / paddles", "أزرار خلفية", "", HIGH, "o"),
        field("haptics", "Haptics", "الاهتزاز", "", NONE, "o"),
        field("polling", "Polling rate (max)", "معدل الاستطلاع", "Hz", HIGH, "o"),
      ]),
      section("power", "Battery & build", "البطارية والتصميم", [
        field("batteryLife", "Battery life (official)", "عمر البطارية (رسمي)", "h", HIGH, "o"),
        field("battery", "Power source", "مصدر الطاقة", "", NONE, "o"),
        field("weight", "Weight", "الوزن", "g", LOW, "o"),
        field("audio", "Audio jack / speaker", "منفذ الصوت والسماعة", "", NONE, "o"),
      ]),
    ],

    /* --------------------------------------------------------------- HEADSETS */
    headset: [
      section("overview", "Overview", "نظرة عامة", [
        field("platforms", "Compatible platforms", "المنصات المتوافقة", "", NONE, "o"),
        field("connection", "Connection", "الاتصال", "", NONE, "o"),
        field("wireless", "Wireless technology", "التقنية اللاسلكية", "", NONE, "o"),
        field("released", "Release date", "تاريخ الإصدار", "", NONE, "t"),
      ]),
      section("audio", "Audio", "الصوت", [
        field("driver", "Driver size", "حجم السماعة", "mm", NONE, "o"),
        field("frequency", "Frequency response", "الاستجابة الترددية", "", NONE, "o"),
        field("surround", "Surround / spatial audio", "الصوت المحيطي", "", NONE, "o"),
        field("anc", "Active noise cancelling", "عزل الضوضاء النشط", "", NONE, "o"),
        field("mic", "Microphone", "الميكروفون", "", NONE, "o"),
      ]),
      section("power", "Battery & build", "البطارية والتصميم", [
        field("batteryLife", "Battery life (official, max)", "عمر البطارية (رسمي)", "h", HIGH, "o"),
        field("weight", "Weight", "الوزن", "g", LOW, "o"),
      ]),
    ],

    /* ------------------------------------------------------------------ MICE */
    mouse: [
      section("sensor", "Sensor", "الحساس", [
        field("sensor", "Sensor", "الحساس", "", NONE, "o"),
        field("dpi", "Max DPI", "أقصى DPI", "", HIGH, "o"),
        field("polling", "Max polling rate", "أقصى معدل استطلاع", "Hz", HIGH, "o"),
        field("ips", "Max tracking speed", "أقصى سرعة تتبع", "IPS", HIGH, "o"),
      ]),
      section("build", "Build", "التصميم", [
        field("weight", "Weight", "الوزن", "g", LOW, "o"),
        field("shape", "Shape", "الشكل", "", NONE, "o"),
        field("buttons", "Programmable buttons", "الأزرار القابلة للبرمجة", "", NONE, "o"),
        field("switches", "Switches", "المفاتيح", "", NONE, "o"),
      ]),
      section("power", "Connection & battery", "الاتصال والبطارية", [
        field("connection", "Connection", "الاتصال", "", NONE, "o"),
        field("batteryLife", "Battery life (official)", "عمر البطارية (رسمي)", "h", HIGH, "o"),
        field("released", "Release date", "تاريخ الإصدار", "", NONE, "t"),
      ]),
    ],

    /* ------------------------------------------------------------- KEYBOARDS */
    keyboard: [
      section("switch", "Switches", "المفاتيح", [
        field("switchType", "Switch type", "نوع المفاتيح", "", NONE, "o"),
        field("hallEffect", "Magnetic / Hall effect", "مفاتيح مغناطيسية", "", NONE, "o"),
        field("rapidTrigger", "Rapid Trigger", "Rapid Trigger", "", NONE, "o"),
        field("actuation", "Actuation point", "نقطة التفعيل", "", NONE, "o"),
        field("hotSwap", "Hot-swappable", "قابلة للاستبدال", "", NONE, "o"),
      ]),
      section("layout", "Layout & features", "التخطيط والمزايا", [
        field("layout", "Layout", "التخطيط", "", NONE, "o"),
        field("polling", "Max polling rate", "أقصى معدل استطلاع", "Hz", HIGH, "o"),
        field("rgb", "RGB lighting", "إضاءة RGB", "", NONE, "o"),
        field("connection", "Connection", "الاتصال", "", NONE, "o"),
        field("batteryLife", "Battery life (official)", "عمر البطارية (رسمي)", "h", HIGH, "o"),
        field("weight", "Weight", "الوزن", "g", NONE, "o"),
        field("released", "Release date", "تاريخ الإصدار", "", NONE, "t"),
      ]),
    ],

    /* ------------------------------------------------------------------- RAM */
    ram: [
      section("kit", "Kit", "الطقم", [
        field("capacity", "Kit capacity", "سعة الطقم", "GB", HIGH, "o"),
        field("modules", "Modules", "عدد الشرائح", "", NONE, "o"),
        field("ddr", "Generation", "الجيل", "", NONE, "o"),
        field("formFactor", "Form factor", "الشكل", "", NONE, "o"),
      ]),
      section("timing", "Speed & latency", "السرعة والاستجابة", [
        field("speed", "Rated speed", "السرعة", "MT/s", HIGH, "o"),
        field("cas", "CAS latency", "زمن CAS", "CL", LOW, "o"),
        field("timings", "Timings", "التوقيتات", "", NONE, "o"),
        field("latencyNs", "First-word latency (calculated)", "زمن الاستجابة (محسوب)", "ns", LOW, "o"),
        field("voltage", "Voltage", "الجهد", "V", NONE, "o"),
      ]),
      section("profiles", "Profiles & compatibility", "الملفات والتوافق", [
        field("xmp", "Intel XMP", "Intel XMP", "", NONE, "o"),
        field("expo", "AMD EXPO", "AMD EXPO", "", NONE, "o"),
        field("rgb", "RGB lighting", "إضاءة RGB", "", NONE, "o"),
        field("heightMm", "Module height", "ارتفاع الشريحة", "mm", NONE, "o"),
      ]),
    ],

    /* ------------------------------------------------------------------- SSD */
    ssd: [
      section("drive", "Drive", "القرص", [
        field("capacity", "Capacity", "السعة", "GB", HIGH, "o"),
        field("interface", "Interface", "الواجهة", "", NONE, "o"),
        field("formFactor", "Form factor", "الشكل", "", NONE, "o"),
        field("nand", "NAND type", "نوع الذاكرة NAND", "", NONE, "o"),
        field("controller", "Controller", "المتحكم", "", NONE, "o"),
        field("dram", "DRAM cache", "ذاكرة DRAM مؤقتة", "", NONE, "o"),
      ]),
      section("speed", "Rated performance", "الأداء المعلن", [
        field("read", "Sequential read", "القراءة المتتابعة", "MB/s", HIGH, "o"),
        field("write", "Sequential write", "الكتابة المتتابعة", "MB/s", HIGH, "o"),
        field("randRead", "Random read (4K)", "القراءة العشوائية", "K IOPS", HIGH, "o"),
        field("randWrite", "Random write (4K)", "الكتابة العشوائية", "K IOPS", HIGH, "o"),
      ]),
      section("endurance", "Endurance", "التحمل", [
        field("tbw", "Endurance (TBW)", "التحمل TBW", "TB", HIGH, "o"),
        field("warranty", "Warranty", "الضمان", "years", HIGH, "o"),
        field("ps5", "PS5 compatible", "متوافق مع PS5", "", NONE, "o"),
      ]),
    ],

    /* ----------------------------------------------------------- MOTHERBOARDS */
    motherboard: [
      section("platform", "Platform", "المنصة", [
        field("socket", "Socket", "المقبس", "", NONE, "o"),
        field("chipset", "Chipset", "الشريحة", "", NONE, "o"),
        field("formFactor", "Form factor", "الحجم", "", NONE, "o"),
      ]),
      section("memory", "Memory", "الذاكرة", [
        field("memSlots", "Memory slots", "منافذ الذاكرة", "", HIGH, "o"),
        field("memType", "Memory type", "نوع الذاكرة", "", NONE, "o"),
        field("memMax", "Max memory", "أقصى سعة", "GB", HIGH, "o"),
      ]),
      section("expansion", "Expansion & I/O", "التوسعة والمنافذ", [
        field("pcieSlots", "PCIe slots", "منافذ PCIe", "", NONE, "o"),
        field("m2", "M.2 slots", "منافذ M.2", "", HIGH, "o"),
        field("lan", "Ethernet", "الشبكة السلكية", "", NONE, "o"),
        field("wifi", "Wi-Fi", "Wi-Fi", "", NONE, "o"),
        field("usb", "Rear USB", "منافذ USB الخلفية", "", NONE, "o"),
        field("vrm", "VRM", "دوائر الطاقة VRM", "", NONE, "o"),
      ]),
    ],

    /* -------------------------------------------------------- POWER SUPPLIES */
    psu: [
      section("power", "Power", "الطاقة", [
        field("wattage", "Rated output", "القدرة", "W", HIGH, "o"),
        field("efficiency", "Efficiency certification", "شهادة الكفاءة", "", NONE, "o"),
        field("atx", "ATX / PCIe standard", "معيار ATX", "", NONE, "o"),
        field("modular", "Modularity", "الكابلات", "", NONE, "o"),
      ]),
      section("build", "Connectors & build", "الموصلات والتصميم", [
        field("gpuConnectors", "GPU connectors", "موصلات كرت الشاشة", "", NONE, "o"),
        field("protections", "Protections", "الحمايات", "", NONE, "o"),
        field("fan", "Fan", "المروحة", "", NONE, "o"),
        field("warranty", "Warranty", "الضمان", "years", HIGH, "o"),
      ]),
    ],

    /* ----------------------------------------------------------- CPU COOLERS */
    cooler: [
      section("cooling", "Cooling", "التبريد", [
        field("type", "Cooler type", "النوع", "", NONE, "o"),
        field("radiator", "Radiator size", "حجم المبرد", "mm", NONE, "o"),
        field("fans", "Fans", "المراوح", "", NONE, "o"),
        field("noise", "Max fan noise (claimed)", "أقصى ضوضاء (معلن)", "dBA", LOW, "o"),
        field("height", "Height", "الارتفاع", "mm", NONE, "o"),
        field("sockets", "Socket support", "المقابس المدعومة", "", NONE, "o"),
      ]),
    ],

    /* --------------------------------------------------------------- PC CASES */
    case: [
      section("case", "Case", "الصندوق", [
        field("formFactor", "Type", "النوع", "", NONE, "o"),
        field("mobo", "Motherboard support", "اللوحات المدعومة", "", NONE, "o"),
        field("gpuMax", "Max GPU length", "أقصى طول لكرت الشاشة", "mm", HIGH, "o"),
        field("coolerMax", "Max CPU cooler height", "أقصى ارتفاع للمبرد", "mm", HIGH, "o"),
        field("radiators", "Radiator support", "دعم المبردات المائية", "", NONE, "o"),
        field("fansIncluded", "Fans included", "المراوح المرفقة", "", NONE, "o"),
        field("frontIo", "Front I/O", "المنافذ الأمامية", "", NONE, "o"),
        field("dimensions", "Dimensions", "الأبعاد", "", NONE, "o"),
      ]),
    ],

    /* ------------------------------------------------------------ MICROPHONES */
    microphone: [
      section("mic", "Microphone", "الميكروفون", [
        field("capsule", "Capsule type", "نوع الكبسولة", "", NONE, "o"),
        field("pattern", "Polar pattern", "نمط الالتقاط", "", NONE, "o"),
        field("connection", "Connection", "الاتصال", "", NONE, "o"),
        field("sampleRate", "Max sample rate", "معدل العينة", "kHz", HIGH, "o"),
        field("bitDepth", "Bit depth", "عمق البت", "bit", HIGH, "o"),
        field("frequency", "Frequency response", "الاستجابة الترددية", "", NONE, "o"),
        field("weight", "Weight", "الوزن", "g", NONE, "o"),
      ]),
    ],

    /* ----------------------------------------------------------------- CHAIRS */
    chair: [
      section("chair", "Chair", "الكرسي", [
        field("material", "Upholstery", "الخامة", "", NONE, "o"),
        field("maxLoad", "Max load", "أقصى حمولة", "kg", HIGH, "o"),
        field("recline", "Recline", "الإمالة", "", NONE, "o"),
        field("armrests", "Armrests", "مساند الذراع", "", NONE, "o"),
        field("lumbar", "Lumbar support", "دعم أسفل الظهر", "", NONE, "o"),
        field("warranty", "Warranty", "الضمان", "", NONE, "o"),
      ]),
    ],

    /* ------------------------------------------------------- STEERING WHEELS */
    wheel: [
      section("wheel", "Wheel", "المقود", [
        field("platforms", "Compatible platforms", "المنصات", "", NONE, "o"),
        field("drive", "Force feedback drive", "نظام الارتداد", "", NONE, "o"),
        field("torque", "Peak torque", "أقصى عزم", "Nm", HIGH, "o"),
        field("rotation", "Max rotation", "أقصى دوران", "°", HIGH, "o"),
        field("pedals", "Pedals", "الدواسات", "", NONE, "o"),
        field("released", "Release date", "تاريخ الإصدار", "", NONE, "t"),
      ]),
    ],

    /* ---------------------------------------------- CHARGING & OTHER ACCESSORIES */
    accessory: [
      section("acc", "Accessory", "الملحق", [
        field("type", "Type", "النوع", "", NONE, "o"),
        field("platforms", "Compatible with", "متوافق مع", "", NONE, "o"),
        field("connection", "Connection / power", "الاتصال / الطاقة", "", NONE, "o"),
        field("capacity", "Capacity / devices", "السعة / عدد الأجهزة", "", NONE, "o"),
        field("released", "Release date", "تاريخ الإصدار", "", NONE, "t"),
      ]),
    ],
  };

  /* Which spec group each category uses. Categories that share a group
     can be compared with each other (e.g. a console and a handheld). */
  GZ.specGroupOf = {
    game: "game", console: "console", handheld: "console",
    gpu: "gpu", cpu: "cpu", monitor: "monitor",
    controller: "controller", headset: "headset", mouse: "mouse", keyboard: "keyboard",
    ram: "ram", ssd: "ssd", motherboard: "motherboard", psu: "psu",
    cooler: "cooler", case: "case", microphone: "microphone", chair: "chair",
    wheel: "wheel", charging: "accessory", accessory: "accessory",
  };
})();
