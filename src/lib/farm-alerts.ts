export type AlertLanguage = "English" | "አማርኛ" | "Afaan Oromoo";

type ForecastDay = {
  date: string;
  high: number;
  low: number;
  rain: number | null;
  precipitation?: number | null;
  humidity?: number | null;
  et0?: number | null;
};

type FarmWeather = { forecast?: ForecastDay[] } | null;
type FarmProfile = { crop: string; woreda?: string } | null;

export type FarmAlert = {
  id: string;
  kind: string;
  severity: "high" | "medium" | "info";
  when: string;
  title: string;
  message: string;
  action: string;
};

function dateLabel(date: string, language: AlertLanguage): string {
  const parsed = new Date(date + "T12:00:00");
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat(language === "አማርኛ" ? "am-ET" : language === "Afaan Oromoo" ? "om-ET" : "en-ET", { weekday: "short", month: "short", day: "numeric" }).format(parsed);
}

export function buildFarmAlerts(input: {
  weather: FarmWeather;
  farmProfile: FarmProfile;
  planStage: string;
  planSeason: string;
  dismissedIds: string[];
  language: AlertLanguage;
}): FarmAlert[] {
  const { weather, farmProfile, planStage, planSeason, dismissedIds, language } = input;
  const days = (weather?.forecast ?? []).filter((day) => typeof day.date === "string");
  const alerts: FarmAlert[] = [];
  const add = (alert: FarmAlert) => { if (!dismissedIds.includes(alert.id)) alerts.push(alert); };

  if (days.length) {
    const heavyRain = days.find((day) => (day.precipitation ?? 0) >= 30 || ((day.rain ?? 0) >= 85 && (day.precipitation ?? 0) >= 20));
    if (heavyRain) {
      add({
        id: "heavy-rain-" + heavyRain.date, kind: language === "አማርኛ" ? "የዝናብ ማስጠንቀቂያ" : language === "Afaan Oromoo" ? "Akeekkachiisa roobaa" : "HEAVY RAIN",
        severity: "high", when: dateLabel(heavyRain.date, language),
        title: language === "አማርኛ" ? "ከባድ ዝናብ ይጠበቃል" : language === "Afaan Oromoo" ? "Roobni cimaa eegama" : "Heavy rainfall is possible",
        message: language === "አማርኛ" ? "ትንበያው በዚህ ቀን ከባድ ዝናብ ያሳያል። በእርሻዎ ላይ የውሃ መቆምና የአፈር መሸርሸር ሊኖር ይችላል።" : language === "Afaan Oromoo" ? "Tilmaamni guyyaa kana rooba cimaa agarsiisa. Bishaan kuufamuu fi biyyeen dhiqamuu danda'a." : "The forecast shows a high amount of rain. Waterlogging and soil erosion may affect fields in exposed areas.",
        action: language === "አማርኛ" ? "የውሃ መውጫ መንገዶችን ይፈትሹ፤ ዘርና ማዳበሪያን ከጎርፍ ይጠብቁ።" : language === "Afaan Oromoo" ? "Karaa bishaan itti yaa'u ilaali; sanyii fi xaa'oo bishaan irraa eegi." : "Check field drainage and protect seed, fertilizer and tools from runoff. Avoid working saturated soil."
      });
    }

    let dryStart = -1;
    let dryLength = 0;
    for (let i = 0; i < days.length; i++) {
      const dry = (days[i].precipitation ?? 0) < 1 && (days[i].rain ?? 0) < 25;
      if (dry) { if (dryStart < 0) dryStart = i; dryLength++; }
      else { if (dryLength >= 5) break; dryStart = -1; dryLength = 0; }
    }
    if (dryLength >= 5 && dryStart >= 0) {
      const end = days[Math.min(days.length - 1, dryStart + dryLength - 1)].date;
      const start = days[dryStart].date;
      add({
        id: "dry-spell-" + start, kind: language === "አማርኛ" ? "ደረቅ ጊዜ" : language === "Afaan Oromoo" ? "Yeroo gogaa" : "DRY SPELL",
        severity: "medium", when: dateLabel(start, language) + " – " + dateLabel(end, language),
        title: language === "አማርኛ" ? "ዝናብ የሌለው ተከታታይ ጊዜ" : language === "Afaan Oromoo" ? "Guyyoota roobni xiqqaa ta'e" : "A dry spell is forecast",
        message: language === "አማርኛ" ? "በሚታየው ትንበያ ውስጥ ቢያንስ አምስት ቀናት ዝናብ በጣም ያነሰ ይሆናል።" : language === "Afaan Oromoo" ? "Tilmaama keessatti yoo xiqqaate guyyaa shan roobni baay'ee xiqqaa ta'a." : "The forecast shows at least five consecutive days with very little rain. Newly planted crops may need attention.",
        action: language === "አማርኛ" ? "የአፈር እርጥበትን ይፈትሹ። መስኖ ካለ በእርጥበት መሠረት ያጠጡ፤ ውሃን ይቆጥቡ።" : language === "Afaan Oromoo" ? "Jiidhina biyyee ilaali. Jallisii yoo qabaatte akka jiidhinaatti bishaan kenni; bishaan qusadhu." : "Check soil moisture. If irrigation is available, water according to crop need and soil condition, and conserve water."
      });
    }

    const hotDay = days.find((day) => day.high >= 35);
    if (hotDay) add({
      id: "heat-" + hotDay.date, kind: language === "አማርኛ" ? "የሙቀት ማስጠንቀቂያ" : language === "Afaan Oromoo" ? "Akeekkachiisa ho'aa" : "HEAT WARNING",
      severity: "medium", when: dateLabel(hotDay.date, language),
      title: language === "አማርኛ" ? "ከፍተኛ ሙቀት ይጠበቃል" : language === "Afaan Oromoo" ? "Ho'i ol'aanaan eegama" : "High temperatures are forecast",
      message: language === "አማርኛ" ? "የቀን ሙቀት 35°C ወይም ከዚያ በላይ ሊደርስ ይችላል። ይህ በተለይ በአበባና በፍሬ መያዣ ወቅት ሰብልን ሊያስጨንቅ ይችላል።" : language === "Afaan Oromoo" ? "Ho'i guyyaa 35°C yookaan isaa ol ta'uu danda'a. Kun yeroo daraaraa fi ija hidhuutti midhaan miidhuu danda'a." : "Daytime temperature may reach 35°C or higher. Heat can stress crops, especially during flowering and grain or fruit formation.",
      action: language === "አማርኛ" ? "የአፈር እርጥበትን ይከታተሉ፤ ካለ ተገቢ ጥላ ይጠቀሙ።" : language === "Afaan Oromoo" ? "Jiidhina biyyee hordofi; yoo danda'ame gaaddisa fayyadami." : "Monitor soil moisture, avoid unnecessary disturbance, and use suitable shade or irrigation where available."
    });

    let wetWarm = 0;
    for (const day of days) {
      if ((day.humidity ?? 0) >= 80 && (day.precipitation ?? 0) >= 1 && day.high >= 18 && day.high <= 32) wetWarm++;
      else wetWarm = 0;
      if (wetWarm >= 3) {
        add({
          id: "fungal-risk-" + day.date, kind: language === "አማርኛ" ? "የበሽታ አደጋ ምልክት" : language === "Afaan Oromoo" ? "Mallattoo balaa dhukkubaa" : "POSSIBLE DISEASE RISK",
          severity: "medium", when: dateLabel(day.date, language),
          title: language === "አማርኛ" ? "ለአንዳንድ የቅጠል በሽታዎች ምቹ ሁኔታ" : language === "Afaan Oromoo" ? "Haalli dhukkuba baalaa tokko tokkoof mijataa ta'uu danda'a" : "Conditions may favor some leaf diseases",
          message: language === "አማርኛ" ? "ሙቀትና እርጥበት ለተከታታይ ቀናት ከፍ እንደሚል ትንበያው ያሳያል። ይህ የአደጋ ምልክት ብቻ ነው፣ በሽታ መኖሩን አያረጋግጥም።" : language === "Afaan Oromoo" ? "Tilmaamni ho'aa fi jiidhinni guyyoota walitti aananiif olka'uu agarsiisa. Kun mallattoo balaa qofa; dhukkubni jiraachuu hin mirkaneessu." : "The forecast suggests several warm, humid, wet days. This can favor some fungal leaf diseases, but it does not mean your crop is infected.",
          action: language === "አማርኛ" ? "ቅጠሎችን በየጊዜው ይመልከቱ፤ በተቻለ መጠን ቅጠልን ረጅም ጊዜ እርጥብ አያድርጉ። ምልክት ካዩ ፎቶ ይላኩ።" : language === "Afaan Oromoo" ? "Baala yeroo yerootti ilaali; baalli yeroo dheeraaf jiidhaa akka hin turre godhi. Mallattoo yoo argite suuraa ergi." : "Inspect leaves regularly, avoid keeping foliage wet for long where practical, and send a clear photo if symptoms appear."
        });
        break;
      }
    }
  }

  if (farmProfile) {
    const stageKey = planStage.toLowerCase();
    let reminder: { title: string; message: string; action: string } | null = null;
    if (stageKey.includes("preparing")) reminder = {
      title: "Prepare the field before planting",
      message: "Your selected crop stage is land preparation. Check drainage, clear only what is needed, and prepare seed and tools before planting conditions arrive.",
      action: "Use local rainfall and soil moisture to decide when the field is workable. Do not plant only because the calendar says so."
    };
    else if (stageKey.includes("choosing")) reminder = {
      title: "Check seed before you buy or plant",
      message: "Choose seed suited to your area and the expected season. Check the label, variety, expiry and germination information where available.",
      action: "Ask a trusted local supplier or extension worker about varieties proven in your woreda."
    };
    else if (stageKey.includes("ready")) reminder = {
      title: "Check planting conditions",
      message: "You marked the crop as ready to plant. Make sure useful soil moisture is present and the field is not waterlogged.",
      action: "Check soil moisture by hand and follow locally recommended spacing and planting depth for " + farmProfile.crop + "."
    };
    else if (stageKey.includes("already")) reminder = {
      title: "Check newly planted crops",
      message: "After planting, check whether seed has enough moisture to establish. Heavy rain can also wash seed away or leave it under standing water.",
      action: "Inspect a small part of the field and look for emergence, crusting, runoff or waterlogging."
    };
    else if (stageKey.includes("growing")) reminder = {
      title: "Inspect your growing crop",
      message: "Regular checks help catch weeds, water stress, pests and leaf symptoms early.",
      action: "Walk through different parts of the field, check soil moisture and look under leaves. Water only when the crop and soil need it."
    };
    else if (stageKey.includes("harvest")) reminder = {
      title: "Prepare for harvest",
      message: "Your crop is marked near harvest. Check maturity and upcoming rain before harvesting or drying.",
      action: "Prepare a clean, dry storage area and harvest when the crop is mature and conditions are suitable."
    };
    if (reminder) add({
      id: "crop-stage-" + farmProfile.crop + "-" + planSeason + "-" + planStage,
      kind: language === "አማርኛ" ? "የሰብል ማስታወሻ" : language === "Afaan Oromoo" ? "Yaadachiisa midhaanii" : "CROP REMINDER",
      severity: "info", when: language === "አማርኛ" ? "በደረጃዎ መሠረት" : language === "Afaan Oromoo" ? "Akka sadarkaa keetiitti" : "Based on your selected stage",
      title: language === "English" ? reminder.title : language === "አማርኛ" ? "የሰብልዎን ቀጣይ እርምጃ ያስቡ" : "Tarkaanfii itti aanu yaadadhu",
      message: language === "English" ? reminder.message : language === "አማርኛ" ? "የተመረጠው የሰብል ደረጃ ይህን ማስታወሻ አስነስቷል። በአካባቢዎ ያለውን ሁኔታ ይመልከቱ።" : "Sadarkaan midhaan filatte yaadachiisa kana kaase. Haala naannoo kee ilaali.",
      action: language === "English" ? reminder.action : language === "አማርኛ" ? "ከአካባቢዎ ሁኔታና ከአካባቢ ባለሙያ ምክር ጋር ያረጋግጡ።" : "Haala naannoo fi gorsa ogeessa naannoo waliin mirkaneeffadhu."
    });
  }
  return alerts;
}
