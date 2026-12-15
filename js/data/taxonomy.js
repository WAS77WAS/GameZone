/* =====================================================================
   GameZone — Store taxonomy: departments → categories → sub-categories.
   ---------------------------------------------------------------------
   Every product carries `cat` and `sub` keys from this file. Pages,
   the mega menu, breadcrumbs, counts and filters are all built from it.
   To add a category: add it here, give it a spec group in specs.js, and
   add products. Nothing else needs to change.
   ===================================================================== */
window.GZ = window.GZ || {};

(function () {
  "use strict";
  const L = (en, ar) => ({ en, ar });

  /* Departments map to the HTML pages that list them. */
  GZ.departments = [
    {
      id: "games", page: "games.html", label: L("Video Games", "ألعاب الفيديو"),
      cats: ["game"],
    },
    {
      id: "consoles", page: "consoles.html", label: L("Consoles & Handhelds", "الأجهزة والأجهزة المحمولة"),
      cats: ["console", "handheld"],
    },
    {
      id: "hardware", page: "accessories.html", label: L("PC Hardware", "قطع الكمبيوتر"),
      cats: ["gpu", "cpu", "motherboard", "ram", "ssd", "psu", "cooler", "case"],
    },
    {
      id: "monitors", page: "accessories.html", label: L("Gaming Monitors", "شاشات الألعاب"),
      cats: ["monitor"],
    },
    {
      id: "accessories", page: "accessories.html", label: L("Gaming Accessories", "ملحقات الألعاب"),
      cats: ["controller", "headset", "mouse", "keyboard", "microphone", "chair", "wheel", "charging", "accessory"],
    },
  ];

  /* Categories: label, plural label, and sub-categories (in display order). */
  GZ.categories = {
    game: {
      label: L("Video Games", "ألعاب الفيديو"), one: L("Game", "لعبة"), icon: "game",
      subs: {}, // games use multi-genre tags instead (see GZ.genres)
    },
    console: {
      label: L("Gaming Consoles", "أجهزة الألعاب المنزلية"), one: L("Console", "جهاز ألعاب"), icon: "console",
      subs: { playstation: L("PlayStation", "PlayStation"), xbox: L("Xbox", "Xbox"), nintendo: L("Nintendo", "Nintendo") },
    },
    handheld: {
      label: L("Handheld Gaming PCs & Devices", "أجهزة الألعاب المحمولة"), one: L("Handheld", "جهاز محمول"), icon: "handheld",
      subs: { valve: L("Valve", "Valve"), asus: L("ASUS", "ASUS"), lenovo: L("Lenovo", "Lenovo"), msi: L("MSI", "MSI"),
        nintendo: L("Nintendo", "Nintendo"), sony: L("Sony", "Sony"), other: L("Other", "أخرى") },
    },
    gpu: {
      label: L("Graphics Cards", "كروت الشاشة"), one: L("Graphics card", "كرت شاشة"), icon: "gpu",
      subs: { nvidia: L("NVIDIA", "NVIDIA"), amd: L("AMD", "AMD"), intel: L("Intel", "Intel") },
    },
    cpu: {
      label: L("Processors", "المعالجات"), one: L("Processor", "معالج"), icon: "cpu",
      subs: { amd: L("AMD", "AMD"), intel: L("Intel", "Intel") },
    },
    motherboard: {
      label: L("Motherboards", "اللوحات الأم"), one: L("Motherboard", "لوحة أم"), icon: "board",
      subs: { amd: L("AMD platforms", "منصات AMD"), intel: L("Intel platforms", "منصات Intel") },
    },
    ram: {
      label: L("Memory (RAM)", "الذاكرة العشوائية RAM"), one: L("Memory kit", "ذاكرة"), icon: "ram",
      subs: { ddr5: L("DDR5", "DDR5"), ddr4: L("DDR4", "DDR4") },
    },
    ssd: {
      label: L("SSD Storage", "أقراص SSD"), one: L("SSD", "قرص SSD"), icon: "ssd",
      subs: { nvme: L("NVMe M.2", "NVMe M.2"), sata: L("SATA", "SATA"), external: L("External", "خارجي") },
    },
    psu: {
      label: L("Power Supplies", "مزودات الطاقة"), one: L("Power supply", "مزود طاقة"), icon: "psu",
      subs: { atx: L("ATX", "ATX") },
    },
    cooler: {
      label: L("CPU Coolers", "مبردات المعالج"), one: L("CPU cooler", "مبرد معالج"), icon: "cooler",
      subs: { air: L("Air coolers", "تبريد هوائي"), liquid: L("Liquid AIO", "تبريد مائي") },
    },
    case: {
      label: L("PC Cases", "صناديق الكمبيوتر"), one: L("PC case", "صندوق كمبيوتر"), icon: "case",
      subs: { atx: L("ATX towers", "أبراج ATX"), compact: L("Compact / ITX", "صغيرة ITX") },
    },
    monitor: {
      label: L("Gaming Monitors", "شاشات الألعاب"), one: L("Monitor", "شاشة"), icon: "monitor",
      subs: { oled: L("OLED", "OLED"), "qd-oled": L("QD-OLED", "QD-OLED"), ips: L("IPS", "IPS"), va: L("VA", "VA"),
        tn: L("TN", "TN"), portable: L("Portable", "محمولة") },
    },
    controller: {
      label: L("Controllers", "أذرع التحكم"), one: L("Controller", "يد تحكم"), icon: "controller",
      subs: { playstation: L("PlayStation", "PlayStation"), xbox: L("Xbox", "Xbox"), nintendo: L("Nintendo", "Nintendo"), pc: L("PC & multi-platform", "PC ومتعددة المنصات") },
    },
    headset: {
      label: L("Headsets", "سماعات الرأس"), one: L("Headset", "سماعة"), icon: "headset",
      subs: { wireless: L("Wireless", "لاسلكية"), wired: L("Wired", "سلكية") },
    },
    mouse: {
      label: L("Gaming Mice", "فأرات الألعاب"), one: L("Mouse", "فأرة"), icon: "mouse",
      subs: { wireless: L("Wireless", "لاسلكية"), wired: L("Wired", "سلكية") },
    },
    keyboard: {
      label: L("Keyboards", "لوحات المفاتيح"), one: L("Keyboard", "لوحة مفاتيح"), icon: "keyboard",
      subs: { magnetic: L("Magnetic / Hall effect", "مغناطيسية Hall Effect"), mechanical: L("Mechanical & optical", "ميكانيكية وضوئية") },
    },
    microphone: {
      label: L("Microphones", "الميكروفونات"), one: L("Microphone", "ميكروفون"), icon: "mic",
      subs: { usb: L("USB", "USB"), xlr: L("XLR", "XLR") },
    },
    chair: {
      label: L("Gaming Chairs", "كراسي الألعاب"), one: L("Chair", "كرسي"), icon: "chair",
      subs: { gaming: L("Gaming chairs", "كراسي ألعاب") },
    },
    wheel: {
      label: L("Steering Wheels", "مقاود السباق"), one: L("Racing wheel", "مقود سباق"), icon: "wheel",
      subs: { racing: L("Racing wheels", "مقاود سباق") },
    },
    charging: {
      label: L("Charging Stations", "محطات الشحن"), one: L("Charging station", "محطة شحن"), icon: "charge",
      subs: { station: L("Charging stations", "محطات شحن") },
    },
    accessory: {
      label: L("Other Accessories", "ملحقات أخرى"), one: L("Accessory", "ملحق"), icon: "plus",
      subs: { other: L("Other", "أخرى") },
    },
  };

  /* Game genres (a game can have several) and platforms. */
  GZ.genres = {
    action: L("Action", "أكشن"), adventure: L("Adventure", "مغامرة"), rpg: L("RPG", "تقمص أدوار"),
    "open-world": L("Open World", "عالم مفتوح"), racing: L("Racing", "سباق"), sports: L("Sports", "رياضة"),
    shooter: L("Shooter", "تصويب"), strategy: L("Strategy", "استراتيجية"), simulation: L("Simulation", "محاكاة"),
    horror: L("Horror", "رعب"), survival: L("Survival", "بقاء"), coop: L("Co-op", "تعاوني"),
    fighting: L("Fighting", "قتال"), platformer: L("Platformer", "منصات"),
  };
  GZ.platforms = {
    pc: L("PC", "PC"), playstation: L("PlayStation", "PlayStation"),
    xbox: L("Xbox", "Xbox"), nintendo: L("Nintendo", "Nintendo"),
  };

  /* Category-specific filters shown in the sidebar.
     type "select": distinct values of a spec; "min": minimum number;
     "bool": checkbox for a true spec. */
  GZ.filtersFor = {
    game: [
      { key: "genre", type: "genre" }, { key: "platform", type: "platform" },
      { key: "metacritic", type: "min", step: 5 }, { key: "main", type: "max", step: 5 },
      { key: "arabicInterface", type: "bool" },
    ],
    console: [{ key: "disc", type: "select" }, { key: "maxOutput", type: "select" }, { key: "storage", type: "min", step: 128 }],
    handheld: [{ key: "screenType", type: "select" }, { key: "ram", type: "min", step: 4 }, { key: "screenHz", type: "min", step: 30 }],
    gpu: [{ key: "vram", type: "select" }, { key: "memType", type: "select" }, { key: "tbp", type: "max", step: 25 }],
    cpu: [{ key: "socket", type: "select" }, { key: "cores", type: "min", step: 2 }, { key: "unlocked", type: "bool" }],
    monitor: [{ key: "resolution", type: "select" }, { key: "refresh", type: "min", step: 24 }, { key: "size", type: "select" }],
    controller: [{ key: "sticks", type: "select" }, { key: "connection", type: "select" }],
    headset: [{ key: "connection", type: "select" }, { key: "anc", type: "bool" }],
    mouse: [{ key: "connection", type: "select" }, { key: "weight", type: "max", step: 10 }, { key: "polling", type: "min", step: 1000 }],
    keyboard: [{ key: "layout", type: "select" }, { key: "rapidTrigger", type: "bool" }, { key: "hallEffect", type: "bool" }],
    ram: [{ key: "ddr", type: "select" }, { key: "capacity", type: "select" }, { key: "speed", type: "min", step: 400 }],
    ssd: [{ key: "interface", type: "select" }, { key: "capacity", type: "select" }],
    motherboard: [{ key: "socket", type: "select" }, { key: "formFactor", type: "select" }],
  };
})();
