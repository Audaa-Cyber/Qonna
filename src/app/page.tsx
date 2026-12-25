"use client";

import { useEffect, useRef, useState } from "react";
import { buildFarmAlerts } from "@/lib/farm-alerts";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import LocationMap from "@/components/LocationMap";
import { GeometricOrb } from "@/components/ui/geometric-orb";
import { ETHIOPIAN_CROPS, ETHIOPIAN_CROP_OPTIONS } from "@/lib/ethiopian-crops";
import { isQonnaCropPlanRequest, isQonnaWeatherQuestion, resolveQonnaCapability } from "@/lib/qonna-capabilities";
import {
  ArrowUp, ArrowUpRight, Bell, CalendarDays, Camera, Check, ChevronRight, Copy, Image as ImageIcon, Menu,
  CloudSun, CloudRain, Droplets, Globe2, MapPin,
  Mic, Plus, RefreshCw, Sprout, Square, Sun, Volume2, VolumeX, Wind, X
} from "lucide-react";

type Language = "English" | "አማርኛ" | "Afaan Oromoo";

const voiceCopy: Record<Language, {
  micUnsupported: string; micPermission: string; micMissing: string; micBusy: string; sampleRate: string;
  connectionFailed: string; serviceUnavailable: string; busyRecording: string; retrying: string;
  finishing: string; opening: string; listening: string; listeningLive: string; interruptListening: string;
  speakingInterrupt: string; connectionClosed: string; reconnecting: string; transcriptionFailed: string;
  sessionEnded: string; startFailed: string; sendingRecording: string; recordingTranscript: string;
  replyUnavailable: string; photoChecked: string;
}> = {
  English: {
    micUnsupported: "Live microphone audio is not supported in this browser. Try the latest Chrome.",
    micPermission: "Microphone permission is needed. Allow microphone access in your browser, then try again.",
    micMissing: "No microphone was found. Connect a microphone and try again.",
    micBusy: "The microphone is being used by another app. Close that app and try again.",
    sampleRate: "Your browser cannot capture live audio at 16 kHz. Try the latest Chrome.",
    connectionFailed: "Could not connect to live speech recognition. Check your internet connection and try again.",
    serviceUnavailable: "Live speech recognition is temporarily unavailable. Please try again shortly or send your question as text.",
    busyRecording: "Live speech is busy. I am recording one question instead. Speak, then pause when you finish.",
    retrying: "The speech service is busy. Retrying in",
    finishing: "Finishing your question…",
    opening: "Opening your live microphone…",
    listening: "I'm listening. You can speak now.",
    listeningLive: "Listening live…",
    interruptListening: "I'm listening. Go ahead.",
    speakingInterrupt: "QONNA is speaking. Talk anytime to interrupt.",
    connectionClosed: "Live speech connection closed.",
    reconnecting: "Reconnecting…",
    transcriptionFailed: "Live transcription failed. Please try again.",
    sessionEnded: "Voice session ended.",
    startFailed: "Couldn't start live speech recognition. Please try again.",
    sendingRecording: "Sending your recorded question to QONNA…",
    recordingTranscript: "Recording your question…",
    replyUnavailable: "Your answer is ready in the chat, but spoken audio is temporarily unavailable.",
    photoChecked: "Photo checked. You can keep talking.",
  },
  "አማርኛ": {
    micUnsupported: "ይህ አሳሽ የቀጥታ ድምፅ ቀረጻን አይደግፍም። የቅርብ ጊዜ Chrome ይጠቀሙ።",
    micPermission: "ማይክሮፎኑን ለመጠቀም ፈቃድ ያስፈልጋል። በአሳሹ ውስጥ ፈቃዱን ይስጡና እንደገና ይሞክሩ።",
    micMissing: "ማይክሮፎን አልተገኘም። ማይክሮፎን ያገናኙና እንደገና ይሞክሩ።",
    micBusy: "ማይክሮፎኑ በሌላ መተግበሪያ እየተጠቀመበት ነው። ያንን መተግበሪያ ዝጉና እንደገና ይሞክሩ።",
    sampleRate: "አሳሹ ድምፅን በ16 kHz መቅረጽ አልቻለም። የቅርብ ጊዜ Chrome ይጠቀሙ።",
    connectionFailed: "ከቀጥታ የድምፅ መለያ አገልግሎት ጋር መገናኘት አልተቻለም። ኢንተርኔትዎን ያረጋግጡና እንደገና ይሞክሩ።",
    serviceUnavailable: "የቀጥታ የድምፅ መለያ አገልግሎቱ ለጊዜው አይገኝም። ቆይተው ይሞክሩ ወይም ጥያቄዎን በጽሑፍ ይላኩ።",
    busyRecording: "የቀጥታ ድምፅ አገልግሎቱ ተጨናንቋል። በምትኩ ጥያቄዎን እየቀረጽኩ ነው። ይናገሩ፤ ሲጨርሱ ትንሽ ዝም ይበሉ።",
    retrying: "የድምፅ አገልግሎቱ ተጨናንቋል። እንደገና በ",
    finishing: "ጥያቄዎን በማጠናቀቅ ላይ…",
    opening: "ማይክሮፎኑን በማዘጋጀት ላይ…",
    listening: "እየሰማሁ ነው። አሁን መናገር ይችላሉ።",
    listeningLive: "በቀጥታ እየሰማሁ ነው…",
    interruptListening: "እየሰማሁ ነው። ይቀጥሉ።",
    speakingInterrupt: "QONNA እየተናገረ ነው። ለማቋረጥ በማንኛውም ጊዜ መናገር ይችላሉ።",
    connectionClosed: "የድምፅ ግንኙነቱ ተቋርጧል።",
    reconnecting: "እንደገና በመገናኘት ላይ…",
    transcriptionFailed: "ድምፅዎን መለየት አልተቻለም። እንደገና ይሞክሩ።",
    sessionEnded: "የድምፅ ውይይቱ ተጠናቋል።",
    startFailed: "የቀጥታ ድምፅን ማስጀመር አልተቻለም። እንደገና ይሞክሩ።",
    sendingRecording: "የተቀረጸውን ጥያቄ ወደ QONNA በመላክ ላይ…",
    recordingTranscript: "ጥያቄዎን በድምፅ እየቀረጽን ነው…",
    replyUnavailable: "መልሱ በውይይቱ ውስጥ ተዘጋጅቷል፤ የድምፅ መልሱ ግን ለጊዜው አይገኝም።",
    photoChecked: "ፎቶው ተመርምሯል። መናገርዎን መቀጠል ይችላሉ።",
  },
  "Afaan Oromoo": {
    micUnsupported: "Biraawzariin kun sagalee kallattiin waraabuu hin deeggaru. Chrome isa haaraa yaali.",
    micPermission: "Mikirofoonii fayyadamuuf hayyamni barbaachisa. Biraawzarii keessatti hayyama kenniitii irra deebi'ii yaali.",
    micMissing: "Mikirofoonii hin argamne. Mikirofoonii walqabsiisiitii irra deebi'ii yaali.",
    micBusy: "Mikirofoonichi appii biraan fayyadamaa jira. Appii sana cufiitii irra deebi'ii yaali.",
    sampleRate: "Biraawzariin kee sagalee 16 kHz'n waraabuu hin danda'u. Chrome isa haaraa yaali.",
    connectionFailed: "Tajaajila sagalee kallattiin walqunnamsiisuu hin dandeenye. Interneetii kee mirkaneeffadhuutii irra deebi'ii yaali.",
    serviceUnavailable: "Tajaajilli sagalee kallattii yeroo ammaa hin argamu. Booda irra deebi'ii yaali yookaan gaaffii kee barreeffamaan ergi.",
    busyRecording: "Tajaajilli sagalee kallattii qabameera. Gaaffii tokko waraabaa jira. Dubbadhu; yeroo xumurtu xiqqoo callisi.",
    retrying: "Tajaajilli sagalee qabameera. Sekondii",
    finishing: "Gaaffii kee xumuraa jira…",
    opening: "Mikirofoonii qopheessaa jira…",
    listening: "Dhaggeeffachaan jira. Amma dubbachuu dandeessa.",
    listeningLive: "Kallattiin dhaggeeffachaan jira…",
    interruptListening: "Dhaggeeffachaan jira. Dubbachuu itti fufi.",
    speakingInterrupt: "QONNA dubbachaa jira. Addaan kutuuf yeroo barbaadde dubbadhu.",
    connectionClosed: "Walqunnamtiin sagalee cufameera.",
    reconnecting: "Irra deebi'ee walqunnamaa jira…",
    transcriptionFailed: "Sagalee kee hubachuun hin danda'amne. Irra deebi'ii yaali.",
    sessionEnded: "Haasa'ni sagalee xumurameera.",
    startFailed: "Sagalee kallattii jalqabsiisuu hin dandeenye. Irra deebi'ii yaali.",
    sendingRecording: "Gaaffii sagaleen waraabame QONNAf ergaa jira…",
    recordingTranscript: "Gaaffii kee sagaleen waraabaa jira…",
    replyUnavailable: "Deebiin kee haasaa keessatti qophaa'eera; garuu sagaleen yeroo ammaa hin argamu.",
    photoChecked: "Suuraan qorameera. Dubbachuu itti fufuu dandeessa.",
  },
};

type ClassifierSummary = {
  model: string;
  candidates: { label: string; model_score: number }[];
  needsReview: boolean;
  limitations: string[];
};
type ChatAction = "farm-location" | "weather" | "farm-profile" | "crop-planner" | "leaf-photo";
type ChatConversation = { id: string; title: string; messages: { role: "user" | "assistant"; text: string; action?: ChatAction }[]; updatedAt: number };
type FarmIntelligenceData = {
  satellite?: { latestClearScene?: { id?: string; acquiredAt?: string | null; cloudCover?: number | null; ndvi?: number; pixelClass?: string; vegetationSignal?: string } | null; latestScene?: { id?: string; acquiredAt?: string | null; cloudCover?: number | null } | null };
  rainfallHistory?: { available?: boolean; rainfallTotalMm?: number; recentTenDayRainfallMm?: number; periodStart?: string; periodEnd?: string; elevationMeters?: number | null };
  soil?: { observations?: { code: string; label: string; available: boolean; value?: number | null; unit?: string | null }[] };
  ethiopianSoil?: { observations?: { key: string; code: string; label: string; available: boolean; value?: number | null; unit?: string | null }[] };
  fao?: { observations?: { code: string; label: string; available: boolean; value?: number | null; unit?: string | null; periodEnd?: string | null; stale?: boolean }[] };
  localAgriculture?: { available?: boolean; administrativeArea?: { fullName?: string | null; name?: string | null } | null; livelihoodZone?: { fullName?: string | null; mainCrops?: string | null; mainLivestock?: string | null; effectiveYear?: number | string | null } | null; note?: string };
};

const copy = {
  English: { greeting: "Good morning", headline: "Know what’s happening on your farm.", sub: "Weather and practical crop guidance for your area.", ask: "Ask Qonna anything…", listen: "Tap to speak", today: "TODAY ON YOUR FARM", weather: "Weather outlook", rain: "Rain chance", humidity: "Humidity", actions: "Your farm tools", scan: "Leaf photo", scanSub: "Check a leaf for visible symptoms", advisor: "Ask about crops", advisorSub: "Planting, irrigation and crop care", field: "Farm profile", fieldSub: "Your farm details", view: "View details", home: "Home", activity: "Activity", farm: "My farm", profile: "Profile" },
  "አማርኛ": { greeting: "እንደምን አደሩ", headline: "በእርሻዎ ላይ ያለውን ይወቁ።", sub: "የአካባቢ የአየር ሁኔታና የሰብል ምክር።", ask: "Qonnaን ማንኛውንም ይጠይቁ…", listen: "ለመናገር ይንኩ", today: "ዛሬ በእርሻዎ", weather: "የአየር ሁኔታ", rain: "የዝናብ ዕድል", humidity: "እርጥበት", actions: "የእርሻ መሣሪያዎች", scan: "የቅጠል ፎቶ", scanSub: "የቅጠል ምልክቶችን በፎቶ ይመርምሩ", advisor: "ስለ ሰብል ይጠይቁ", advisorSub: "ቀጣይ እርምጃዎን ያቅዱ", field: "የእርሻ መገለጫ", fieldSub: "እርሻዎን በአንድ እይታ", view: "ዝርዝር ይመልከቱ", home: "መነሻ", activity: "እንቅስቃሴ", farm: "እርሻዬ", profile: "መገለጫ" },
  "Afaan Oromoo": { greeting: "Akkam bulte", headline: "Ogummaan haa oomishnu.", sub: "Qonna kee ni hubanna.", ask: "Qonna gaafadhu…", listen: "Dubbachuuf tuqi", today: "HAR'A QONNA KEE IRRATTI", weather: "Haala qilleensaa", rain: "Carraa roobaa", humidity: "Jiidhina", actions: "Meeshaalee qonnaa", scan: "Suuraa baalaa", scanSub: "Mallattoolee baalaa suuraan qoradhu", advisor: "Waa'ee midhaanii gaafadhu", advisorSub: "Yeroo facaasaa, bishaanii fi kunuunsa", field: "Fayyaa lafa qonnaa", fieldSub: "Qonna kee ilaalcha tokkoon", view: "Bal'inaan ilaali", home: "Mana", activity: "Hojii", farm: "Qonna koo", profile: "Piroofaayilii" }
};

const uiText = {
  English: {
    overview:"Overview", chat:"Chat", weatherNav:"Weather", farmNav:"My farm", plannerNav:"Crop planner", locationNav:"Farm location",
    workspace:"WORKSPACE", yourFarm:"Your farm", profileMissing:"Profile not set up", editProfile:"Edit farm profile",
    chooseLocation:"Choose your farm location", finding:"Finding location…", liveForecast:"Live forecast", loadingForecast:"Loading forecast",
    newChat:"New chat", recentChats:"RECENT CHATS", messages:"messages", historyEmpty:"Your conversations will appear here.",
    assistant:"QONNA ASSISTANT", chatWelcome:"Hi, I’m Qonna.", chatWelcomeBody:"Tell me what’s happening in your field. You can type, talk, or add a leaf photo. We’ll work through it together.",
    thinking:"Qonna is thinking…", takePhoto:"Take a photo", uploadPhoto:"Upload a photo", askCrops:"Ask about your crops…",
    send:"Send message", addPhoto:"Add a photo", voiceStart:"Start voice conversation", askPlant:"What should I plant?", askWater:"When should I water?", leafProblems:"Leaf problems",
    voicePreparing:"Qonna is preparing a reply…", listening:"Listening. Pause when you’re done.", voiceReady:"Type, add a photo, or start a voice conversation.",
    sameConversation:"Talk or type, same conversation", details:"Details", currentConditions:"CURRENT CONDITIONS", clear:"Clear sky", partlyCloudy:"Partly cloudy", rainConditions:"Rain possible", clouds:"Cloudy",
    wind:"Wind", unavailable:"Not available", forecastUnavailable:"Forecast unavailable", loading:"Loading…", forecastDays:"Seven day forecast",
    farmDetails:"YOUR FARM DETAILS", noFarm:"No farm added yet", addFarm:"Add your farm", editFarm:"Edit farm", farmSaved:"Farm details are saved on this device only.",
    plannerKicker:"CROP & PLANTING", plannerTitle:"Plan your next field steps", startFarm:"Start with your farm details",
    plannerIntro:"Get a practical plan for your crop and season, using your farm location and local conditions.",
    season:"Growing season", stage:"What stage is your crop at?", cropToPlant:"Which crop are you planning to plant?", cropSearchPlaceholder:"Search crops…", cropNoResults:"No crops found.", kiremt:"Kiremt · main rainy season", meher:"Meher \u00b7 main cropping season", belg:"Belg · short rains", bega:"Bega · dry season", irrigated:"Irrigated",
    prepare:"Preparing the land", chooseSeed:"Choosing seed", readyPlant:"Ready to plant", planted:"Already planted", growing:"Growing", nearHarvest:"Near harvest",
    buildPlan:"Build my crop plan", addDetailsFirst:"Add farm details first", plannerNote:"Planting time depends on your area and when useful rain begins. Qonna will use the local information available and explain what is still uncertain.",
    farmNote:"FARM NOTE", farmNoteBody:"Planting time and crop care depend on your area, soil and rainfall. Set your farm location for more useful advice.",
    farmCoordinates:"FARM LOCATION", setField:"Set your farm location", noPoint:"No farm location selected. Your device location will not be chosen automatically.",
    latitude:"Latitude", longitude:"Longitude", locationSource:"Location source", notSelected:"Not selected", exactCoordinates:"Use these coordinates",
    openMap:"Open map and place a pin", gpsOptional:"Use device location (optional)", readingGps:"Checking device location…",
    choosePoint:"Choose a point", close:"Close", weatherDetails:"Weather details", notifications:"Notifications", leafPhoto:"Leaf photo", cropGuidance:"Crop guidance",
    rainChance:"Chance of rain", humidity:"Humidity", forecastTime:"Forecast time", noForecast:"The forecast is not available right now.",
    profileTitle:"Farm profile", farmName:"Farm name", woreda:"Woreda / area", mainCrop:"Main crop", farmArea:"Farm size (hectares)", save:"Save details",
    modelScreening:"PHOTO CHECK", needsReview:"Needs a closer look", candidateRanking:"Possible matches", experimentalModel:"This is an experimental photo check, not a confirmed diagnosis.",
    removePhoto:"Remove photo", closeDialog:"Close", mapSearch:"Search", mapSearchPlaceholder:"Search town, woreda, kebele or landmark", mapHint:"Tap the map or move the pin onto your field", useLocation:"Use this location", mapIntro:"Search for a place, move the pin onto your land, or enter exact coordinates.", useCurrentLocation:"Use my current location", fieldCamera:"FIELD CAMERA", takeFieldPhoto:"Take a photo", chooseExisting:"Choose existing photo", allowCamera:"Allow camera access to take a field photo.", photoGuidance:"Choose a clear photo of one affected leaf.", farmProfileSaved:"Farm profile saved on this device only. It is not synced to an account.", farmFormNote:"The crop list covers major Ethiopian crops. Photo screening is experimental and is not a confirmed diagnosis.", farmSizeOptional:"Farm size in hectares (optional)", saveFarmProfile:"Save farm profile", farmNamePlaceholder:"e.g. Family farm", woredaPlaceholder:"e.g. Ada’a", farmSizePlaceholder:"e.g. 1.5", voiceModalTitle:"Talk to Qonna", voiceListening:"I’m listening", voiceThinking:"Qonna is thinking", startListening:"Start listening", listeningAuto:"Listening automatically", voiceHint:"Pause naturally when you finish, or tap Done speaking. Qonna will answer, then listen again.", doneSpeaking:"Done speaking", hearingYou:"HEARING YOU", addPhotoVoice:"Add photo", sendPhoto:"Send photo"
  },
  "አማርኛ": {
    overview:"ዋና ገጽ", chat:"ውይይት", weatherNav:"የአየር ሁኔታ", farmNav:"እርሻዬ", plannerNav:"የሰብል ዕቅድ", locationNav:"የእርሻ ቦታ",
    workspace:"የሥራ ቦታ", yourFarm:"እርሻዎ", profileMissing:"የእርሻ መረጃ አልተሞላም", editProfile:"የእርሻ መረጃ ያስተካክሉ",
    chooseLocation:"የእርሻዎን ቦታ ይምረጡ", finding:"ቦታውን በመፈለግ ላይ…", liveForecast:"የአየር ትንበያ", loadingForecast:"ትንበያውን በመጫን ላይ",
    newChat:"አዲስ ውይይት", recentChats:"የቅርብ ውይይቶች", messages:"መልዕክቶች", historyEmpty:"ያለፉ ውይይቶችዎ እዚህ ይታያሉ።",
    assistant:"QONNA ረዳት", chatWelcome:"ሰላም፣ Qonna ነኝ።", chatWelcomeBody:"በእርሻዎ ላይ ያለውን ይንገሩኝ። መጻፍ፣ መናገር ወይም የቅጠል ፎቶ መላክ ይችላሉ።",
    thinking:"Qonna መልስ እያዘጋጀ ነው…", takePhoto:"ፎቶ አንሳ", uploadPhoto:"ፎቶ ምረጥ", askCrops:"ስለ ሰብልዎ ይጠይቁ…",
    send:"መልዕክት ላክ", addPhoto:"ፎቶ ጨምር", voiceStart:"በድምፅ ይናገሩ", askPlant:"ምን ልዝራ?", askWater:"መቼ ላጠጣ?", leafProblems:"የቅጠል ችግር",
    voicePreparing:"Qonna መልስ እያዘጋጀ ነው…", listening:"እየሰማሁ ነው። ሲጨርሱ ዝም ይበሉ።", voiceReady:"ይጻፉ፣ ፎቶ ይላኩ ወይም በድምፅ ይናገሩ።",
    sameConversation:"በድምፅም በጽሑፍም በአንድ ውይይት", details:"ዝርዝር", currentConditions:"አሁን ያለው ሁኔታ", clear:"ፀሐያማ", partlyCloudy:"በከፊል ደመናማ", rainConditions:"ዝናብ ሊኖር ይችላል", clouds:"ደመናማ",
    wind:"ነፋስ", unavailable:"መረጃ የለም", forecastUnavailable:"የአየር ትንበያ አልተገኘም", loading:"በመጫን ላይ…", forecastDays:"የሰባት ቀን ትንበያ",
    farmDetails:"የእርሻዎ መረጃ", noFarm:"የእርሻ መረጃ አልተጨመረም", addFarm:"እርሻዎን ያክሉ", editFarm:"የእርሻ መረጃ ያስተካክሉ", farmSaved:"የእርሻ መረጃው በዚህ መሣሪያ ላይ ብቻ ተቀምጧል።",
    plannerKicker:"የሰብል እና የዘር ዕቅድ", plannerTitle:"የሚቀጥለውን የእርሻ ሥራ ያቅዱ", startFarm:"በእርሻዎ መረጃ ይጀምሩ",
    plannerIntro:"የእርሻዎን ቦታና የአካባቢውን ሁኔታ ተመልክቶ ተግባራዊ ዕቅድ ያግኙ።",
    season:"የእርሻ ወቅት", stage:"ሰብሉ በምን ደረጃ ላይ ነው?", cropToPlant:"የሚዘሩት ሰብል የትኛው ነው?", cropSearchPlaceholder:"ሰብሎችን ይፈልጉ…", cropNoResults:"ምንም ሰብል አልተገኘም።", kiremt:"ክረምት · ዋናው የዝናብ ወቅት", meher:"\u1218\u12a8\u122d \u00b7 \u12cb\u1293 \u12e8\u1230\u1265\u120d \u121d\u122d\u1275 \u12c8\u1245\u1275", belg:"በልግ · አጭር የዝናብ ወቅት", bega:"በጋ · ደረቅ ወቅት", irrigated:"በመስኖ",
    prepare:"መሬት ማዘጋጀት", chooseSeed:"ዘር መምረጥ", readyPlant:"ለመዝራት ዝግጁ", planted:"ተዘርቷል", growing:"እያደገ ነው", nearHarvest:"ለመሰብሰብ ተቃርቧል",
    buildPlan:"የሰብል ዕቅዴን አዘጋጅ", addDetailsFirst:"መጀመሪያ የእርሻ መረጃ ያክሉ", plannerNote:"የመዝሪያ ጊዜ በአካባቢዎና በዝናቡ መጀመር ላይ ይመረኮዛል። Qonna ያለውን የአካባቢ መረጃ ይጠቀማል።",
    farmNote:"የእርሻ ማስታወሻ", farmNoteBody:"የመዝሪያ ጊዜና የሰብል እንክብካቤ በአካባቢዎ፣ በአፈርዎና በዝናብ ላይ ይመረኮዛሉ። ለተሻለ ምክር የእርሻዎን ቦታ ያስገቡ።",
    farmCoordinates:"የእርሻ ቦታ", setField:"የእርሻዎን ቦታ ያስገቡ", noPoint:"የእርሻ ቦታ አልተመረጠም። የስልክዎ ቦታ በራስ-ሰር አይመረጥም።",
    latitude:"ኬክሮስ", longitude:"ኬንትሮስ", locationSource:"የቦታ ምንጭ", notSelected:"አልተመረጠም", exactCoordinates:"በእነዚህ ቁጥሮች ይጠቀሙ",
    openMap:"ካርታውን ክፈትና ቦታ ምረጥ", gpsOptional:"የመሣሪያውን ቦታ ተጠቀም (አማራጭ)", readingGps:"የመሣሪያውን ቦታ በመፈተሽ ላይ…",
    choosePoint:"ቦታ ይምረጡ", close:"ዝጋ", weatherDetails:"የአየር ሁኔታ ዝርዝር", notifications:"ማሳወቂያዎች", leafPhoto:"የቅጠል ፎቶ", cropGuidance:"የሰብል ምክር",
    rainChance:"የዝናብ ዕድል", humidity:"እርጥበት", forecastTime:"የትንበያ ጊዜ", noForecast:"የአየር ትንበያው አሁን አልተገኘም።",
    profileTitle:"የእርሻ መረጃ", farmName:"የእርሻ ስም", woreda:"ወረዳ / አካባቢ", mainCrop:"ዋና ሰብል", farmArea:"የእርሻ ስፋት (ሄክታር)", save:"መረጃውን አስቀምጥ",
    modelScreening:"የፎቶ ምርመራ", needsReview:"በተጨማሪ መመርመር ያስፈልጋል", candidateRanking:"ሊሆኑ የሚችሉ ምልክቶች", experimentalModel:"ይህ የሙከራ የፎቶ ምርመራ ነው፤ የተረጋገጠ የበሽታ ውሳኔ አይደለም።",
    removePhoto:"ፎቶውን አስወግድ", closeDialog:"ዝጋ", mapSearch:"ፈልግ", mapSearchPlaceholder:"ከተማ፣ ወረዳ፣ ቀበሌ ወይም መለያ ቦታ ይፈልጉ", mapHint:"ካርታውን ይንኩ ወይም ምልክቱን ወደ እርሻዎ ያንቀሳቅሱ", useLocation:"ይህን ቦታ ይጠቀሙ", mapIntro:"ቦታ ይፈልጉ፣ ምልክቱን ወደ እርሻዎ ያንቀሳቅሱ ወይም ትክክለኛ ቁጥሮችን ያስገቡ።", useCurrentLocation:"አሁን ያለሁበትን ቦታ ተጠቀም", fieldCamera:"የእርሻ ካሜራ", takeFieldPhoto:"ፎቶ አንሳ", chooseExisting:"ያለ ፎቶ ምረጥ", allowCamera:"የእርሻ ፎቶ ለማንሳት ካሜራውን ፍቀድ።", photoGuidance:"ችግር ያለበትን አንድ ቅጠል ግልጽ ፎቶ ምረጥ።", farmProfileSaved:"የእርሻ መረጃው በዚህ መሣሪያ ላይ ብቻ ተቀምጧል።", farmFormNote:"ዝርዝሩ ዋና ዋና የኢትዮጵያ ሰብሎችን ይዟል። የፎቶ ምርመራው የሙከራ ነው፣ የተረጋገጠ ውሳኔ አይደለም።", farmSizeOptional:"የእርሻ ስፋት በሄክታር (አማራጭ)", saveFarmProfile:"የእርሻ መረጃ አስቀምጥ", farmNamePlaceholder:"ለምሳሌ፡ የቤተሰብ እርሻ", woredaPlaceholder:"ለምሳሌ፡ አዳአ", farmSizePlaceholder:"ለምሳሌ፡ 1.5", voiceModalTitle:"ከQonna ጋር ይናገሩ", voiceListening:"እየሰማሁ ነው", voiceThinking:"Qonna እያሰበ ነው", voiceSpeaking:"QONNA እየተናገረ ነው", startListening:"መስማት ጀምር", listeningAuto:"በራስ-ሰር እየሰማ ነው", voiceHint:"ሲጨርሱ ትንሽ ዝም ይበሉ ወይም ‘ንግግሬን ጨርሻለሁ’ የሚለውን ይጫኑ። Qonna መልስ ሰጥቶ እንደገና ያዳምጣል።", doneSpeaking:"ንግግሬን ጨርሻለሁ", hearingYou:"እየሰማሁዎት ነው", addPhotoVoice:"ፎቶ ጨምር", sendPhoto:"ፎቶ ላክ"
  },
  "Afaan Oromoo": {
    overview:"Fuula jalqabaa", chat:"Waliin haasa'i", weatherNav:"Haala qilleensaa", farmNav:"Qonna koo", plannerNav:"Karoora midhaanii", locationNav:"Bakka qonnaa",
    workspace:"IDDOO HOJII", yourFarm:"Qonna kee", profileMissing:"Odeeffannoon qonnaa hin guutamne", editProfile:"Odeeffannoo qonnaa sirreessi",
    chooseLocation:"Bakka qonnaa kee filadhu", finding:"Bakka barbaadaa jira…", liveForecast:"Tilmaama qilleensaa", loadingForecast:"Tilmaama fe'aa jira",
    newChat:"Haasa'a haaraa", recentChats:"HAASA'OOTA DHIHOOTII", messages:"ergaa", historyEmpty:"Haasa'oonni kee asitti mul'atu.",
    assistant:"GARGAARAA QONNA", chatWelcome:"Akkam, ani Qonna.", chatWelcomeBody:"Waan qonna kee irratti ta'aa jiru natti himi. Barreessi, dubbadhu, yookaan suuraa baalaa ergi.",
    thinking:"Qonna deebii qopheessaa jira…", takePhoto:"Suuraa ka'i", uploadPhoto:"Suuraa olkaa'i", askCrops:"Waa'ee midhaan kee gaafadhu…",
    send:"Ergaa ergi", addPhoto:"Suuraa dabali", voiceStart:"Sagaleedhaan haasa'i", askPlant:"Maal facaasuu qaba?", askWater:"Yoom bishaan obaasuu qaba?", leafProblems:"Rakkoo baalaa",
    voicePreparing:"Qonna deebii qopheessaa jira…", listening:"Dhaggeeffachaan jira. Yeroo xumurtu callisi.", voiceReady:"Barreessi, suuraa dabali, yookaan sagaleedhaan haasa'i.",
    sameConversation:"Sagaleedhaan yookaan barreessuun, haasa'a tokko keessatti", details:"Bal'inaan", currentConditions:"HAALA AMMAA", clear:"Adiin ifaa", partlyCloudy:"Duumessa muraasa", rainConditions:"Roobni jiraachuu danda'a", clouds:"Duumessa",
    wind:"Bubbee", unavailable:"Hin argamne", forecastUnavailable:"Tilmaamni qilleensaa hin argamne", loading:"Fe'aa jira…", forecastDays:"Tilmaama guyyaa torbaa",
    farmDetails:"ODEEFFANNOO QONNAA KEE", noFarm:"Qonni hin dabalamin", addFarm:"Qonna kee dabali", editFarm:"Odeeffannoo qonnaa sirreessi", farmSaved:"Odeeffannoon qonnaa meeshaa kana irratti qofa kuufameera.",
    plannerKicker:"KAROORA MIDHAANII FI FACHAASAA", plannerTitle:"Hojii qonnaa itti aanu karoorfadhu", startFarm:"Odeeffannoo qonnaa keetiin jalqabi",
    plannerIntro:"Bakka qonnaa keetii fi haala naannoo fayyadamuun karoora hojii argadhu.",
    season:"Yeroo qonnaa", stage:"Midhaan kee sadarkaa kami irra jira?", cropToPlant:"Midhaan kam facaasuu karoorfatte?", cropSearchPlaceholder:"Midhaan barbaadi…", cropNoResults:"Midhaan hin argamne." , kiremt:"Kiremt · yeroo roobaa guddaa", meher:"Meher \u00b7 yeroo oomisha midhaanii guddaa", belg:"Belg · yeroo roobaa gabaabaa", bega:"Bega · yeroo bonaa", irrigated:"Jallisii",
    prepare:"Lafa qopheessuu", chooseSeed:"Sanyii filachuu", readyPlant:"Facaasuuf qophaa'e", planted:"Facaafameera", growing:"Guddachaa jira", nearHarvest:"Sassaabuuf dhiyaate",
    buildPlan:"Karoora midhaanii koo qopheessi", addDetailsFirst:"Dura odeeffannoo qonnaa dabali", plannerNote:"Yeroon facaasaa bakka keetii fi roobni yeroo jalqabu irratti hundaa'a. Qonna odeeffannoo naannoo jiru fayyadama.",
    farmNote:"YAADACHIISA QONNAA", farmNoteBody:"Yeroon facaasaa fi kunuunsi midhaanii bakka, biyyee fi rooba irratti hundaa'u. Gorsa fooyya'aaf bakka qonnaa kee galchi.",
    farmCoordinates:"BAKKA QONNAA", setField:"Bakka qonnaa kee galchi", noPoint:"Bakki qonnaa hin filatamne. Bakki meeshaa keetii ofumaan hin filatamu.",
    latitude:"Latitude", longitude:"Longitude", locationSource:"Madda bakka", notSelected:"Hin filatamne", exactCoordinates:"Koordineetii kana fayyadami",
    openMap:"Kaartaa baniitii bakka mallatteessi", gpsOptional:"Bakki meeshaa fayyadami (filannoo)", readingGps:"Bakka meeshaa ilaalaa jira…",
    choosePoint:"Bakka filadhu", close:"Cufi", weatherDetails:"Bal'ina haala qilleensaa", notifications:"Beeksisoota", leafPhoto:"Suuraa baalaa", cropGuidance:"Gorsa midhaanii",
    rainChance:"Carraa roobaa", humidity:"Jiidhina", forecastTime:"Yeroo tilmaamaa", noForecast:"Tilmaamni qilleensaa amma hin argamne.",
    profileTitle:"Odeeffannoo qonnaa", farmName:"Maqaa qonnaa", woreda:"Aanaa / naannoo", mainCrop:"Midhaan ijoo", farmArea:"Bal'ina qonnaa (heektaara)", save:"Odeeffannoo olkaa'i",
    modelScreening:"QORANSA SUURAA", needsReview:"Dabalataan ilaalamuu qaba", candidateRanking:"Mallattoolee ta'uu danda'an", experimentalModel:"Kun qorannoo suuraa yaalii ti; dhukkuba mirkanaa'e miti.",
    removePhoto:"Suuraa haqi", closeDialog:"Cufi", mapSearch:"Barbaadi", mapSearchPlaceholder:"Magaalaa, aanaa, ganda yookaan mallattoo barbaadi", mapHint:"Kaartaa tuqi yookaan mallattoo gara lafa qonnaa keetti sochoosi", useLocation:"Bakka kana fayyadami", mapIntro:"Bakka barbaadi, mallattoo gara lafa qonnaa keetti sochoosi yookaan koordineetii sirrii galchi.", useCurrentLocation:"Bakka amma jiru fayyadami", fieldCamera:"KAAMERAA QONNAA", takeFieldPhoto:"Suuraa ka'i", chooseExisting:"Suuraa duraan jiru filadhu", allowCamera:"Suuraa qonnaa ka'uuf hayyama kaameraa kenni.", photoGuidance:"Suuraa ifa ta'e kan baala rakkoo qabu tokkoo filadhu.", farmProfileSaved:"Odeeffannoon qonnaa meeshaa kana irratti qofa kuufameera.", farmFormNote:"Tarreen kun midhaan gurguddoo Itoophiyaa ni hammata. Qorannoon suuraa yaalii dha; murtii dhukkubaa mirkanaa'e miti.", farmSizeOptional:"Bal'ina qonnaa heektaaraan (filannoo)", saveFarmProfile:"Odeeffannoo qonnaa olkaa'i", farmNamePlaceholder:"Fakkeenyaaf: Qonna maatii", woredaPlaceholder:"Fakkeenyaaf: Ada'aa", farmSizePlaceholder:"Fakkeenyaaf: 1.5", voiceModalTitle:"Qonna waliin haasa'i", voiceListening:"Dhaggeeffachaan jira", voiceThinking:"Qonna yaadaa jira", voiceSpeaking:"QONNA dubbachaa jira", startListening:"Dhaggeeffachuu jalqabi", listeningAuto:"Ofumaan dhaggeeffachaan jira", voiceHint:"Yeroo xumurtu xiqqoo callisi yookaan ‘Dubbachuu xumureera’ tuqi. Qonna deebii kennee ammas si dhaggeeffata.", doneSpeaking:"Dubbachuu xumureera", hearingYou:"SI DHAGGEEFFACHAA JIRA", addPhotoVoice:"Suuraa dabali", sendPhoto:"Suuraa ergi"
  }
} as const;

const CROP_LABELS: Record<string, [string, string]> = {
  teff: ["ጤፍ", "Xaafii"], wheat: ["ስንዴ", "Qamadii"], barley: ["ገብስ", "Garbuu"], maize: ["በቆሎ", "Boqqolloo"],
  sorghum: ["ማሽላ", "Mishingaa"], "finger-millet": ["ዳጉሳ", "Daagusa"], rice: ["ሩዝ", "Ruuzii"],
  "faba-bean": ["ባቄላ", "Baaqelaa"], "field-pea": ["አተር", "Atara"], chickpea: ["ሽምብራ", "Shumburaa"], lentil: ["ምስር", "Misira"],
  "haricot-bean": ["ቦሎቄ", "Boloqee"], soybean: ["አኩሪ አተር", "Atara sooyaa"], sesame: ["ሰሊጥ", "Saliixaa"],
  "niger-seed": ["ኑግ", "Nuugii"], linseed: ["ተልባ", "Talbaa"], sunflower: ["የሱፍ አበባ", "Abaaboo"], rapeseed: ["ካኖላ", "Kaannoo"],
  groundnut: ["ለውዝ", "Loonii"], tomato: ["ቲማቲም", "Timaatimii"], onion: ["ሽንኩርት", "Shunkurtii"], garlic: ["ነጭ ሽንኩርት", "Shunkurtii adii"],
  "red-pepper": ["ቀይ ቃሪያ", "Qullubbii diimaa"], "ethiopian-kale": ["ጎመን", "Goomman"], cabbage: ["ጎመን ጥቅል", "Kaabaajii"],
  potato: ["ድንች", "Dinnicha"], "sweet-potato": ["ስኳር ድንች", "Dinnicha mi'aawaa"], enset: ["እንሰት", "Aannan muka"],
  coffee: ["ቡና", "Buna"], chat: ["ጫት", "Caatii"], sugarcane: ["ሸንኮራ አገዳ", "Shonkoraa"], ginger: ["ዝንጅብል", "Jinjibila"],
  banana: ["ሙዝ", "Muuzii"], avocado: ["አቮካዶ", "Avokaadoo"], mango: ["ማንጎ", "Maangoo"], orange: ["ብርቱካን", "Burtukaana"], papaya: ["ፓፓያ", "Paappaayaa"]
};

function getCropLabel(crop: (typeof ETHIOPIAN_CROPS)[number], language: Language) {
  if (language === "አማርኛ") return CROP_LABELS[crop.id]?.[0] || crop.name;
  if (language === "Afaan Oromoo") return CROP_LABELS[crop.id]?.[1] || crop.name;
  return crop.name;
}

function getCropId(value: string) {
  const normalized = value.trim().toLocaleLowerCase();
  return ETHIOPIAN_CROPS.find((crop) => crop.name.toLocaleLowerCase() === normalized || crop.id === normalized)?.id
    || ETHIOPIAN_CROPS.find((crop) => crop.name.toLocaleLowerCase().startsWith(normalized))?.id
    || "";
}

function generateConversationTitle(message: string) {
  let cleaned = message
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/[\r\n]+/g, " ")
    .replace(/[\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Farm conversation";

  // Keep one writing system in a title so mixed-script input never produces broken words.
  const count = (pattern: RegExp) => (cleaned.match(pattern) || []).length;
  const ethiopic = count(/\p{Script=Ethiopic}/gu);
  const arabic = count(/\p{Script=Arabic}/gu);
  const latin = count(/\p{Script=Latin}/gu);
  if (ethiopic > latin && ethiopic >= arabic) cleaned = cleaned.replace(/\p{Script=Latin}+/gu, " ").replace(/\p{Script=Arabic}+/gu, " ");
  else if (arabic > latin && arabic > ethiopic) cleaned = cleaned.replace(/\p{Script=Latin}+/gu, " ").replace(/\p{Script=Ethiopic}+/gu, " ");
  else cleaned = cleaned.replace(/\p{Script=Ethiopic}+/gu, " ").replace(/\p{Script=Arabic}+/gu, " ");

  cleaned = cleaned
    .replace(/^(hey|hi|hello|please|can you|could you|tell me|i want to know|i need to know)\b[,:]?\s*/i, "")
    .replace(/[^\p{L}\s'’-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Farm conversation";
  const firstSentence = cleaned.split(/[.!?؟።]+/u)[0].trim();
  const words = firstSentence.split(" ").filter(Boolean);
  let title = words.slice(0, 6).join(" ").replace(/[.,;:!?؟።]+$/gu, "");
  if (/^[\p{Script=Latin}]/u.test(title)) title = title.charAt(0).toLocaleUpperCase() + title.slice(1);
  return title.length > 42 ? `${title.slice(0, 39).trimEnd()}…` : title;
}

function ChatMessageText({ text }: { text: string }) {
  return (
    <div className="chat-rich-text">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>,
          table: ({ children }) => <div className="chat-table-wrap"><table>{children}</table></div>,
          pre: ({ children }) => <div className="chat-code-block">{children}</div>,
          code: ({ children, className }) => className
            ? <code className={className}>{children}</code>
            : <code className="chat-inline-code">{children}</code>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

function getChatWelcome(language: Language) {
  const hour = new Date().getHours();
  const period = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const greetings: Record<Language, Record<string, { title: string; subtitle: string }[]>> = {
    English: {
      morning: [{ title: "Good morning.", subtitle: "What are we growing today?" }, { title: "A fresh day on the farm.", subtitle: "What would you like to figure out?" }, { title: "Morning. Let’s get into it.", subtitle: "Tell me what’s happening in your field." }],
      afternoon: [{ title: "Good afternoon.", subtitle: "What’s happening on your farm?" }, { title: "How’s the day going?", subtitle: "I’m here to help with your next field decision." }, { title: "Let’s make the most of today.", subtitle: "What would you like to work through?" }],
      evening: [{ title: "Good evening.", subtitle: "Let’s plan your next steps in the field." }, { title: "Evening. How can I help?", subtitle: "Ask me about your crops, soil or weather." }, { title: "Ready when you are.", subtitle: "What’s on your mind about the farm?" }]
    },
    "አማርኛ": {
      morning: [{ title: "እንደምን አደሩ?", subtitle: "ዛሬ በእርሻዎ ላይ ምን እንሥራ?" }, { title: "አዲስ ቀን፣ አዲስ የእርሻ ዕቅድ።", subtitle: "ምን ላግዝዎ?" }, { title: "ሰላም! እንዴት ልርዳዎ?", subtitle: "በእርሻዎ ላይ ያለውን ይንገሩኝ።" }],
      afternoon: [{ title: "እንደምን ዋሉ?", subtitle: "ዛሬ ስለ እርሻዎ ምን ማወቅ ይፈልጋሉ?" }, { title: "እንቀጥል?", subtitle: "ቀጣዩን የእርሻ ውሳኔ አብረን እንመልከት።" }, { title: "እዚህ ነኝ፣ ምን ልርዳዎ?", subtitle: "ስለ ሰብል፣ አፈር ወይም ዝናብ ይጠይቁኝ።" }],
      evening: [{ title: "እንደምን አመሹ?", subtitle: "የሚቀጥለውን የእርሻ ሥራ እናቅድ።" }, { title: "መልካም ምሽት።", subtitle: "ዛሬ ምን ላግዝዎ?" }, { title: "ለመርዳት ዝግጁ ነኝ።", subtitle: "ስለ እርሻዎ ያለዎትን ጥያቄ ይጠይቁ።" }]
    },
    "Afaan Oromoo": {
      morning: [{ title: "Akkam bulte?", subtitle: "Har’a waa’ee qonna kee maal haa hojjenne?" }, { title: "Ganama gaarii.", subtitle: "Waan dirree kee irratti ta’aa jiru natti himi." }, { title: "Har’a maal siif haa furuu?", subtitle: "Waa’ee midhaan, biyyee yookaan qilleensaa na gaafadhu." }],
      afternoon: [{ title: "Akkam oolte?", subtitle: "Qonna kee irratti maal siif haa gargaarru?" }, { title: "Hojii qonnaa haa itti fufnu.", subtitle: "Murtii kee isa itti aanu waliin haa ilaallu." }, { title: "As jira, si gargaaruuf.", subtitle: "Waa’ee midhaan, biyyee yookaan roobaa gaafadhu." }],
      evening: [{ title: "Akkam galgala?", subtitle: "Tarkaanfiiwwan qonnaa itti aanan haa karoorfannu." }, { title: "Galgala gaarii.", subtitle: "Har’a maal irratti si gargaaruu?" }, { title: "Yeroo barbaadde qophiidha.", subtitle: "Waan qonna kee irratti yaaddessu natti himi." }]
    }
  };
  const options = greetings[language][period];
  return options[Math.floor(Math.random() * options.length)];
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("አማርኛ");
  const [chatWelcome, setChatWelcome] = useState({ title: "ሰላም!", subtitle: "ዛሬ በእርሻዎ ላይ ምን እንሥራ?" });
  useEffect(() => { document.documentElement.lang = language === "አማርኛ" ? "am" : language === "Afaan Oromoo" ? "om" : "en"; }, [language]);
  const [listening, setListening] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameraStream, setCameraStream] = useState<MediaStream|null>(null);
  const [voiceStatus, setVoiceStatus] = useState("Ready when you are");
  const voiceAmplitudeRef = useRef(0);
  const [voiceSpeaking, setVoiceSpeaking] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const videoRef = useRef<HTMLVideoElement|null>(null);
  const cameraStreamRef = useRef<MediaStream|null>(null);
  const voiceSessionRef = useRef(false);
  const voiceStartingRef = useRef(false);
  const voiceRetryCountRef = useRef(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const fallbackModeRef = useRef(false);
  const voiceAbortRef = useRef<AbortController|null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement|null>(null);
  const audioContextRef = useRef<AudioContext|null>(null);
  const liveSocketRef = useRef<WebSocket|null>(null);
  const liveStreamRef = useRef<MediaStream|null>(null);
  const liveSourceRef = useRef<MediaStreamAudioSourceNode|null>(null);
  const liveWorkletRef = useRef<AudioWorkletNode|null>(null);
  const pendingAudioRef = useRef<ArrayBuffer[]>([]);
  const liveReadyRef = useRef(false);
  const liveFinishingRef = useRef(false);
  const liveSpeechDetectedRef = useRef(false);
  const liveLastSpeechAtRef = useRef(0);
  const liveStartedAtRef = useRef(0);
  const voiceAudioQueueRef = useRef<Promise<void>>(Promise.resolve());
  const chatThreadRef = useRef<HTMLDivElement|null>(null);
  const shouldAutoScrollRef = useRef(true);
  const previousMessageCountRef = useRef(0);
  const chatAbortRef = useRef<AbortController|null>(null);
  const [copiedMessageIndex, setCopiedMessageIndex] = useState<number|null>(null);
  const [speakingMessageIndex, setSpeakingMessageIndex] = useState<number|null>(null);
  const readAloudAudioRef = useRef<HTMLAudioElement|null>(null);
  const readAloudAbortRef = useRef<AbortController|null>(null);
  const [activeTab, setActiveTab] = useState("chat");
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [chatStreaming, setChatStreaming] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const [weather, setWeather] = useState<{temperature:number;humidity:number;wind:number;rain:number|null;code:number;location:string;observedAt:string;forecast:{date:string;high:number;low:number;rain:number|null;precipitation:number|null;humidity:number|null;et0:number|null;code:number}[]}|null>(null);
  const [weatherError, setWeatherError] = useState(false);
  const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([]);
  const [expandedAlertIds, setExpandedAlertIds] = useState<string[]>([]);
  const [browserNotificationStatus, setBrowserNotificationStatus] = useState<"default"|"granted"|"denied"|"unsupported">("default");
  const notifiedAlertIdsRef = useRef<Set<string>>(new Set());
  const [farmIntelligence, setFarmIntelligence] = useState<FarmIntelligenceData | null>(null);
  const [farmIntelligenceLoading, setFarmIntelligenceLoading] = useState(false);
  const [locationCoordinates, setLocationCoordinates] = useState<{lat:number;lon:number}|null>(null);
  const [locationLabel, setLocationLabel] = useState("Choose your farm location");
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationSource, setLocationSource] = useState<"GPS" | "Map" | "Search" | "Coordinates">("Coordinates");
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [locationDraft, setLocationDraft] = useState({ lat: "9", lon: "39.5", label: "Choose a point" });
  const [locationSearch, setLocationSearch] = useState("");
  const [locationResults, setLocationResults] = useState<{ label: string; lat: number; lon: number; type: string }[]>([]);
  const [locationSearchBusy, setLocationSearchBusy] = useState(false);
  const [locationSearchError, setLocationSearchError] = useState("");
  const locationCoordinatesRef = useRef<{lat:number;lon:number}|null>(null);
  const [farmProfileOpen, setFarmProfileOpen] = useState(false);
  const [farmProfile, setFarmProfile] = useState<{name:string;woreda:string;crop:string;area:string}|null>(null);
  const [farmDraft, setFarmDraft] = useState({name:"",woreda:"",crop:"Maize",area:""});
  const [planSeason, setPlanSeason] = useState("Kiremt");
  const [planStage, setPlanStage] = useState("Preparing land");
  const [planCrop, setPlanCrop] = useState("maize");
  const [planCropSearch, setPlanCropSearch] = useState("");
  const [planCropMenuOpen, setPlanCropMenuOpen] = useState(false);
  const [panel, setPanel] = useState<"weather"|"notifications"|"scanner"|null>(null);
  const scanInputRef = useRef<HTMLInputElement|null>(null);
  const voicePhotoInputRef = useRef<HTMLInputElement|null>(null);
  const [chatDraft, setChatDraft] = useState("");
  const [chatMessages, setChatMessages] = useState<{role:"user"|"assistant";text:string;photo?:string;classifier?:ClassifierSummary|null;action?:ChatAction}[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState("");
  const [chatHistoryOpen, setChatHistoryOpen] = useState(false);
  const [chatPhoto, setChatPhoto] = useState<File|null>(null);
  const [chatPhotoUrl, setChatPhotoUrl] = useState("");
  const chatPhotoRef = useRef<HTMLInputElement|null>(null);
  const chatMessagesRef = useRef(chatMessages);
  const languageRef = useRef(language);
  useEffect(() => { if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch((error) => console.warn("Qonna offline shell registration failed", error)); }, []);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("qonna-location-v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Number.isFinite(parsed?.lat) && Number.isFinite(parsed?.lon) && parsed.lat >= 3 && parsed.lat <= 15 && parsed.lon >= 33 && parsed.lon <= 48) {
          locationCoordinatesRef.current = { lat: parsed.lat, lon: parsed.lon };
          setLocationCoordinates({ lat: parsed.lat, lon: parsed.lon });
          setLocationDraft({ lat: String(parsed.lat), lon: String(parsed.lon), label: typeof parsed.label === "string" ? parsed.label : "Saved farm location" });
          setLocationLabel(typeof parsed.label === "string" ? parsed.label : "Saved farm location");
          setLocationSource(parsed.source === "GPS" || parsed.source === "Search" || parsed.source === "Coordinates" ? parsed.source : "Map");
        }
      }
      // Restore the farmer-selected point, including GPS when they explicitly saved it.
    } catch { /* Keep location unset until the farmer chooses it. */ }
  }, []);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("qonna-dismissed-alerts-v1");
      const parsed = saved ? JSON.parse(saved) : [];
      if (Array.isArray(parsed)) setDismissedAlerts(parsed.filter((item): item is string => typeof item === "string").slice(-100));
    } catch { /* Ignore unavailable alert storage. */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem("qonna-dismissed-alerts-v1", JSON.stringify(dismissedAlerts.slice(-100))); }
    catch { /* Alert dismissals are a convenience, not required for app use. */ }
  }, [dismissedAlerts]);
  useEffect(() => { locationCoordinatesRef.current = locationCoordinates; }, [locationCoordinates]);
  useEffect(() => { chatMessagesRef.current = chatMessages; }, [chatMessages]);
  useEffect(() => { languageRef.current = language; }, [language]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("qonna-farm-profile");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.name === "string" && typeof parsed.woreda === "string" && typeof parsed.crop === "string" && typeof parsed.area === "string") {
          setFarmProfile(parsed);
          setFarmDraft(parsed);
          setPlanCrop(getCropId(parsed.crop) || "maize");
        }
      }
    } catch { /* Ignore invalid or unavailable local storage. */ }
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("qonna-crop-plan-v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed?.season === "string" && ["Kiremt", "Meher", "Belg", "Bega", "Irrigated"].includes(parsed.season)) setPlanSeason(parsed.season);
        if (typeof parsed?.stage === "string" && ["Preparing land", "Choosing seed", "Ready to plant", "Already planted", "Growing crop", "Near harvest"].includes(parsed.stage)) setPlanStage(parsed.stage);
        if (typeof parsed?.crop === "string" && getCropId(parsed.crop)) setPlanCrop(getCropId(parsed.crop));
      }
    } catch { /* Keep safe planner defaults if saved data is invalid. */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem("qonna-crop-plan-v1", JSON.stringify({ season: planSeason, stage: planStage, crop: planCrop })); }
    catch { /* Planner persistence is optional. */ }
  }, [planSeason, planStage, planCrop]);

  function saveFarmProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = { ...farmDraft, name: farmDraft.name.trim(), woreda: farmDraft.woreda.trim(), area: farmDraft.area.trim() };
    if (!next.name || !next.woreda) return;
    setFarmProfile(next);
    try { localStorage.setItem("qonna-farm-profile", JSON.stringify(next)); } catch { /* Device storage may be unavailable. */ }
    setFarmProfileOpen(false);
    setVoiceMessage("Your farm profile is saved on this device.");
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem("qonna-chats-v1");
      const parsed = saved ? JSON.parse(saved) : null;
      if (Array.isArray(parsed) && parsed.length) {
        const valid = parsed.filter((item) => item && typeof item.id === "string" && Array.isArray(item.messages)).map((item) => {
          const messages = item.messages.filter((message: { role?: string; text?: unknown }) => (message.role === "user" || message.role === "assistant") && typeof message.text === "string").slice(-500);
          const firstUserMessage = messages.find((message: { role: string; text: string }) => message.role === "user")?.text;
          return {
            id: item.id,
            title: typeof item.title === "string" && item.title.trim() ? item.title : (firstUserMessage ? generateConversationTitle(firstUserMessage) : "New chat"),
            messages,
            updatedAt: Number(item.updatedAt) || Date.now(),
          };
        }).sort((a, b) => b.updatedAt - a.updatedAt);
        setConversations(valid);
        setActiveConversationId(valid[0].id);
        setChatMessages(valid[0].messages);
      } else {
        const legacy = localStorage.getItem("qonna-conversation-v1");
        const messages = legacy ? JSON.parse(legacy) : [];
        if (Array.isArray(messages) && messages.length) {
          const id = String(Date.now());
          const migrated = messages.filter((item) => item && (item.role === "user" || item.role === "assistant") && typeof item.text === "string");
          const first = migrated.find((item) => item.role === "user")?.text || "Farm conversation";
          const initial = [{ id, title: generateConversationTitle(first), messages: migrated, updatedAt: Date.now() }];
          setConversations(initial); setActiveConversationId(id); setChatMessages(migrated);
        }
      }
    } catch { /* Ignore invalid local conversation data. */ }
    setHistoryLoaded(true);
  }, []);

  useEffect(() => {
    if (!historyLoaded || !activeConversationId) return;
    setConversations((items) => items.map((item) => item.id === activeConversationId
      ? { ...item, messages: chatMessages.slice(-500).map(({role,text,action}) => ({role,text,...(action ? {action} : {})})), updatedAt: Date.now() }
      : item));
  }, [chatMessages, activeConversationId, historyLoaded]);

  useEffect(() => {
    if (!historyLoaded) return;
    try { localStorage.setItem("qonna-chats-v1", JSON.stringify([...conversations].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 40))); }
    catch { /* Storage may be full or disabled. */ }
  }, [conversations, historyLoaded]);

  useEffect(() => {
    const thread = chatThreadRef.current;
    if (!thread || !shouldAutoScrollRef.current) {
      previousMessageCountRef.current = chatMessages.length;
      return;
    }
    const newMessageArrived = chatMessages.length > previousMessageCountRef.current;
    previousMessageCountRef.current = chatMessages.length;
    if (newMessageArrived && !chatStreaming) {
      thread.scrollTo({ top: thread.scrollHeight, behavior: "smooth" });
      return;
    }
    // Keep up with streamed tokens without repeatedly restarting a smooth animation.
    thread.scrollTop = thread.scrollHeight;
  }, [chatMessages, chatStreaming, voiceBusy]);

  useEffect(() => {
    let active = true;
    setWeatherError(false);
    if (!locationCoordinates) { setWeather(null); return () => { active = false; }; }
    setWeather(null);
    const query = `?lat=${locationCoordinates.lat}&lon=${locationCoordinates.lon}`;
    fetch(`/api/weather${query}`).then(async (response) => {
      if (!response.ok) throw new Error("Forecast unavailable");
      return response.json();
    }).then((data) => { if (active) setWeather(data); }).catch(() => { if (active) setWeatherError(true); });
    return () => { active = false; };
  }, [locationCoordinates]);

  useEffect(() => {
    const controller = new AbortController();
    if (!locationCoordinates) { setFarmIntelligence(null); setFarmIntelligenceLoading(false); return () => controller.abort(); }
    const latitude = locationCoordinates.lat;
    const longitude = locationCoordinates.lon;
    setFarmIntelligenceLoading(true);
    fetch(`/api/farm-intelligence?lat=${latitude}&lon=${longitude}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Farm intelligence is unavailable");
        return response.json();
      })
      .then((data) => { if (!controller.signal.aborted) setFarmIntelligence(data); })
      .catch(() => { if (!controller.signal.aborted) setFarmIntelligence(null); })
      .finally(() => { if (!controller.signal.aborted) setFarmIntelligenceLoading(false); });
    return () => controller.abort();
  }, [locationCoordinates]);

  const t = copy[language];
  const ui = uiText[language];
  const farmAlerts = buildFarmAlerts({ weather, farmProfile, planStage, planSeason, dismissedIds: dismissedAlerts, language: language as import("@/lib/farm-alerts").AlertLanguage });
  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setBrowserNotificationStatus("unsupported");
      return;
    }
    setBrowserNotificationStatus(Notification.permission === "granted" ? "granted" : Notification.permission === "denied" ? "denied" : "default");
  }, []);
  useEffect(() => {
    if (browserNotificationStatus !== "granted" || typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const saved = localStorage.getItem("qonna-notified-alerts-v1");
      const parsed = saved ? JSON.parse(saved) : [];
      if (Array.isArray(parsed)) parsed.filter((item): item is string => typeof item === "string").forEach((id) => notifiedAlertIdsRef.current.add(id));
    } catch { /* The in-memory set still prevents duplicates during this session. */ }
    const fresh = farmAlerts.filter((alert) => !notifiedAlertIdsRef.current.has(alert.id));
    for (const alert of fresh) {
      try {
        const notification = new Notification("QONNA Â· " + alert.title, { body: alert.message, tag: alert.id, icon: "/icon.png" });
        notification.onclick = () => { window.focus(); setPanel("notifications"); notification.close(); };
        notifiedAlertIdsRef.current.add(alert.id);
      } catch { /* Browser may block notifications in the current context. */ }
    }
    if (fresh.length) {
      try { localStorage.setItem("qonna-notified-alerts-v1", JSON.stringify(Array.from(notifiedAlertIdsRef.current).slice(-100))); }
      catch { /* Duplicate prevention is best effort. */ }
    }
  }, [browserNotificationStatus, farmAlerts]);
  async function enableBrowserNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setBrowserNotificationStatus("unsupported");
      return;
    }
    const permission = await Notification.requestPermission();
    setBrowserNotificationStatus(permission === "granted" ? "granted" : permission === "denied" ? "denied" : "default");
  }
  const cropNames: Record<string, [string, string]> = {
    "Teff":["ጤፍ","Xaafii"],"Wheat (bread / durum)":["ስንዴ","Qamadii"],"Barley (food / malt)":["ገብስ","Garbuu"],"Maize":["በቆሎ","Boqqolloo"],"Sorghum":["ማሽላ","Bisingaa"],"Finger millet":["ዳጉሳ","Daaguu"],"Rice":["ሩዝ","Ruuzii"],
    "Faba bean":["ባቄላ","Baaqelaa"],"Field pea":["አተር","Atara"],"Chickpea":["ሽምብራ","Shumburaa"],"Lentil":["ምስር","Misira"],"Haricot bean":["ቦሎቄ","Baala"],"Soybean":["አኩሪ አተር","Atara sooyaa"],
    "Sesame":["ሰሊጥ","Saliixa"],"Niger seed (noug)":["ኑግ","Nuugii"],"Linseed":["ተልባ","Talbaa"],"Sunflower":["የሱፍ አበባ","Abaaboo"],"Rapeseed":["ካኖላ","Kaannoolaa"],"Groundnut":["ለውዝ","Axxoo"],
    "Tomato":["ቲማቲም","Timaatima"],"Onion":["ሽንኩርት","Qullubbii"],"Garlic":["ነጭ ሽንኩርት","Qullubbii adii"],"Red pepper":["ቃሪያ","Barbaree"],"Ethiopian kale (gomen)":["ጎመን","Raafuu"],"Cabbage":["ጥቅል ጎመን","Raafuu maramaa"],
    "Potato":["ድንች","Dinnicha"],"Sweet potato":["ስኳር ድንች","Dinnicha mi'aawaa"],"Enset":["እንሰት","Warqee"],"Coffee":["ቡና","Buna"],"Chat":["ጫት","Jimaa"],"Sugarcane":["ሸንኮራ አገዳ","Shonkoraa"],"Ginger":["ዝንጅብል","Jinjibila"],
    "Banana":["ሙዝ","Muuzii"],"Avocado":["አቮካዶ","Avokaadoo"],"Mango":["ማንጎ","Maangoo"],"Orange":["ብርቱካን","Burtukaana"],"Papaya":["ፓፓያ","Paappaayaa"]
  };
  const displayCrop = (crop: string) => language === "አማርኛ" ? cropNames[crop]?.[0] || crop : language === "Afaan Oromoo" ? cropNames[crop]?.[1] || crop : crop;
  const locale = language === "English" ? "en-US" : language === "አማርኛ" ? "am-ET" : "om-ET";
  const satelliteScene = farmIntelligence?.satellite?.latestClearScene;
  const mostRecentSatelliteScene = farmIntelligence?.satellite?.latestScene;
  const waporObservations = farmIntelligence?.fao?.observations || [];
  const soilMoisture = waporObservations.find((item) => item.code === "L2-RSM-D" && item.available);
  const evapotranspiration = waporObservations.find((item) => item.code === "L2-AETI-D" && item.available);
  const vegetationGrowth = waporObservations.find((item) => item.code === "L2-NPP-D" && item.available);
  const rainfallHistory = farmIntelligence?.rainfallHistory;
  const soilObservations = farmIntelligence?.soil?.observations || [];
  const soilPh = soilObservations.find((item) => item.code === "phh2o" && item.available);
  const soilClay = soilObservations.find((item) => item.code === "clay" && item.available);
  const soilCarbon = soilObservations.find((item) => item.code === "soc" && item.available);
  const ethioObservations = farmIntelligence?.ethiopianSoil?.observations || [];
  const ethioNitrogen = ethioObservations.find((item) => item.key === "totalNitrogen" && item.available);
  const ethioPotassium = ethioObservations.find((item) => item.key === "exchangeablePotassium" && item.available);
  const ethioPh = ethioObservations.find((item) => item.key === "ph" && item.available);
  const ethioCec = ethioObservations.find((item) => item.key === "cec" && item.available);
  const ethioOrganicMatter = ethioObservations.find((item) => item.key === "organicMatter" && item.available);

  function getConversationHistory() {
    const all = chatMessagesRef.current;
    const selected = all.length > 60 ? [...all.slice(0, 16), ...all.slice(-44)] : all;
    return selected.map((item) => ({ role: item.role, content: item.text }));
  }

  useEffect(() => {
    if (cameraOpen && cameraStream && videoRef.current) videoRef.current.srcObject = cameraStream;
  }, [cameraOpen, cameraStream]);

  function stopLiveCapture() {
    liveReadyRef.current = false;
    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    recordedChunksRef.current = [];
    fallbackModeRef.current = false;
    pendingAudioRef.current = [];
    liveWorkletRef.current?.disconnect();
    liveSourceRef.current?.disconnect();
    liveWorkletRef.current = null;
    liveSourceRef.current = null;
    liveStreamRef.current?.getTracks().forEach((track) => track.stop());
    liveStreamRef.current = null;
    const socket = liveSocketRef.current;
    liveSocketRef.current = null;
    if (socket && socket.readyState < WebSocket.CLOSING) socket.close();
    setListening(false);
    voiceAmplitudeRef.current = 0;
  }

  function queueVoiceAudio(base64: string) {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: "audio/mpeg" }));
    voiceAudioQueueRef.current = voiceAudioQueueRef.current.then(() => new Promise<void>((resolve) => {
      const player = new Audio(url);
      audioPlayerRef.current = player;
      player.onplay = () => setVoiceSpeaking(true);
      player.onended = () => { setVoiceSpeaking(false); URL.revokeObjectURL(url); if (audioPlayerRef.current === player) audioPlayerRef.current = null; resolve(); };
      player.onerror = () => { setVoiceSpeaking(false); URL.revokeObjectURL(url); if (audioPlayerRef.current === player) audioPlayerRef.current = null; resolve(); };
      void player.play().catch((error) => {
        console.error("Qonna streamed audio playback failed", error);
        URL.revokeObjectURL(url);
        setVoiceSpeaking(false);
        if (audioPlayerRef.current === player) audioPlayerRef.current = null;
        resolve();
      });
    }));
  }

  function queueBrowserSpeech(text: string) {
    if (!("speechSynthesis" in window)) return;
    voiceAudioQueueRef.current = voiceAudioQueueRef.current.then(() => new Promise<void>((resolve) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.onstart = () => setVoiceSpeaking(true);
      utterance.onend = () => { setVoiceSpeaking(false); resolve(); };
      utterance.onerror = () => { setVoiceSpeaking(false); resolve(); };
      window.speechSynthesis.speak(utterance);
    }));
  }

  async function processVoiceTranscript(transcript: string) {
    if (!voiceSessionRef.current || !transcript.trim()) {
      if (voiceSessionRef.current) window.setTimeout(() => void startVoiceCapture(), 350);
      return;
    }
    const activeLanguage = languageRef.current;
    const languageCode = activeLanguage === "አማርኛ" ? "am" : activeLanguage === "Afaan Oromoo" ? "om" : "en";
    const voiceAppAction = detectAppAction(transcript);
    const localWeatherQuestion = !isQonnaCropPlanRequest(transcript) && (isWeatherQuestion(transcript) || /የአየር ሁኔታ|በአካባቢዬ የአየር|ዝናብ ይዘንባል|ዛሬ ዝናብ|ነገ ዝናብ/.test(transcript) || /haala qilleensaa|naannoo koo.*rooba|roobni.*har'a|roobni.*boru/.test(transcript.toLowerCase()));
    if (localWeatherQuestion || voiceAppAction === "weather") {
      const reply = getLocalWeatherReply(languageCode);
      setChatMessages((items) => [...items, { role: "user", text: transcript }, { role: "assistant", text: reply.text, action: reply.action }]);
      setVoiceStatus(reply.text);
      queueBrowserSpeech(reply.text);
      if (voiceSessionRef.current) window.setTimeout(() => { if (voiceSessionRef.current) void startVoiceCapture(); }, 700);
      return;
    }
    if (voiceAppAction) {
      const destinationText: Record<ChatAction, string> = {
        "farm-location": languageCode === "am" ? "የእርሻ ቦታዎን እዚህ ያስገቡ።" : languageCode === "om" ? "Bakka qonnaa kee asitti galchi." : "You can set your farm location here.",
        weather: languageCode === "am" ? "የአየር ሁኔታውን እዚህ ይመልከቱ።" : languageCode === "om" ? "Haala qilleensaa asitti ilaali." : "Your local weather is here.",
        "farm-profile": languageCode === "am" ? "የእርሻ መረጃዎን እዚህ ያስተካክሉ።" : languageCode === "om" ? "Odeeffannoo qonnaa kee asitti sirreessi." : "Your farm profile is here.",
        "crop-planner": languageCode === "am" ? "የሰብል ዕቅድዎን እዚህ ያዘጋጁ።" : languageCode === "om" ? "Karoora midhaanii kee asitti qopheessi." : "Your crop planner is here.",
        "leaf-photo": languageCode === "am" ? "ፎቶ ለመጨመር ይህን ይጫኑ።" : languageCode === "om" ? "Suuraa dabaluuf kana tuqi." : "Tap here to add a leaf photo."
      };
      setChatMessages((items) => [...items, { role: "user", text: transcript }, { role: "assistant", text: destinationText[voiceAppAction], action: voiceAppAction }]);
      setVoiceStatus(destinationText[voiceAppAction]);
      queueBrowserSpeech(destinationText[voiceAppAction]);
      if (voiceSessionRef.current) window.setTimeout(() => { if (voiceSessionRef.current) void startVoiceCapture(); }, 700);
      return;
    }
    if (!activeConversationId) {
      const id = String(Date.now());
      setActiveConversationId(id);
      setConversations((items) => [{ id, title: transcript.slice(0, 42) || "Voice conversation", messages: [], updatedAt: Date.now() }, ...items].slice(0, 40));
    }
    const history = getConversationHistory();
    setChatMessages((items) => [...items, { role: "user", text: transcript }]);
    setLiveTranscript("");
    setVoiceBusy(true);
    setChatStreaming(false);
    setVoiceStatus(languageCode === "am" ? "QONNA የመጀመሪያ መልሱን እያዘጋጀ ነው…" : languageCode === "om" ? "QONNA deebii jalqabaa qopheessaa jira…" : "Qonna is thinking and preparing its first sentence…");
    const controller = new AbortController();
    voiceAbortRef.current = controller;
    let answer = "";
    let assistantStarted = false;
    let interruptionListenerStarted = false;
    try {
      const response = await fetch("/api/voice/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, language: languageCode, history, farmProfile, weather, locationLabel, farmIntelligence }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        throw new Error(voiceCopy[languageRef.current].serviceUnavailable);
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let pending = "";
      const handleEvent = (frame: string) => {
        const lines = frame.split("\n");
        const eventName = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
        const dataLine = lines.find((line) => line.startsWith("data:"))?.slice(5).trim();
        if (!eventName || !dataLine) return;
        const data = JSON.parse(dataLine);
        if (eventName === "text") {
          answer += data.text || "";
          setChatStreaming(true);
          if (!interruptionListenerStarted) {
            interruptionListenerStarted = true;
            window.setTimeout(() => {
              if (voiceSessionRef.current && voiceBusy) void startVoiceCapture(true);
            }, 0);
          }
          setVoiceStatus(languageCode === "om" ? "QONNA deebii kee kennaa jira…" : languageCode === "am" ? "QONNA መልስ እየሰጠ ነው…" : "Qonna is speaking…");
          assistantStarted = true;
          setChatMessages((items) => {
            if (items[items.length - 1]?.role === "assistant") {
              const next = [...items];
              next[next.length - 1] = { ...next[next.length - 1], text: next[next.length - 1].text + (data.text || "") };
              return next;
            }
            return [...items, { role: "assistant", text: data.text || "" }];
          });
        } else if (eventName === "audio") {
          queueVoiceAudio(data.data);
        } else if (eventName === "voice_error") {
          setVoiceStatus(voiceCopy[languageRef.current].replyUnavailable);
        } else if (eventName === "sentence" && languageCode === "en") {
          queueBrowserSpeech(data.text || "");
        } else if (eventName === "error") {
          throw new Error(data.message || "Qonna could not finish its reply.");
        } else if (eventName === "done" && typeof data.answer === "string") {
          answer = data.answer;
        }
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        pending += decoder.decode(value, { stream: true });
        let boundary = pending.indexOf("\n\n");
        while (boundary !== -1) {
          const frame = pending.slice(0, boundary);
          pending = pending.slice(boundary + 2);
          handleEvent(frame);
          boundary = pending.indexOf("\n\n");
        }
      }
      if (pending.trim()) handleEvent(pending);
      await voiceAudioQueueRef.current;
      if (!assistantStarted && answer.trim()) setChatMessages((items) => [...items, { role: "assistant", text: answer }]);
      setVoiceStatus(voiceCopy[languageRef.current].listening);
    } catch (cause) {
      if (voiceSessionRef.current && !(cause instanceof DOMException && cause.name === "AbortError")) {
        const message = languageCode === "om" ? "Dhiifama, deebii kee xumuruun hin danda'amu. Irra deebi'ii yaali." : languageCode === "am" ? "ይቅርታ፣ መልሱን ማጠናቀቅ አልተቻለም። እንደገና ይሞክሩ።" : cause instanceof Error ? cause.message : "Qonna could not complete that reply.";
        setVoiceStatus(message);
        if (!answer) setChatMessages((items) => [...items, { role: "assistant", text: message }]);
      }
    } finally {
      voiceAbortRef.current = null;
      setChatStreaming(false);
      setVoiceBusy(false);
      if (voiceSessionRef.current) window.setTimeout(() => { if (voiceSessionRef.current) void startVoiceCapture(); }, 450);
    }
  }

  async function finishFallbackCapture() {
    if (!fallbackModeRef.current || liveFinishingRef.current) return;
    liveFinishingRef.current = true;
    setListening(false);
    setVoiceBusy(true);
    const voiceLanguage = languageRef.current;
    const statusLanguageCode = voiceLanguage === "Afaan Oromoo" ? "om" : voiceLanguage === "አማርኛ" ? "am" : "en";
    setVoiceStatus(statusLanguageCode === "om" ? "Gaaffii kee QONNAf ergaa jira…" : statusLanguageCode === "am" ? "ጥያቄዎን ወደ QONNA በመላክ ላይ…" : "Sending your recorded question to QONNA…");
    const recorder = mediaRecorderRef.current;
    let stopSessionAfterFailure = false;
    try {
      if (!recorder) throw new Error("Audio recording is unavailable. Please try voice again.");
      await new Promise<void>((resolve) => {
        if (recorder.state === "inactive") { resolve(); return; }
        recorder.addEventListener("stop", () => resolve(), { once: true });
        try { recorder.stop(); } catch { resolve(); }
      });
      const chunks = [...recordedChunksRef.current];
      const mimeType = recorder.mimeType || chunks.find((chunk) => chunk.type)?.type || "audio/webm";
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size < 700) throw new Error("I didn't catch enough speech. Please try again and speak a little closer to the microphone.");
      const audioFile = new File([blob], "qonna-voice.webm", { type: mimeType });
      const activeLanguage = languageRef.current;
      const languageCode = activeLanguage === "አማርኛ" ? "am" : activeLanguage === "Afaan Oromoo" ? "om" : "en";
      const history = getConversationHistory();
      stopLiveCapture();
      liveFinishingRef.current = false;
      voiceStartingRef.current = false;
      if (!voiceSessionRef.current) return;

      const form = new FormData();
      form.append("audio", audioFile, audioFile.name);
      form.append("language", languageCode);
      form.append("history", JSON.stringify(history));
      form.append("farmProfile", JSON.stringify(farmProfile));
      form.append("weather", JSON.stringify(weather));
      form.append("locationLabel", locationLabel);
      form.append("farmIntelligence", JSON.stringify(farmIntelligence));
      const controller = new AbortController();
      voiceAbortRef.current = controller;
      const response = await fetch("/api/voice/turn", { method: "POST", body: form, signal: controller.signal });
      const result = await response.json();
      if (!response.ok && response.status === 429) {
        stopSessionAfterFailure = true;
        throw new Error(languageCode === "om"
          ? "Tajaajilli sagalee Afaan Oromoo amma illee qabameera. Yeroo muraasa booda sagalee irra deebi'ii yaali."
          : "The speech provider is still at capacity. Please close voice and try again shortly.");
      }
      if (!response.ok) throw new Error(result.error || "QONNA couldn't understand that recording. Please try again.");
      if (!voiceSessionRef.current) return;
      const recognizedText = result.transcript || "Voice message";
      const fallbackAction = detectAppAction(recognizedText);
      const fallbackWeatherQuestion = isWeatherQuestion(recognizedText) || /የአየር ሁኔታ|በአካባቢዬ የአየር|ዝናብ ይዘንባል|ዛሬ ዝናብ|ነገ ዝናብ/.test(recognizedText) || /haala qilleensaa|naannoo koo.*rooba|roobni.*har'a|roobni.*boru/.test(recognizedText.toLowerCase());
      if (fallbackWeatherQuestion || fallbackAction === "weather") {
        const reply = getLocalWeatherReply(languageCode);
        setChatMessages((items) => [...items, { role: "user", text: recognizedText }, { role: "assistant", text: reply.text, action: reply.action }]);
        setLiveTranscript("");
        setVoiceStatus(reply.text);
        queueBrowserSpeech(reply.text);
        await voiceAudioQueueRef.current;
        return;
      }
      if (fallbackAction) {
        const destinationText: Record<ChatAction, string> = {
          "farm-location": languageCode === "am" ? "የእርሻ ቦታዎን እዚህ ያስገቡ።" : languageCode === "om" ? "Bakka qonnaa kee asitti galchi." : "You can set your farm location here.",
          weather: languageCode === "am" ? "የአየር ሁኔታውን እዚህ ይመልከቱ።" : languageCode === "om" ? "Haala qilleensaa asitti ilaali." : "Your local weather is here.",
          "farm-profile": languageCode === "am" ? "የእርሻ መረጃዎን እዚህ ያስተካክሉ።" : languageCode === "om" ? "Odeeffannoo qonnaa kee asitti sirreessi." : "Your farm profile is here.",
          "crop-planner": languageCode === "am" ? "የሰብል ዕቅድዎን እዚህ ያዘጋጁ።" : languageCode === "om" ? "Karoora midhaanii kee asitti qopheessi." : "Your crop planner is here.",
          "leaf-photo": languageCode === "am" ? "ፎቶ ለመጨመር ይህን ይጫኑ።" : languageCode === "om" ? "Suuraa dabaluuf kana tuqi." : "Tap here to add a leaf photo."
        };
        setChatMessages((items) => [...items, { role: "user", text: recognizedText }, { role: "assistant", text: destinationText[fallbackAction], action: fallbackAction }]);
        setLiveTranscript("");
        setVoiceStatus(destinationText[fallbackAction]);
        queueBrowserSpeech(destinationText[fallbackAction]);
        await voiceAudioQueueRef.current;
        return;
      }
      setChatMessages((items) => [
        ...items,
        { role: "user", text: recognizedText },
        { role: "assistant", text: result.answer || "I couldn't prepare an answer." },
      ]);
      setLiveTranscript("");
      if (result.audioDataUrl) {
        const player = new Audio(result.audioDataUrl);
        audioPlayerRef.current = player;
        await new Promise<void>((resolve) => {
          const finish = () => {
            setVoiceSpeaking(false);
            if (audioPlayerRef.current === player) audioPlayerRef.current = null;
            resolve();
          };
          player.onplay = () => setVoiceSpeaking(true);
          player.onended = finish;
          player.onerror = finish;
          void player.play().catch(finish);
        });
      } else if (languageCode === "en" && result.answer) {
        queueBrowserSpeech(result.answer);
        await voiceAudioQueueRef.current;
      } else if (result.voiceError) {
        setVoiceStatus(voiceCopy[languageRef.current].replyUnavailable);
      }
      setVoiceStatus(languageCode === "om" ? "Amma dubbachuu dandeessa. QONNA si dhaggeeffachaa jira." : languageCode === "am" ? "አሁን መናገር ይችላሉ። QONNA እያዳመጠ ነው።" : "Your turn. I'm listening…");
    } catch (cause) {
      if (stopSessionAfterFailure) {
        voiceSessionRef.current = false;
        stopLiveCapture();
      }
      if (voiceSessionRef.current || stopSessionAfterFailure) {
        const message = cause instanceof Error && /enough speech|recording is empty/i.test(cause.message)
          ? (statusLanguageCode === "am" ? "ድምፅዎ በቂ ሁኔታ አልተቀረጸም። ማይክሮፎኑ አጠገብ ቀርበው እንደገና ይናገሩ።" : statusLanguageCode === "om" ? "Sagaleen kee gahaa hin waraabamne. Mikirofoonitti dhiyaadhuutii irra deebi'ii dubbadhu." : "I didn't catch enough speech. Please try again and speak a little closer to the microphone.")
          : statusLanguageCode === "om"
            ? "Dhiifama, gaaffii kee sirriitti hubachuu hin dandeenye. Irra deebi'ii yaali."
            : statusLanguageCode === "am"
              ? "ይቅርታ፣ ጥያቄዎን በትክክል መረዳት አልቻልኩም። እንደገና ይሞክሩ።"
              : cause instanceof Error ? cause.message : voiceCopy.English.startFailed;
        setVoiceStatus(message);
      }
    } finally {
      voiceAbortRef.current = null;
      setVoiceBusy(false);
      liveFinishingRef.current = false;
      voiceStartingRef.current = false;
      if (voiceSessionRef.current) window.setTimeout(() => { if (voiceSessionRef.current) void startVoiceCapture(); }, 450);
    }
  }

  function finishLiveCapture() {
    if (fallbackModeRef.current) { void finishFallbackCapture(); return; }
    if (liveFinishingRef.current) return;
    const socket = liveSocketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN || !liveReadyRef.current) return;
    liveFinishingRef.current = true;
    setVoiceStatus(voiceCopy[languageRef.current].finishing);
    liveWorkletRef.current?.port.postMessage({ flush: true });
  }

  function closeVoice() {
    voiceSessionRef.current = false;
    voiceAbortRef.current?.abort();
    voiceAbortRef.current = null;
    if (audioPlayerRef.current) { audioPlayerRef.current.pause(); audioPlayerRef.current.src = ""; audioPlayerRef.current = null; }
    window.speechSynthesis?.cancel();
    stopLiveCapture();
    if (audioContextRef.current && audioContextRef.current.state !== "closed") void audioContextRef.current.close();
    audioContextRef.current = null;
    setVoiceOpen(false);
    setListening(false);
    setVoiceBusy(false);
    setVoiceSpeaking(false);
    setLiveTranscript("");
    voiceAmplitudeRef.current = 0;
    setVoiceStatus(voiceCopy[languageRef.current].sessionEnded);
  }

  async function openVoice() {
    voiceRetryCountRef.current = 0;
    voiceSessionRef.current = true;
    if (typeof AudioContext !== "undefined") {
      try {
        if (!audioContextRef.current || audioContextRef.current.state === "closed") audioContextRef.current = new AudioContext({ sampleRate: 16000 });
        void audioContextRef.current.resume();
      } catch { /* Microphone setup reports unsupported audio devices. */ }
    }
    setVoiceOpen(true);
    setVoiceStatus(languageRef.current === "አማርኛ" ? "ማይክሮፎኑ እስኪዘጋጅ ይጠብቁ። ‘እየሰማሁ ነው’ ሲታይ ይናገሩ።" : languageRef.current === "Afaan Oromoo" ? "Mikirofoonichi hanga qophaa'utti eegi. ‘Dhaggeeffachaan jira’ erga mul'atee booda dubbadhu." : "Wait until the microphone says ‘I’m listening’ before you speak.");
    window.setTimeout(() => { if (voiceSessionRef.current) void startVoiceCapture(); }, 80);
  }

  async function startVoiceCapture(allowDuringReply = false) {
    if (!voiceSessionRef.current || listening || (voiceBusy && !allowDuringReply) || voiceStartingRef.current) return;
    voiceStartingRef.current = true;
    let stream: MediaStream | null = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === "undefined") throw new Error(voiceCopy[languageRef.current].micUnsupported);
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
      if (!voiceSessionRef.current) { stream.getTracks().forEach((track) => track.stop()); voiceStartingRef.current = false; return; }
      const context = audioContextRef.current && audioContextRef.current.state !== "closed" ? audioContextRef.current : new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = context;
      await context.resume();
      if (context.sampleRate !== 16000) throw new Error(voiceCopy[languageRef.current].sampleRate);
      await context.audioWorklet.addModule("/scribe-pcm-worklet.js");
      const source = context.createMediaStreamSource(stream);
      const worklet = new AudioWorkletNode(context, "qonna-scribe-pcm");
      const mute = context.createGain();
      mute.gain.value = 0;
      source.connect(worklet);
      worklet.connect(mute);
      mute.connect(context.destination);
      liveStreamRef.current = stream;
      liveSourceRef.current = source;
      liveWorkletRef.current = worklet;
      liveReadyRef.current = false;
      pendingAudioRef.current = [];
      liveFinishingRef.current = false;
      liveSpeechDetectedRef.current = false;
      liveStartedAtRef.current = Date.now();
      liveLastSpeechAtRef.current = liveStartedAtRef.current;
      fallbackModeRef.current = false;
      if (typeof MediaRecorder !== "undefined") {
        try {
          recordedChunksRef.current = [];
          const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : undefined;
          const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
          recorder.ondataavailable = (event) => { if (event.data.size) recordedChunksRef.current.push(event.data); };
          recorder.start(250);
          mediaRecorderRef.current = recorder;
        } catch (error) {
          console.warn("QONNA audio fallback recorder unavailable", error);
          mediaRecorderRef.current = null;
        }
      }

      const code = languageRef.current === "አማርኛ" ? "am" : languageRef.current === "Afaan Oromoo" ? "om" : "en";
      const ticketResponse = await fetch("/api/voice/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: code }),
      });
      const ticket = await ticketResponse.json().catch(() => ({})) as { error?: string; retryAfterSeconds?: number; code?: string; websocketUrl?: string; token?: string };
      if (!voiceSessionRef.current) {
        stopLiveCapture();
        voiceStartingRef.current = false;
        return;
      }
      if (!ticketResponse.ok && (ticketResponse.status === 429 || (ticketResponse.status >= 500 && ticket.code !== "VOICE_NOT_CONFIGURED"))) {
        if (mediaRecorderRef.current?.state === "recording") {
          fallbackModeRef.current = true;
          voiceStartingRef.current = false;
          liveFinishingRef.current = false;
          liveSpeechDetectedRef.current = false;
          liveStartedAtRef.current = Date.now();
          liveLastSpeechAtRef.current = liveStartedAtRef.current;
          setListening(true);
          setLiveTranscript(voiceCopy[languageRef.current].recordingTranscript);
          setVoiceStatus(voiceCopy[languageRef.current].busyRecording);
          worklet.port.onmessage = (event) => {
            const frame = event.data as Float32Array | null;
            if (!frame || !fallbackModeRef.current || liveFinishingRef.current) return;
            let sum = 0;
            for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
            const rms = Math.sqrt(sum / frame.length);
            const now = Date.now();
            voiceAmplitudeRef.current = Math.min(1, rms * 12);
            if (rms > 0.009) {
              liveSpeechDetectedRef.current = true;
              liveLastSpeechAtRef.current = now;
            }
            const speechEnded = liveSpeechDetectedRef.current && now - liveLastSpeechAtRef.current > 1900 && now - liveStartedAtRef.current > 1400;
            const maxDuration = now - liveStartedAtRef.current > 60000;
            const noSpeechTimeout = !liveSpeechDetectedRef.current && now - liveStartedAtRef.current > 20000;
            if (speechEnded || maxDuration || noSpeechTimeout) void finishFallbackCapture();
          };
          return;
        }
        const retryHeader = ticketResponse.headers.get("Retry-After");
        const retryAfter = Math.max(1, Math.min(60, Number(ticket.retryAfterSeconds || retryHeader || 10)));
        const retryCount = voiceRetryCountRef.current;
        if (retryCount < 1 && retryAfter <= 20 && voiceSessionRef.current) {
          voiceRetryCountRef.current = retryCount + 1;
          setVoiceStatus(`${voiceCopy[languageRef.current].retrying} ${retryAfter} ${languageRef.current === "አማርኛ" ? "ሰከንድ ውስጥ እንደገና እንሞክራለን።" : languageRef.current === "Afaan Oromoo" ? "sekondii keessatti irra deebi'ee yaalla." : "seconds."}`);
          stopLiveCapture();
          voiceStartingRef.current = false;
          window.setTimeout(() => { if (voiceSessionRef.current) void startVoiceCapture(); }, retryAfter * 1000);
          return;
        }
        throw new Error(ticket.error || voiceCopy[languageRef.current].serviceUnavailable);
      }
      if (!ticketResponse.ok) throw new Error(ticket.error || voiceCopy[languageRef.current].serviceUnavailable);
      if (!ticket.websocketUrl || !ticket.token) throw new Error(voiceCopy[languageRef.current].serviceUnavailable);
      const socket = new WebSocket(ticket.websocketUrl);
      liveSocketRef.current = socket;

      worklet.port.onmessage = (event) => {
        const frame = event.data as Float32Array | null;
        if (!frame) {
          if (liveFinishingRef.current && socket.readyState === WebSocket.OPEN) {
            window.setTimeout(() => { if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "audio.finish" })); }, 120);
          }
          return;
        }
        let sum = 0;
        const pcm = new ArrayBuffer(frame.length * 2);
        const view = new DataView(pcm);
        for (let i = 0; i < frame.length; i++) {
          const sample = Math.max(-1, Math.min(1, frame[i]));
          sum += sample * sample;
          view.setInt16(i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
        }
        const rms = Math.sqrt(sum / frame.length);
        const now = Date.now();
        voiceAmplitudeRef.current = Math.min(1, rms * 12);
        if (rms > 0.009) {
          liveSpeechDetectedRef.current = true;
          liveLastSpeechAtRef.current = now;
        }
        if (!liveFinishingRef.current && socket.readyState === WebSocket.OPEN) {
          if (liveReadyRef.current) socket.send(pcm);
          else if (pendingAudioRef.current.length < 20) pendingAudioRef.current.push(pcm);
        }
        if (!liveFinishingRef.current && ((liveSpeechDetectedRef.current && now - liveLastSpeechAtRef.current > 1900 && now - liveStartedAtRef.current > 1400) || now - liveStartedAtRef.current > 60000 || (!liveSpeechDetectedRef.current && now - liveStartedAtRef.current > 20000))) {
          finishLiveCapture();
        }
      };

      socket.onopen = () => socket.send(JSON.stringify({ type: "session.authenticate", token: ticket.token }));
      socket.onmessage = (message) => {
        let event: { type?: string; text?: string; data?: { text?: string }; error?: { message?: string } };
        try { event = JSON.parse(message.data); } catch { return; }
        if (event.type === "session.created") {
          voiceRetryCountRef.current = 0;
          const fallbackRecorder = mediaRecorderRef.current;
          mediaRecorderRef.current = null;
          if (fallbackRecorder && fallbackRecorder.state !== "inactive") fallbackRecorder.stop();
          recordedChunksRef.current = [];
          liveReadyRef.current = true;
          for (const frame of pendingAudioRef.current) socket.send(frame);
          pendingAudioRef.current = [];
          setListening(true);
          setVoiceStatus(voiceAbortRef.current ? (languageRef.current === "አማርኛ" ? "QONNA እየተናገረ ነው። ለማቋረጥ ይናገሩ።" : languageRef.current === "Afaan Oromoo" ? "QONNA dubbachaa jira. Addaan kutuuf dubbadhu." : "QONNA is speaking. Talk anytime to interrupt.") : (languageRef.current === "አማርኛ" ? "እየሰማሁ ነው። አሁን መናገር ይችላሉ።" : languageRef.current === "Afaan Oromoo" ? "Dhaggeeffachaan jira. Amma dubbachuu dandeessa." : "I’m listening. You can speak now."));
        } else if (event.type === "transcript.partial") {
          setLiveTranscript(event.text || "");
          if (audioPlayerRef.current || window.speechSynthesis?.speaking) {
            voiceAbortRef.current?.abort();
            voiceAbortRef.current = null;
            if (audioPlayerRef.current) {
              audioPlayerRef.current.pause();
              audioPlayerRef.current.src = "";
              audioPlayerRef.current = null;
            }
            window.speechSynthesis?.cancel();
            voiceAudioQueueRef.current = Promise.resolve();
            setVoiceBusy(false);
            setVoiceStatus(voiceCopy[languageRef.current].interruptListening);
          } else {
            setVoiceStatus(voiceCopy[languageRef.current].listeningLive);
          }
        } else if (event.type === "transcript.completed") {
          const finalText = event.data?.text || event.text || "";
          stopLiveCapture();
          voiceStartingRef.current = false;
          void processVoiceTranscript(finalText);
        } else if (event.type === "error") {
          stopLiveCapture();
          voiceStartingRef.current = false;
          setVoiceStatus(voiceCopy[languageRef.current].transcriptionFailed);
          if (voiceSessionRef.current) window.setTimeout(() => void startVoiceCapture(), 900);
        }
      };
      socket.onerror = () => {
        if (voiceSessionRef.current) {
          stopLiveCapture();
          voiceStartingRef.current = false;
          setVoiceStatus(voiceCopy[languageRef.current].connectionFailed);
        }
      };
      socket.onclose = () => {
        if (voiceSessionRef.current && !liveFinishingRef.current) {
          const hadConnected = liveReadyRef.current;
          stopLiveCapture();
          voiceStartingRef.current = false;
          setVoiceStatus(hadConnected
            ? `${voiceCopy[languageRef.current].connectionClosed} ${voiceCopy[languageRef.current].reconnecting}`
            : voiceCopy[languageRef.current].connectionFailed);
          window.setTimeout(() => void startVoiceCapture(), 900);
        }
      };
      setVoiceStatus(voiceCopy[languageRef.current].opening);
    } catch (cause) {
      voiceStartingRef.current = false;
      stream?.getTracks().forEach((track) => track.stop());
      stopLiveCapture();
      const name = cause instanceof DOMException ? cause.name : "";
      const message = name === "NotAllowedError" || name === "SecurityError"
        ? voiceCopy[languageRef.current].micPermission
        : name === "NotFoundError"
          ? voiceCopy[languageRef.current].micMissing
          : name === "NotReadableError" || name === "AbortError"
            ? voiceCopy[languageRef.current].micBusy
            : cause instanceof TypeError
              ? voiceCopy[languageRef.current].connectionFailed
              : cause instanceof Error && /could not connect|failed to fetch|networkerror/i.test(cause.message)
                ? voiceCopy[languageRef.current].connectionFailed
                : cause instanceof Error ? cause.message : voiceCopy[languageRef.current].startFailed;
      setVoiceStatus(message);
    }
  }

  async function openCamera() {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access needs a secure browser context. Open QONNA on localhost or HTTPS, or choose an existing photo.");
      setCameraOpen(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      cameraStreamRef.current = stream;
      setCameraStream(stream);
      setCameraOpen(true);
    } catch {
      setCameraError("Camera permission was blocked or no camera is available. Allow camera access, or choose a photo instead.");
      setCameraOpen(true);
    }
  }

  useEffect(() => () => { cameraStreamRef.current?.getTracks().forEach((track) => track.stop()); }, []);

  function closeCamera() {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    setCameraStream(null);
    setCameraOpen(false);
  }

  function captureCameraPhoto() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setCameraError("The camera is still starting. Try again in a moment.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) { setCameraError("Couldn't capture the photo. Please try again."); return; }
      attachChatPhoto(new File([blob], `qonna-field-${Date.now()}.jpg`, { type: "image/jpeg" }));
      closeCamera();
    }, "image/jpeg", 0.9);
  }

  function applySelectedLocation(lat: number, lon: number, label: string, source: "GPS" | "Map" | "Search" | "Coordinates") {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 3 || lat > 15 || lon < 33 || lon > 48) {
      setLocationSearchError("Choose a point inside Ethiopia (latitude 3–15, longitude 33–48).");
      return;
    }
    const next = { lat, lon };
    locationCoordinatesRef.current = next;
    setLocationCoordinates(next);
    setLocationAccuracy(null);
    setLocationSource(source);
    const fallbackLabel = label.trim() || (lat.toFixed(6) + ", " + lon.toFixed(6));
    setLocationLabel(fallbackLabel);
    try { localStorage.setItem("qonna-location-v1", JSON.stringify({ ...next, label: fallbackLabel, source })); } catch { /* Storage may be unavailable. */ }
    setLocationSearchError("");
    void fetch("/api/location?lat=" + lat + "&lon=" + lon).then(async (response) => response.ok ? response.json() : null).then((place) => {
      const current = locationCoordinatesRef.current;
      if (!place?.label || !current || current.lat !== lat || current.lon !== lon) return;
      setLocationLabel(place.label);
      try { localStorage.setItem("qonna-location-v1", JSON.stringify({ ...next, label: place.label, source })); } catch { /* Storage may be unavailable. */ }
    }).catch(() => undefined);
  }

  async function searchLocation(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const query = locationSearch.trim();
    if (query.length < 2) { setLocationSearchError("Enter a town, woreda, kebele or landmark."); return; }
    setLocationSearchBusy(true);
    setLocationSearchError("");
    try {
      const response = await fetch("/api/location/search?q=" + encodeURIComponent(query));
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Search is unavailable.");
      setLocationResults(payload.results || []);
      if (!payload.results?.length) setLocationSearchError("No matching Ethiopian places. Try another spelling or place the pin manually.");
    } catch (error) {
      setLocationSearchError(error instanceof Error ? error.message : "Place search is unavailable.");
    } finally { setLocationSearchBusy(false); }
  }

  function handleUseMyLocation() {
    if (!("geolocation" in navigator)) {
      setLocationLabel("Location unavailable");
      setVoiceMessage("This device or browser does not provide GPS location.");
      return;
    }
    setLocationBusy(true);
    setLocationLabel("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const accuracy = position.coords.accuracy;
        if (lat < 3 || lat > 15 || lon < 33 || lon > 48) {
          setLocationCoordinates(null);
          setLocationAccuracy(accuracy);
          setLocationLabel("Outside supported area");
          setVoiceMessage("QONNA currently provides its agricultural datasets for Ethiopia. Your device location was detected but is outside the supported coverage.");
          setLocationBusy(false);
          return;
        }
        locationCoordinatesRef.current = { lat, lon };
        setLocationCoordinates({ lat, lon });
        setLocationDraft({ lat: String(lat), lon: String(lon), label: "GPS device location" });
        setLocationAccuracy(accuracy);
        setLocationSource("GPS");
        setLocationLabel("GPS point · " + lat.toFixed(5) + ", " + lon.toFixed(5));
        try {
          localStorage.setItem("qonna-location-v1", JSON.stringify({ lat, lon, label: "GPS point · " + lat.toFixed(5) + ", " + lon.toFixed(5), source: "GPS" }));
          const response = await fetch("/api/location?lat=" + lat + "&lon=" + lon);
          if (response.ok) {
            const place = await response.json();
            if (locationCoordinatesRef.current?.lat === lat && locationCoordinatesRef.current?.lon === lon && place.label) {
              setLocationDraft({ lat: String(lat), lon: String(lon), label: place.label });
              setLocationLabel(place.label);
              localStorage.setItem("qonna-location-v1", JSON.stringify({ lat, lon, label: place.label, source: "GPS" }));
            }
          }
        } catch { /* Coordinates remain authoritative if reverse geocoding is offline. */ }
        setLocationBusy(false);
      },
      (error) => {
        setLocationAccuracy(null);
        setLocationLabel(error.code === error.PERMISSION_DENIED ? "Location permission needed" : "Location unavailable");
        setVoiceMessage(error.code === error.PERMISSION_DENIED
          ? "Allow location access in your browser or device settings, then tap the location button again."
          : "QONNA could not read GPS. Check that location services are enabled and try again.");
        setLocationBusy(false);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  }

  function startNewChat() {
    const id = String(Date.now());
    setConversations((items) => [{ id, title: "New chat", messages: [], updatedAt: Date.now() },
      ...items.map((item) => item.id === activeConversationId
        ? { ...item, messages: chatMessagesRef.current.map(({role,text,action}) => ({role,text,...(action ? {action} : {})})), updatedAt: Date.now() }
        : item)].slice(0, 40));
    setActiveConversationId(id);
    setChatWelcome(getChatWelcome(language));
    setChatMessages([]);
    setChatDraft("");
    setChatPhoto(null);
    if (chatPhotoUrl) URL.revokeObjectURL(chatPhotoUrl);
    setChatPhotoUrl("");
    setActiveTab("chat");
  }

  function selectChatConversation(conversation: ChatConversation) {
    setConversations((items) => items.map((item) => item.id === activeConversationId
      ? { ...item, messages: chatMessagesRef.current.map(({role,text,action}) => ({role,text,...(action ? {action} : {})})), updatedAt: Date.now() }
      : item));
    setActiveConversationId(conversation.id);
    setChatMessages(conversation.messages);
    setChatDraft("");
    setActiveTab("chat");
  }

  function openFarmLocationFromChat() {
    setActiveTab("location");
    setChatHistoryOpen(false);
    setLocationDraft({ lat: String(locationCoordinates?.lat ?? 9), lon: String(locationCoordinates?.lon ?? 39.5), label: locationCoordinates ? locationLabel : "Choose a point" });
    setLocationPickerOpen(true);
  }

  function handleChatAction(action: ChatAction) {
    setChatHistoryOpen(false);
    if (action === "farm-location") { openFarmLocationFromChat(); return; }
    if (action === "weather") { setActiveTab("weather"); return; }
    if (action === "farm-profile") { setActiveTab("farm"); setFarmProfileOpen(true); return; }
    if (action === "crop-planner") { setActiveTab("planner"); return; }
    if (action === "leaf-photo") { setActiveTab("chat"); chatPhotoRef.current?.click(); }
  }

  function getSelectedFarmLocation() {
    let coordinates = locationCoordinatesRef.current;
    let label = locationLabel;
    if (!coordinates) {
      try {
        const saved = localStorage.getItem("qonna-location-v1");
        const parsed = saved ? JSON.parse(saved) : null;
        if (parsed && Number.isFinite(parsed.lat) && Number.isFinite(parsed.lon) && parsed.lat >= 3 && parsed.lat <= 15 && parsed.lon >= 33 && parsed.lon <= 48) {
          coordinates = { lat: parsed.lat, lon: parsed.lon };
          label = typeof parsed.label === "string" ? parsed.label : "Saved farm location";
          locationCoordinatesRef.current = coordinates;
          setLocationCoordinates(coordinates);
          setLocationLabel(label);
          setLocationSource(parsed.source === "GPS" || parsed.source === "Search" || parsed.source === "Coordinates" ? parsed.source : "Map");
        }
      } catch { /* Keep location unset if saved data cannot be read. */ }
    }
    return coordinates ? { coordinates, label } : null;
  }

  function createCropPlanPrompt() {
    const selectedFarm = getSelectedFarmLocation();
    const selectedCrop = ETHIOPIAN_CROPS.find((item) => item.id === planCrop) || ETHIOPIAN_CROPS[0];
    const crop = getCropLabel(selectedCrop, language);
    const cropForPrompt = language === "English" ? crop : crop + " (" + selectedCrop.name + ")";
    const area = farmProfile?.area ? farmProfile.area + " hectares" : "";
    const coordinates = selectedFarm
      ? selectedFarm.coordinates.lat + ", " + selectedFarm.coordinates.lon
      : language === "አማርኛ" ? "አልተመረጠም" : language === "Afaan Oromoo" ? "hin filatamne" : "not selected";
    const seasonLabels: Record<string, [string, string, string]> = {
      Kiremt: ["ክረምት (ዋናው የዝናብ ወቅት)", "Ganna (yeroo roobaa guddaa)", "Kiremt (main rainy season)"],
      Meher: ["መኸር", "Arfaasaa", "Meher"],
      Belg: ["በልግ", "Belg", "Belg (short rains)"],
      Bega: ["በጋ (ደረቅ ወቅት)", "Bona (yeroo bonaa)", "Bega (dry season)"],
      Irrigated: ["በመስኖ", "Jallisii", "Irrigated"]
    };
    const stageLabels: Record<string, [string, string, string]> = {
      "Preparing land": ["መሬት ማዘጋጀት", "Lafa qopheessuu", "Preparing land"],
      "Choosing seed": ["ዘር መምረጥ", "Sanyii filachuu", "Choosing seed"],
      "Ready to plant": ["ለመዝራት ዝግጁ", "Facaasuuf qophaa'aa", "Ready to plant"],
      "Already planted": ["ተዘርቷል", "Dhaabameera", "Already planted"],
      "Growing crop": ["በእድገት ላይ", "Midhaan guddachaa jira", "Growing crop"],
      "Near harvest": ["ለመከር ተቃርቧል", "Haamaa ga'eera", "Near harvest"]
    };
    const languageIndex = language === "አማርኛ" ? 0 : language === "Afaan Oromoo" ? 1 : 2;
    const season = seasonLabels[planSeason]?.[languageIndex] || planSeason;
    const stage = stageLabels[planStage]?.[languageIndex] || planStage;
    const farmContext = language === "አማርኛ" ? "ሰብል፦ " + cropForPrompt + "። ወረዳ/አካባቢ፦ " + (farmProfile?.woreda || "አልተገለጸም") + "።" + (area ? " የእርሻ ስፋት፦ " + area + "።" : "") + " የእርሻ መጋጠሚያ፦ " + coordinates + "።" : language === "Afaan Oromoo" ? "Midhaan: " + cropForPrompt + ". Aanaa/naannoo: " + (farmProfile?.woreda || "hin ibsamne") + "." + (area ? " Bal’ina qonnaa: " + area + "." : "") + " Koordineetii qonnaa: " + coordinates + "." : "Crop: " + cropForPrompt + ". Woreda/area: " + (farmProfile?.woreda || "not provided") + "." + (area ? " Farm size: " + area + "." : "") + " Farm coordinates: " + coordinates + ".";
    const farmContextWithSeed = farmContext;
    if (language === "አማርኛ") {
      return "ለ" + crop + " በ" + season + " ወቅት ተግባራዊና በአካባቢው ሁኔታ ላይ የተመሠረተ የሰብል ዕቅድ አዘጋጅ።\n" +
        "የእርሻ መረጃ፦ " + farmContextWithSeed + "\nአሁን ያለው የሰብል ደረጃ፦ " + stage + "።\n\n" +
        "ከዚህ መልዕክት ጋር የተላኩትን የእርሻ መረጃዎች፣ የአካባቢ ግብርና አውድ፣ የአፈር መረጃ፣ ያለፈውን የዝናብ መጠንና የአየር ትንበያ ተጠቀም። እያንዳንዱን ምክር በተገኘው የአካባቢ ማስረጃ ላይ መሠረት አድርግ። ያልተገኘ መረጃ እንዳለ አትፍጠር፤ ግምቶችንና የመረጃ ገደቦችን ግልጽ አድርግ።\n\n" +
        "በቀላልና ግልጽ አማርኛ መልስ። በዚህ የሰብል ደረጃ ላይ አሁን ማድረግ ያለብኝን ቅድሚያ የተሰጣቸው ቀጣይ እርምጃዎች ዘርዝር፤ በተገቢው ጊዜ ምን ማድረግ እንዳለብኝ፣ ምን እንደማረጋግጥና ምን እንደማስወግድ አብራራ። ትክክለኛ የዘር ወይም የማዳበሪያ መጠን ለመስጠት በቂ መረጃ ከሌለ ግምት አታቅርብ። በመጨረሻም አሁን ማድረግ ያለብኝን አንድ ቀጣይ እርምጃ ግለጽ።";
    }
    if (language === "Afaan Oromoo") {
      return "Midhaan " + crop + "f yeroo " + season + " karoora qonnaa qabatamaa fi haala naannoo irratti hundaa'e qopheessi.\n" +
        "Odeeffannoo qonnaa: " + farmContextWithSeed + "\nSadarkaan midhaan amma jiru: " + stage + ".\n\n" +
        "Odeeffannoo qonnaa, haala qonnaa naannoo, odeeffannoo biyyee, rooba darbe fi tilmaama qilleensaa ergaa kana waliin kenname fayyadami. Gorsi hundi ragaa naannoo jiru irratti haa hundaa'u. Odeeffannoo hin jirre hin uumini; tilmaama fi daangaa odeeffannoo ifatti ibsi.\n\n" +
        "Afaan Oromoo salphaa fi ifa ta'een deebisi. Sadarkaa midhaan amma jiru kana irratti tarkaanfiiwwan itti aanan dursa isaanii irratti hundaa'uun tarreessi. Yoom maal gochuu akka qabu, maal mirkaneessuu akka qabu fi maal irraa of qusachuu akka qabu ibsi. Ragaan gahaan yoo hin jirre hamma sanyii yookaan xaa'oo sirrii tilmaamaan hin kennin. Dhuma irratti tarkaanfii tokko kan amma fudhachuu qabu ifatti himi.";
    }
    return "Create a practical, locally grounded " + planSeason + " season plan for " + crop + ".\n" +
      "Farm context: " + farmContextWithSeed + "\nCurrent crop stage: " + planStage + ".\n\n" +
      "Use the farm intelligence, local agriculture context, soil information, rainfall history and forecast supplied with this message. Ground every recommendation in the available local evidence. Do not invent missing data; clearly identify estimates, uncertainty and data limitations.\n\n" +
      "Answer in simple, clear English. Give prioritized next actions for the current crop stage, including what to do and when, what to check, and what to avoid. Do not guess exact seed or fertilizer rates when the available evidence is insufficient. End with the single most useful action to take next.";
  }

  function isFarmLocationQuestion(message: string) {
    return /\b(where\s+is|what(?:'s|\s+is)|show\s+me)\s+(?:my\s+)?(?:farm\s+)?location\b|\bwhere\s+is\s+my\s+farm\b|\bmy\s+farm\s+located\b|የእርሻዬ\s*ቦታ|እርሻዬ\s*የት\s*ነው|bakka\s+qonnaa\s+koo\s+eessa/i.test(message.trim());
  }

  function isWeatherQuestion(message: string) {
    return isQonnaWeatherQuestion(message)
      || /የአየር ሁኔታ|ዝናብ/.test(message)
      || /haala qilleensaa|rooba/i.test(message);
  }

  function detectAppAction(message: string): ChatAction | null {
    return resolveQonnaCapability(message);
  }

  function getLocalWeatherReply(languageCode: "en" | "am" | "om") {
    const selected = getSelectedFarmLocation();
    if (!selected) return { text: languageCode === "am" ? "የአካባቢዎን የአየር ሁኔታ ለማየት መጀመሪያ የእርሻ ቦታዎን በQONNA ውስጥ ያስገቡ። ቦታዎን ካስቀመጡ በኋላ የአሁኑን ሁኔታና የ7 ቀን ትንበያ እናሳይዎታለን።" : languageCode === "om" ? "Haala qilleensa naannoo keetii ilaaluuf, jalqaba bakka qonnaa kee QONNA keessatti galchi. Erga bakka kee kuuftee booda haala ammaa fi tilmaama guyyaa torbaa si agarsiifna." : "To check the weather for your area, first add your farm location in QONNA. Once it is saved, I can show the current conditions and 7-day forecast.", action: "farm-location" as const };
    if (!weather) return { text: languageCode === "am" ? "የእርሻ ቦታዎ ተመርጧል፣ ግን የአየር ትንበያው እየተጫነ ነው ወይም ለጊዜው አልተገኘም። የአየር ሁኔታ ገጹን ይክፈቱና እንደገና ይሞክሩ።" : languageCode === "om" ? "Bakka qonnaa kee filatameera, garuu tilmaamni qilleensaa fe'amaa jira yookaan yeroo ammaa hin argamu. Fuula Haala Qilleensaa baniitii irra deebi'ii yaali." : "Your farm location is set, but the forecast is still loading or temporarily unavailable. Open Weather to check it again.", action: "weather" as const };
    const condition = weather.code === 0 ? "clear" : weather.code <= 3 ? "partly cloudy" : weather.code <= 67 ? "rainy" : "cloudy";
    const text = languageCode === "am" ? selected.label + " አካባቢ አሁን " + weather.temperature + "°C ነው። እርጥበት " + weather.humidity + "% እና ነፋስ " + weather.wind + " ኪ.ሜ/ሰ ነው። የዛሬ የዝናብ ዕድል " + (weather.rain == null ? "አልተገኘም" : weather.rain + "%") + " ነው። የ7 ቀን ትንበያውን በWeather ገጽ ላይ ይመልከቱ።" : languageCode === "om" ? "Naannoo " + selected.label + " keessatti amma ho'i " + weather.temperature + "°C dha. Jiidhinni " + weather.humidity + "% fi saffisni bubbee " + weather.wind + " km/h dha. Carraan rooba har'aa " + (weather.rain == null ? "hin jiru" : weather.rain + "%") + " dha. Tilmaama guyyaa torbaa fuula Haala Qilleensaa irratti ilaali." : "Around " + selected.label + ", it is currently " + weather.temperature + "°C with " + condition + " skies. Humidity is " + weather.humidity + "% and wind is " + weather.wind + " km/h. Today's chance of rain is " + (weather.rain == null ? "unavailable" : weather.rain + "%") + ". Open Weather for the full 7-day forecast.";
    return { text, action: "weather" as const };
  }

  async function requestConversationTitle(conversationId: string, firstMessage: string, languageCode: "en" | "am" | "om", hasPhoto: boolean) {
    try {
      const response = await fetch("/api/title", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: firstMessage, language: languageCode, hasPhoto })
      });
      if (!response.ok) return;
      const result = await response.json();
      if (typeof result.title !== "string" || !result.title.trim()) return;
      setConversations((items) => items.map((item) =>
        item.id === conversationId && (item.title === "New chat" || item.title === "Generating title…")
          ? { ...item, title: result.title.trim() }
          : item
      ));
    } catch {
      // Keep the neutral "New chat" label if title generation is temporarily unavailable.
    }
  }

  function stopReadAloud() {
    readAloudAbortRef.current?.abort();
    readAloudAbortRef.current = null;
    readAloudAudioRef.current?.pause();
    if (readAloudAudioRef.current) readAloudAudioRef.current.currentTime = 0;
    readAloudAudioRef.current = null;
    setSpeakingMessageIndex(null);
  }

  async function readAloudChatMessage(text: string, index: number) {
    if (speakingMessageIndex === index) { stopReadAloud(); return; }
    stopReadAloud();
    const plainText = text
      .replaceAll("*", "")
      .replaceAll("#", "")
      .replaceAll("`", "")
      .replaceAll(">", " ")
      .replaceAll("[", "")
      .replaceAll("]", "")
      .replaceAll("(", " ")
      .replaceAll(")", " ")
      .replaceAll("\n", " ")
      .replaceAll("\r", " ")
      .trim();
    if (!plainText) return;

    const controller = new AbortController();
    readAloudAbortRef.current = controller;
    setSpeakingMessageIndex(index);
    setVoiceMessage("");
    try {
      const response = await fetch("/api/voice/read-aloud", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: plainText,
          language: language === "አማርኛ" ? "am" : language === "Afaan Oromoo" ? "om" : "en",
        }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.audioDataUrl !== "string") {
        throw new Error(data.error || (language === "አማርኛ" ? "የድምፅ መልሱን ማዘጋጀት አልተቻለም።" : language === "Afaan Oromoo" ? "Sagalee deebii qopheessuu hin dandeenye." : "Couldn't prepare spoken playback."));
      }
      if (controller.signal.aborted) return;
      const audio = new Audio(data.audioDataUrl);
      readAloudAudioRef.current = audio;
      readAloudAbortRef.current = null;
      audio.onended = () => {
        if (readAloudAudioRef.current === audio) {
          readAloudAudioRef.current = null;
          setSpeakingMessageIndex(null);
        }
      };
      audio.onerror = () => {
        if (readAloudAudioRef.current === audio) {
          readAloudAudioRef.current = null;
          setSpeakingMessageIndex(null);
          setVoiceMessage(language === "አማርኛ" ? "የድምፅ መልሱን ማጫወት አልተቻለም።" : language === "Afaan Oromoo" ? "Sagalee deebii taphachiisuu hin dandeenye." : "Couldn't play the spoken response.");
        }
      };
      await audio.play();
    } catch (error) {
      if (controller.signal.aborted) return;
      readAloudAbortRef.current = null;
      setSpeakingMessageIndex(null);
      setVoiceMessage(error instanceof Error ? error.message : (language === "አማርኛ" ? "ድምፅ ማጫወት አልተቻለም።" : language === "Afaan Oromoo" ? "Sagalee taphachiisuu hin dandeenye." : "Read aloud failed. Please try again."));
    }
  }

  useEffect(() => () => {
    readAloudAbortRef.current?.abort();
    readAloudAudioRef.current?.pause();
  }, []);

  async function copyChatMessage(text: string, index: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessageIndex(index);
      window.setTimeout(() => setCopiedMessageIndex((current) => current === index ? null : current), 1600);
    } catch {
      setVoiceMessage(language === "አማርኛ" ? "መልሱን መቅዳት አልተቻለም።" : language === "Afaan Oromoo" ? "Deebii waraabuu hin dandeenye." : "Couldn't copy this response. Check clipboard permission.");
    }
  }

  function stopChatGeneration() {
    const controller = chatAbortRef.current;
    if (!controller) return;
    controller.abort();
    chatAbortRef.current = null;
    setChatStreaming(false);
    setVoiceBusy(false);
  }

  function regenerateLastResponse() {
    if (chatAbortRef.current) return;
    const messages = chatMessagesRef.current;
    let assistantIndex = messages.length - 1;
    while (assistantIndex >= 0 && messages[assistantIndex].role !== "assistant") assistantIndex--;
    if (assistantIndex < 0) return;
    let userIndex = assistantIndex - 1;
    while (userIndex >= 0 && messages[userIndex].role !== "user") userIndex--;
    if (userIndex < 0 || !messages[userIndex].text.trim() || messages[userIndex].photo) return;
    const prompt = messages[userIndex].text;
    const historyOverride = messages.slice(0, userIndex).map((item) => ({ role: item.role, content: item.text }));
    setChatMessages(messages.slice(0, userIndex + 1));
    void sendChatMessage(prompt, { regenerate: true, historyOverride });
  }

  async function sendChatMessage(userPrompt = "", options?: { regenerate?: boolean; historyOverride?: { role: "user" | "assistant"; content: string }[] }) {
    const message = userPrompt.trim() || chatDraft.trim();
    const photoFile = chatPhoto;
    const photoUrl = chatPhotoUrl;
    if ((!message && !photoFile) || voiceBusy) return;
    const isFirstMessage = !options?.regenerate && (!activeConversationId || chatMessagesRef.current.length === 0);
    let conversationId = activeConversationId;
    if (!conversationId) {
      conversationId = String(Date.now());
      setActiveConversationId(conversationId);
      setConversations((items) => [{ id: conversationId, title: "New chat", messages: [], updatedAt: Date.now() }, ...items].slice(0, 40));
    }
    const history = options?.historyOverride ?? getConversationHistory();
    const languageCode = language === "አማርኛ" ? "am" : language === "Afaan Oromoo" ? "om" : "en";
    if (isFirstMessage) void requestConversationTitle(conversationId, message, languageCode, Boolean(photoFile));
    if (!options?.regenerate) setChatMessages((items) => [...items, { role: "user", text: message || (photoFile ? "Photo attached" : ""), photo: photoUrl }]);
    setChatDraft("");
    setAttachmentMenuOpen(false);

    const selectedFarmLocation = getSelectedFarmLocation();
    if (!photoFile && isFarmLocationQuestion(message)) {
      const reply = selectedFarmLocation
        ? languageCode === "am"
          ? "የእርሻ ቦታዎ " + selectedFarmLocation.label + " ነው። መጋጠሚያዎቹ " + selectedFarmLocation.coordinates.lat.toFixed(5) + ", " + selectedFarmLocation.coordinates.lon.toFixed(5) + " ናቸው።"
          : languageCode === "om"
            ? "Bakki qonnaa kee " + selectedFarmLocation.label + " dha. Koordineetii isaa " + selectedFarmLocation.coordinates.lat.toFixed(5) + ", " + selectedFarmLocation.coordinates.lon.toFixed(5) + " dha."
            : "Your saved farm location is " + selectedFarmLocation.label + ". Its coordinates are " + selectedFarmLocation.coordinates.lat.toFixed(5) + ", " + selectedFarmLocation.coordinates.lon.toFixed(5) + "."
        : languageCode === "am"
          ? "በዚህ መሣሪያ ላይ የተቀመጠ የእርሻ ቦታ ማግኘት አልቻልኩም። Farm location ይክፈቱና የተመረጠው ቦታ መኖሩን ያረጋግጡ።"
          : languageCode === "om"
            ? "Bakka qonnaa kuufame meeshaa kana irratti arguu hin dandeenye. Farm location baniitii bakka filatame mirkaneessi."
            : "I can't read a saved farm location on this device right now. Open Farm location and check whether your pin is still there.";
      setChatMessages((items) => [...items, { role: "assistant", text: reply }]);
      return;
    }

    const appAction = !photoFile ? detectAppAction(message) : null;
    const localWeatherQuestion = !isQonnaCropPlanRequest(message) && (isWeatherQuestion(message) || /የአየር ሁኔታ|በአካባቢዬ የአየር|ዝናብ ይዘንባል|ዛሬ ዝናብ|ነገ ዝናብ/.test(message) || /haala qilleensaa|naannoo koo.*rooba|roobni.*har'a|roobni.*boru/.test(message.toLowerCase()));
    if (!photoFile && (appAction === "weather" || localWeatherQuestion)) {
      const reply = getLocalWeatherReply(languageCode);
      setChatMessages((items) => [...items, { role: "assistant", text: reply.text, action: reply.action }]);
      return;
    }
    if (!photoFile && appAction) {
      const labels: Record<ChatAction, string> = {
        "farm-location": languageCode === "am" ? "የእርሻ ቦታዎን እዚህ ማስገባት ይችላሉ።" : languageCode === "om" ? "Bakka qonnaa kee asitti galchuu dandeessa." : "You can set or update your farm location here.",
        weather: languageCode === "am" ? "የአካባቢዎን የአየር ትንበያ እዚህ ይመልከቱ።" : languageCode === "om" ? "Tilmaama qilleensa naannoo kee asitti ilaali." : "Your local weather and 7-day forecast are here.",
        "farm-profile": languageCode === "am" ? "የእርሻ መረጃዎን እዚህ ያስተካክሉ።" : languageCode === "om" ? "Odeeffannoo qonnaa kee asitti sirreessi." : "View or update your farm profile here.",
        "crop-planner": languageCode === "am" ? "የሰብል ዕቅድዎን እዚህ ያዘጋጁ።" : languageCode === "om" ? "Karoora midhaanii kee asitti qopheessi." : "Build your crop and planting plan here.",
        "leaf-photo": languageCode === "am" ? "የቅጠል ወይም የሰብል ፎቶ እዚህ ይጨምሩ።" : languageCode === "om" ? "Suuraa baalaa yookaan midhaanii asitti dabali." : "Add a leaf or crop photo here for screening."
      };
      setChatMessages((items) => [...items, { role: "assistant", text: labels[appAction], action: appAction }]);
      return;
    }

    setVoiceBusy(true);
    setChatStreaming(false);
    const requestController = new AbortController();
    chatAbortRef.current = requestController;
    let assistantPlaceholderAdded = false;
    try {
      let chatWeather = weather;
      let chatFarmIntelligence = farmIntelligence;
      const chatFarmLocation = selectedFarmLocation?.coordinates ?? locationCoordinates;
      const chatLocationLabel = selectedFarmLocation?.label ?? locationLabel;

      // Crop plans must use a fresh, coordinate-matched snapshot. The background
      // effects above are intentionally asynchronous, so their state may still
      // be empty (or belong to the previous pin) when the farmer submits a plan.
      if (!photoFile && isQonnaCropPlanRequest(message)) {
        if (chatFarmLocation) {
          const lat = chatFarmLocation.lat;
          const lon = chatFarmLocation.lon;
          const [weatherResult, intelligenceResult] = await Promise.allSettled([
            fetch(`/api/weather?lat=${lat}&lon=${lon}`, { cache: "no-store", signal: requestController.signal }).then(async (res) => {
              if (!res.ok) throw new Error("Weather data unavailable");
              return res.json();
            }),
            fetch(`/api/farm-intelligence?lat=${lat}&lon=${lon}`, { cache: "no-store", signal: requestController.signal }).then(async (res) => {
              if (!res.ok) throw new Error("Farm intelligence unavailable");
              return res.json();
            })
          ]);
          chatWeather = weatherResult.status === "fulfilled" ? weatherResult.value : null;
          chatFarmIntelligence = intelligenceResult.status === "fulfilled" ? intelligenceResult.value : null;
          setWeather(chatWeather);
          setFarmIntelligence(chatFarmIntelligence);
          setWeatherError(weatherResult.status === "rejected");
          setFarmIntelligenceLoading(false);
        } else {
          chatWeather = null;
          chatFarmIntelligence = null;
        }
      }

      if (photoFile) {
        const body = new FormData();
        body.append("image", photoFile);
        body.append("message", message);
        body.append("language", languageCode);
        body.append("crop", farmProfile?.crop || "");
        body.append("history", JSON.stringify(history));
        body.append("weather", JSON.stringify(weather));
        body.append("locationLabel", locationLabel);
        body.append("farmIntelligence", JSON.stringify(farmIntelligence));
        const response = await fetch("/api/plant/analyze", { method: "POST", body, signal: requestController.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Qonna couldn’t answer right now.");
        setChatMessages((items) => [...items, { role: "assistant", text: result.answer, classifier: result.classifier ?? null }]);
      } else {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, language: languageCode, history, farmProfile, crop: isQonnaCropPlanRequest(message) ? (ETHIOPIAN_CROPS.find((item) => item.id === planCrop)?.name || farmProfile?.crop || "") : (farmProfile?.crop || ""), locationCoordinates: chatFarmLocation, weather: chatWeather, locationLabel: chatLocationLabel, farmIntelligence: chatFarmIntelligence }),
          signal: requestController.signal
        });
        if (!response.ok) {
          const result = await response.json().catch(() => ({}));
          throw new Error(result.error || "Qonna couldn’t answer right now.");
        }
        if (!response.body) throw new Error("Qonna could not start a streamed reply.");
        if (!response.headers.get("content-type")?.includes("text/event-stream")) {
          const result = await response.json();
          if (typeof result.answer !== "string") throw new Error(result.error || "Qonna couldn’t answer right now.");
          setChatMessages((items) => [...items, { role: "assistant", text: result.answer }]);
        } else {
          setChatMessages((items) => [...items, { role: "assistant", text: "" }]);
          assistantPlaceholderAdded = true;
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let pending = "";
          let streamedAnswer = "";
          let streamError = "";
          let streamCompleted = false;
          const updateAssistant = (text: string) => {
            setChatMessages((items) => {
              const next = [...items];
              const last = next[next.length - 1];
              if (last?.role === "assistant") next[next.length - 1] = { ...last, text };
              return next;
            });
          };
          const handleEvent = (frame: string) => {
            const lines = frame.split("\n");
            const eventName = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
            const dataLine = lines.find((line) => line.startsWith("data:"))?.slice(5).trim();
            if (!eventName || !dataLine) return;
            const data = JSON.parse(dataLine);
            if (eventName === "text") {
              streamedAnswer += data.text || "";
              setChatStreaming(true);
              updateAssistant(streamedAnswer);
            } else if (eventName === "replace") {
              streamedAnswer = data.text || "";
              updateAssistant(streamedAnswer);
            } else if (eventName === "done" && typeof data.answer === "string") {
              streamCompleted = true;
              streamedAnswer = data.answer;
              updateAssistant(streamedAnswer);
            } else if (eventName === "error") {
              streamError = data.message || "Qonna couldn’t finish the reply.";
            }
          };
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            pending += decoder.decode(value, { stream: true });
            let boundary = pending.indexOf("\n\n");
            while (boundary !== -1) {
              handleEvent(pending.slice(0, boundary));
              pending = pending.slice(boundary + 2);
              boundary = pending.indexOf("\n\n");
            }
          }
          pending += decoder.decode();
          if (pending.trim()) handleEvent(pending);
          if (streamError) throw new Error(streamError);
          if (!streamCompleted) throw new Error("The connection ended before Qonna finished. Your partial answer is still here. Try regenerating it.");
          if (!streamedAnswer.trim()) throw new Error("Qonna returned an empty answer. Please try again.");
        }
      }
      setChatPhoto(null);
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      setChatPhotoUrl("");
    } catch (cause) {
      if (requestController.signal.aborted || (cause instanceof DOMException && cause.name === "AbortError")) {
        setChatMessages((items) => assistantPlaceholderAdded && items[items.length - 1]?.role === "assistant" && !items[items.length - 1].text.trim() ? items.slice(0, -1) : items);
        return;
      }
      const errorMessage = cause instanceof Error ? cause.message : "The message could not be sent.";
      setChatMessages((items) => {
        if (assistantPlaceholderAdded && items[items.length - 1]?.role === "assistant") {
          const next = [...items];
          const last = next[next.length - 1];
          next[next.length - 1] = { ...last, text: last.text ? last.text + "\n\n" + errorMessage : errorMessage };
          return next;
        }
        return [...items, { role: "assistant", text: errorMessage }];
      });
    } finally {
      if (chatAbortRef.current === requestController) chatAbortRef.current = null;
      setChatStreaming(false);
      setVoiceBusy(false);
      if (voiceSessionRef.current) {
        setVoiceStatus(voiceCopy[languageRef.current].photoChecked);
        window.setTimeout(() => { if (voiceSessionRef.current) void startVoiceCapture(); }, 550);
      }
    }
  }

  function attachChatPhoto(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setVoiceMessage("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setVoiceMessage("Choose a photo smaller than 10 MB.");
      return;
    }
    if (chatPhotoUrl) URL.revokeObjectURL(chatPhotoUrl);
    setChatPhoto(file);
    setChatPhotoUrl(URL.createObjectURL(file));
    setVoiceMessage("Photo ready. Add the crop name, then send it for analysis.");
  }

  return (
    <main className={activeTab === "chat" ? "app-shell mobile-chat-mode" : "app-shell"} lang={language === "አማርኛ" ? "am" : language === "Afaan Oromoo" ? "om" : "en"}>
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <aside className="desktop-sidebar">
        <a className="brand desktop-brand" href="#top"><span className="brand-mark"><Image src="/icon.png" alt="" width={30} height={30} className="qonna-brand-logo" /></span><span>qonna<span className="brand-dot">.</span></span></a>
        <div className="sidebar-caption">{ui.workspace}</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {[[ "chat", ui.chat, Mic ], [ "weather", ui.weatherNav, Sun ], [ "farm", ui.farmNav, Sprout ], [ "planner", ui.plannerNav, CalendarDays ], [ "location", ui.locationNav, MapPin ]].map(([key,label,Icon]) => {
            const I = Icon as typeof CloudSun;
            return <button key={key as string} className={activeTab === key ? "sidebar-link active" : "sidebar-link"} onClick={() => {
              const next = key as string;
              setActiveTab(next);
              if (next === "location") {
                setLocationDraft({ lat: String(locationCoordinates?.lat ?? 9), lon: String(locationCoordinates?.lon ?? 39.5), label: locationCoordinates ? locationLabel : "Choose a point" });
                setLocationPickerOpen(true);
              }
              if (next === "farm" && !farmProfile) setFarmProfileOpen(true);
            }}>{key === "chat" ? <Image src="/icon.png" alt="" width={20} height={20} className="qonna-nav-logo" /> : <I size={17}/>}<span>{label as string}</span></button>;
          })}
        </nav>
        <div className="sidebar-spacer"/>
        <div className="sidebar-farm">
          <Sprout className="sidebar-farm-icon" size={18} strokeWidth={1.9}/>
          <div><strong>{farmProfile?.name || ui.yourFarm}</strong><span>{farmProfile ? farmProfile.woreda : ui.profileMissing}</span></div>
          <button onClick={() => setFarmProfileOpen(true)} aria-label={ui.editProfile}><Plus size={15}/></button>
        </div>
        <label className="language-picker sidebar-language"><Globe2 size={15}/><select aria-label="Select language" value={language} onChange={(event) => setLanguage(event.target.value as Language)}><option value="English">English</option><option value="አማርኛ">አማርኛ</option><option value="Afaan Oromoo">Afaan Oromoo</option></select><ChevronRight size={14}/></label>
      </aside>
      <header className="topbar" id="top">
        <a className="brand" href="#"><span className="brand-mark"><Image src="/icon.png" alt="" width={30} height={30} className="qonna-brand-logo" /></span><span>qonna<span className="brand-dot">.</span></span></a>
        <div className="top-actions">
          <button className="location-pill" onClick={() => { setLocationDraft({ lat: String(locationCoordinates?.lat ?? 9), lon: String(locationCoordinates?.lon ?? 39.5), label: locationCoordinates ? locationLabel : "Choose a point" }); setLocationPickerOpen(true); }} title={ui.chooseLocation} aria-label={ui.chooseLocation}><MapPin size={13} /> {locationBusy ? "Finding…" : locationLabel} <ChevronRight size={13} /></button>
          <button className="icon-button notification-trigger" onClick={() => setPanel("notifications")} aria-label="Notifications"><Bell size={18}/>{farmAlerts.length > 0 && <span className="notification-count">{farmAlerts.length > 9 ? "9+" : farmAlerts.length}</span>}</button>

        </div>
      </header>

      {activeTab === "chat" && <section className="voice-card conversation-card chat-workspace" id="voice-section">
        {chatHistoryOpen && <button className="mobile-drawer-backdrop" onClick={() => setChatHistoryOpen(false)} aria-label="Close navigation menu" />}
        <aside className={chatHistoryOpen ? "chat-history-sidebar open" : "chat-history-sidebar"}>
          <div className="mobile-drawer-brand"><span className="brand-mark"><Image src="/icon.png" alt="" width={22} height={22} className="qonna-brand-logo" /></span><strong>qonna<span className="brand-dot">.</span></strong><button onClick={() => setChatHistoryOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
          <nav className="mobile-drawer-nav" aria-label="QONNA sections">
            {[["chat",ui.chat,Mic],["weather",ui.weatherNav,Sun],["farm",ui.farmNav,Sprout],["planner",ui.plannerNav,CalendarDays],["location",ui.locationNav,MapPin]].map(([key,label,Icon]) => { const I=Icon as typeof CloudSun; return <button key={key as string} className={activeTab===key ? "sidebar-link active" : "sidebar-link"} onClick={() => { const next=key as string; setActiveTab(next); setChatHistoryOpen(false); if(next==="location"){setLocationDraft({lat:String(locationCoordinates?.lat??9),lon:String(locationCoordinates?.lon??39.5),label:locationCoordinates?locationLabel:"Choose a point"});setLocationPickerOpen(true);} if(next==="farm"&&!farmProfile)setFarmProfileOpen(true); }}>{key === "chat" ? <Image src="/icon.png" alt="" width={20} height={20} className="qonna-nav-logo" /> : <I size={17}/>}<span>{label as string}</span></button>; })}
          </nav>
          <button className="chat-new-button" onClick={startNewChat}><Plus size={16}/> {ui.newChat}</button>
          <span className="chat-history-label">{ui.recentChats}</span>
          <div className="chat-history-list">
            {conversations.map((conversation) => <button key={conversation.id} className={activeConversationId === conversation.id ? "chat-history-item active" : "chat-history-item"} onClick={() => selectChatConversation(conversation)} title={conversation.title}>
              <span>{conversation.title || "New chat"}</span>
            </button>)}
            {!conversations.length && <p className="chat-history-empty">{ui.historyEmpty}</p>}
          </div>
        </aside>
        <div className="chat-main-panel">
        <div className="voice-head">
          <div className="chat-title-group"><button className="chat-history-toggle" onClick={() => setChatHistoryOpen((open) => !open)} aria-label="Open navigation and conversations"><Menu size={21}/></button></div>
          <label className="language-picker language-select"><Globe2 size={14}/><select aria-label="Select language" value={language} onChange={(event) => setLanguage(event.target.value as Language)}><option value="English">English</option><option value="አማርኛ">አማርኛ</option><option value="Afaan Oromoo">Afaan Oromoo</option></select><ChevronRight size={13}/></label>
        </div>
        <div className="chat-thread" ref={chatThreadRef} onScroll={(event) => { const node = event.currentTarget; shouldAutoScrollRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < 120; }} aria-live="polite">
          {chatMessages.length === 0 ? <div className="chat-empty-state"><div className="chat-empty-copy"><span className="chat-empty-kicker">QONNA</span><h1>{chatWelcome.title}</h1><p>{chatWelcome.subtitle}</p></div><div className="chat-suggestions"><button onClick={() => setChatDraft(ui.askPlant)}>{ui.askPlant}</button><button onClick={() => setChatDraft(ui.askWater)}>{ui.askWater}</button><button onClick={() => setChatDraft(ui.leafProblems)}>{ui.leafProblems}</button></div></div> : chatMessages.map((message, index) => <div className={"chat-message "+message.role+(chatStreaming && message.role === "assistant" && index === chatMessages.length - 1 ? " is-streaming" : "")} key={index}>{message.role === "assistant" && <span className="assistant-avatar"><Image src="/icon.png" alt="" width={19} height={19} className="qonna-avatar-logo" /></span>}<div className="chat-bubble">{message.photo && <Image src={message.photo} alt="Leaf attached to message" width={190} height={170} unoptimized/>}<ChatMessageText text={message.text}/></div>{message.role === "assistant" && message.text.trim() && <div className="chat-message-actions">
  {index === chatMessages.length - 1 && !message.action && !chatMessages[index - 1]?.photo && <button type="button" className="chat-message-action" onClick={regenerateLastResponse} aria-label="Regenerate response" title="Regenerate response" data-tooltip="Regenerate"><RefreshCw size={16}/></button>}
  <button type="button" className={"chat-message-action chat-copy-action"+(copiedMessageIndex === index ? " is-copied" : "")} onClick={() => void copyChatMessage(message.text, index)} aria-label={copiedMessageIndex === index ? "Copied" : "Copy response"} title={copiedMessageIndex === index ? "Copied" : "Copy response"} data-tooltip={copiedMessageIndex === index ? "Copied" : "Copy"}>{copiedMessageIndex === index ? <Check className="copy-check-icon" size={16}/> : <Copy className="copy-default-icon" size={16}/>}</button>
  <button type="button" className="chat-message-action" onClick={() => readAloudChatMessage(message.text, index)} aria-label={speakingMessageIndex === index ? (language === "አማርኛ" ? "አንብብ አቁም" : language === "Afaan Oromoo" ? "Dubbisuu dhaabi" : "Stop reading") : (language === "አማርኛ" ? "በድምፅ አንብብ" : language === "Afaan Oromoo" ? "Sagaleedhaan dubbisi" : "Read aloud")} title={speakingMessageIndex === index ? "Stop reading" : "Read aloud"} data-tooltip={speakingMessageIndex === index ? "Stop reading" : "Read aloud"}>{speakingMessageIndex === index ? <VolumeX size={16}/> : <Volume2 size={16}/>}</button>
</div>}{message.action && <button className="chat-action-link" onClick={() => handleChatAction(message.action!)}><MapPin size={15}/>{message.action === "farm-location" ? (language === "አማርኛ" ? "የእርሻ ቦታን ያዘጋጁ" : language === "Afaan Oromoo" ? "Bakka qonnaa galchi" : "Set farm location") : message.action === "weather" ? (language === "አማርኛ" ? "የአየር ሁኔታን ይመልከቱ" : language === "Afaan Oromoo" ? "Haala qilleensaa ilaali" : "Open weather") : message.action === "farm-profile" ? (language === "አማርኛ" ? "የእርሻ መረጃ" : language === "Afaan Oromoo" ? "Odeeffannoo qonnaa" : "Open my farm") : message.action === "crop-planner" ? (language === "አማርኛ" ? "የሰብል ዕቅድ" : language === "Afaan Oromoo" ? "Karoora midhaanii" : "Open crop planner") : (language === "አማርኛ" ? "ፎቶ ያክሉ" : language === "Afaan Oromoo" ? "Suuraa dabali" : "Add a leaf photo")}<ArrowUpRight size={14}/></button>}{message.classifier && <div className="diagnosis-signal"><div className="diagnosis-signal-head"><span>MODEL SCREENING</span><strong>{message.classifier.needsReview ? "Needs review" : "Candidate ranking"}</strong></div><ol>{message.classifier.candidates.map((candidate, candidateIndex) => <li key={candidate.label}><span>{candidateIndex + 1}. {candidate.label.replaceAll("_", " ")}</span><b>{Math.round(candidate.model_score * 100)} score</b></li>)}</ol><p>Experimental PlantVillage model. Scores are not diagnostic probabilities and this model has not been validated on Ethiopian field photos.</p></div>}</div>)}
          {voiceBusy && !chatStreaming && <div className="chat-message assistant chat-thinking" role="status" aria-live="polite" aria-label={ui.thinking}><span className="assistant-avatar"><Image src="/icon.png" alt="" width={19} height={19} className="qonna-avatar-logo" /></span><span className="thinking-label">{ui.thinking}</span></div>}
        </div>
        {chatPhotoUrl && <div className="chat-attachment"><Image src={chatPhotoUrl} alt="Selected leaf" width={38} height={38} unoptimized/><span>{chatPhoto?.name}</span><button onClick={() => { setChatPhoto(null); URL.revokeObjectURL(chatPhotoUrl); setChatPhotoUrl(""); }} aria-label="Remove photo">×</button></div>}
        <input ref={chatPhotoRef} className="visually-hidden-input" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => { attachChatPhoto(event.target.files?.[0]); event.currentTarget.value = ""; }}/>
        <div className="chat-composer"><div className="attachment-wrap"><button type="button" className="composer-tool" onClick={() => setAttachmentMenuOpen((open) => !open)} aria-label={ui.addPhoto} aria-expanded={attachmentMenuOpen}><Plus size={22}/></button>{attachmentMenuOpen && <div className="attachment-menu"><button type="button" onClick={() => { setAttachmentMenuOpen(false); void openCamera(); }}><Camera size={16}/> {ui.takePhoto}</button><button type="button" onClick={() => { setAttachmentMenuOpen(false); chatPhotoRef.current?.click(); }}><ImageIcon size={16}/> {ui.uploadPhoto}</button></div>}</div><input value={chatDraft} onChange={(event) => setChatDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendChatMessage(); } }} placeholder={ui.askCrops} aria-label={ui.send}/><button type="button" className="mic-tool" onClick={() => void openVoice()} aria-label={ui.voiceStart} title={ui.voiceStart}><Mic size={20} strokeWidth={2}/></button>{chatAbortRef.current ? <button type="button" className="composer-send composer-stop" onClick={stopChatGeneration} aria-label="Stop generating" title={language === "አማርኛ" ? "መልስ አቁም" : language === "Afaan Oromoo" ? "Deebii dhaabi" : "Stop generating"}><Square size={16} fill="currentColor"/></button> : <button type="button" className="composer-send" onClick={() => void sendChatMessage()} disabled={(!chatDraft.trim() && !chatPhoto) || voiceBusy} aria-label={ui.send} title={ui.send}><ArrowUp size={20} strokeWidth={2.4}/></button>}</div>
        {!chatStreaming && <p className="voice-prompt">{voiceBusy ? ui.voicePreparing : listening ? ui.listening : voiceMessage || ui.voiceReady}</p>}
        </div>
      </section>}

      {activeTab === "weather" && <section className="section-block" id="weather-section">
        <div className="section-heading"><div><span className="section-kicker">{t.today}</span><h2>{t.weather}</h2></div><button className="text-link" onClick={() => setPanel("weather")}>{ui.details} <ChevronRight size={15}/></button></div>
        <div className="weather-card">
          <div className="weather-main"><div><span className="weather-caption">CURRENT CONDITIONS</span><div className="big-temp">{weather ? weather.temperature : "—"}<span>°</span></div><p>{weather ? (weather.code === 0 ? ui.clear : weather.code <= 3 ? ui.partlyCloudy : weather.code <= 67 ? ui.rainConditions : ui.clouds) : weatherError ? ui.forecastUnavailable : ui.loadingForecast}</p></div><div className="weather-icon"><CloudSun size={51} strokeWidth={1.25}/></div></div>
          <div className="weather-stats">
            <div><span><Droplets size={14}/> {t.rain}</span><strong>{weather?.rain == null ? "—" : `${weather.rain}%`}</strong><div className="stat-track"><i style={{width:`${weather?.rain ?? 0}%`}}/></div></div>
            <div><span><Wind size={14}/> {ui.wind}</span><strong>{weather ? `${weather.wind} km/h` : "—"}</strong><div className="stat-track"><i style={{width:`${Math.min(weather?.wind ?? 0, 30) / 30 * 100}%`}}/></div></div>
            <div><span><Droplets size={14}/> {t.humidity}</span><strong>{weather ? `${weather.humidity}%` : "—"}</strong><div className="stat-track"><i style={{width:`${weather?.humidity ?? 0}%`}}/></div></div>
          </div>
          {weather?.forecast?.length ? <div className="forecast-strip" aria-label="Seven day forecast">{weather.forecast.map((day) => <div className="forecast-day" key={day.date}><span>{new Date(`${day.date}T12:00:00+03:00`).toLocaleDateString(locale, { weekday: "short" })}</span><CloudSun size={17}/><strong>{day.high}{"\u00B0"}</strong><small>{day.low}{"\u00B0"}</small><em>{day.rain == null ? "n/a" : `${day.rain}%`}</em></div>)}</div> : null}
          <div className="weather-footer"><span className="weather-location"><MapPin size={13}/>{locationLabel}</span><span className="weather-attribution">Weather data by Open-Meteo</span></div>
        </div>
        <div className="field-card area-intelligence-card">
          <div className="field-bottom">
            <div><strong>Satellite & area intelligence</strong><span>Signals QONNA can use when advising you</span></div>
            <span className="section-kicker">AREA DATA</span>
          </div>
          {farmIntelligenceLoading ? <p className="data-note">Checking satellite and FAO data for this area…</p> : farmIntelligence ? <>
            <div className="detail-row"><span>Administrative area</span><strong>{farmIntelligence.localAgriculture?.administrativeArea?.fullName || locationLabel}</strong></div>
            <div className="detail-row"><span>Local livelihood zone</span><strong>{farmIntelligence.localAgriculture?.livelihoodZone?.fullName || "Unavailable"}</strong></div>
            <div className="detail-row"><span>Zone main crops</span><strong>{farmIntelligence.localAgriculture?.livelihoodZone?.mainCrops || "Not published"}</strong></div>
            <div className="detail-row"><span>Zone main livestock</span><strong>{farmIntelligence.localAgriculture?.livelihoodZone?.mainLivestock || "Not published"}</strong></div>
            <div className="detail-row"><span>Livelihood data year</span><strong>{farmIntelligence.localAgriculture?.livelihoodZone?.effectiveYear || "Not supplied"}</strong></div>
            <div className="detail-row"><span>Latest usable Sentinel-2 observation</span><strong>{satelliteScene?.acquiredAt ? new Date(satelliteScene.acquiredAt).toLocaleDateString() : "No clear pixel"}</strong></div>
            <div className="detail-row"><span>Most recent scene found</span><strong>{mostRecentSatelliteScene?.acquiredAt ? new Date(mostRecentSatelliteScene.acquiredAt).toLocaleDateString() : "Unavailable"}</strong></div>
            <div className="detail-row"><span>Usable scene tile cloud cover</span><strong>{satelliteScene?.cloudCover == null ? "Unavailable" : `${satelliteScene.cloudCover.toFixed(1)}%`}</strong></div>
            <div className="detail-row"><span>Most recent scene tile cloud cover</span><strong>{mostRecentSatelliteScene?.cloudCover == null ? "Unavailable" : `${mostRecentSatelliteScene.cloudCover.toFixed(1)}%`}</strong></div>
            <div className="detail-row"><span>Sentinel-2 vegetation index (NDVI)</span><strong>{satelliteScene?.ndvi == null ? "Unavailable" : satelliteScene.ndvi.toFixed(2)}</strong></div>
            <div className="detail-row"><span>Nearby pixel classification</span><strong>{satelliteScene?.pixelClass || "No clear land pixel"}</strong></div>
            <div className="detail-row"><span>FAO relative root-zone moisture</span><strong>{soilMoisture?.value == null ? "Unavailable" : `${soilMoisture.value.toFixed(1)} ${soilMoisture.unit || ""}`}</strong></div>
            <div className="detail-row"><span>FAO moisture observation date</span><strong>{soilMoisture?.periodEnd ? `${soilMoisture.periodEnd}${soilMoisture.stale ? " · older data" : ""}` : "Unavailable"}</strong></div>
            <div className="detail-row"><span>Mapped topsoil pH</span><strong>{soilPh?.value == null ? "Unavailable" : soilPh.value.toFixed(1)}</strong></div>
            <div className="detail-row"><span>Mapped clay content</span><strong>{soilClay?.value == null ? "Unavailable" : `${soilClay.value} ${soilClay.unit || ""}`}</strong></div>
            <div className="detail-row"><span>Mapped organic carbon</span><strong>{soilCarbon?.value == null ? "Unavailable" : `${soilCarbon.value} ${soilCarbon.unit || ""}`}</strong></div>
            <div className="detail-row"><span>EthioSIS total nitrogen</span><strong>{ethioNitrogen?.value == null ? "Unavailable" : `${ethioNitrogen.value} ${ethioNitrogen.unit || ""}`}</strong></div>
            <div className="detail-row"><span>EthioSIS exchangeable potassium</span><strong>{ethioPotassium?.value == null ? "Unavailable" : `${ethioPotassium.value} ${ethioPotassium.unit || ""}`}</strong></div>
            <div className="detail-row"><span>EthioSIS pH / CEC</span><strong>{ethioPh?.value == null ? "Unavailable" : ethioPh.value.toFixed(2)} / {ethioCec?.value == null ? "Unavailable" : ethioCec.value.toFixed(1)}</strong></div>
            <div className="detail-row"><span>EthioSIS organic matter</span><strong>{ethioOrganicMatter?.value == null ? "Unavailable" : `${ethioOrganicMatter.value} ${ethioOrganicMatter.unit || ""}`}</strong></div>
            <div className="detail-row"><span>FAO evapotranspiration</span><strong>{evapotranspiration?.value == null ? "Unavailable" : `${evapotranspiration.value} ${evapotranspiration.unit || ""}`}</strong></div>
            <div className="detail-row"><span>FAO vegetation productivity</span><strong>{vegetationGrowth?.value == null ? "Unavailable" : `${vegetationGrowth.value} ${vegetationGrowth.unit || ""}`}</strong></div>
            <div className="detail-row"><span>30-day rainfall estimate</span><strong>{rainfallHistory?.available ? `${rainfallHistory.rainfallTotalMm} mm` : "Unavailable"}</strong></div>
            <div className="detail-row"><span>Modelled elevation</span><strong>{rainfallHistory?.elevationMeters == null ? "Unavailable" : `${rainfallHistory.elevationMeters} m`}</strong></div>
            <p className="data-note">FAO values are nearby 100 m pixels, not your whole farm. SoilGrids values are 250 m model estimates. EthioSIS maps are predictions from Ethiopian soil-lab samples and satellite data, not fresh samples. Use a current soil test before fertilizer decisions.</p>
          </> : <p className="data-note">Area intelligence is temporarily unavailable. QONNA will still use your farm profile and weather forecast.</p>}
        </div>
      </section>}

      {activeTab === "farm" && <section className="section-block field-section" id="farm-section">
        <div className="section-heading"><div><span className="section-kicker">YOUR FARM DETAILS</span><h2>{t.field}</h2></div><button className="text-link" onClick={() => setFarmProfileOpen(true)}>{t.view} <ChevronRight size={15}/></button></div>
        <div className="field-card">
          <div className="field-bottom"><div><strong>{farmProfile?.name || "No farm connected yet"}</strong><span>{farmProfile ? `${farmProfile.woreda} · ${farmProfile.crop}${farmProfile.area ? ` · ${farmProfile.area} ha` : ""}` : "Add your farm to personalize guidance."}</span></div><button className="add-field-button" onClick={() => setFarmProfileOpen(true)}>{farmProfile ? "Edit farm" : "Add your farm"} <Plus size={13}/></button></div>
          <p className="data-note">{farmProfile ? "Farm profile saved on this device only. It is not synced to an account." : "Field health scores will appear only after QONNA has real field data."}</p>
        </div>
      </section>}

      {activeTab === "planner" && <section className="section-block crop-planner-section" id="crop-planner">
        <div className="section-heading"><div><span className="section-kicker">{ui.plannerKicker}</span><h2>{ui.plannerTitle}</h2></div></div>
        <div className="field-card planner-card">
          <div className="planner-hero"><div className="planner-hero-icon"><Sprout size={22}/></div><div className="planner-copy"><span className="planner-eyebrow">{ui.season}</span><p>{ui.plannerIntro}</p></div></div>
          <div className="planner-field-label">{ui.season}</div>
          <div className="planner-season-grid" role="group" aria-label={ui.season}>
            {[
              { value: "Kiremt", label: ui.kiremt, Icon: CloudRain, kind: "rain" },
              { value: "Meher", label: ui.meher, Icon: Sprout, kind: "meher" },
              { value: "Belg", label: ui.belg, Icon: CloudSun, kind: "belg" },
              { value: "Bega", label: ui.bega, Icon: Sun, kind: "bega" },
              { value: "Irrigated", label: ui.irrigated, Icon: Droplets, kind: "irrigated" }
            ].map(({ value, label, Icon, kind }) => <button type="button" key={value} className={`planner-season-option ${planSeason === value ? "is-selected" : ""}`} aria-pressed={planSeason === value} onClick={() => setPlanSeason(value)}><span className={`planner-season-icon ${kind}`}><Icon size={18}/></span><span className="planner-season-name">{label}</span><span className="planner-season-check">{planSeason === value ? "?" : ""}</span></button>)}
          </div>
          <div className="planner-controls planner-stage-controls"><label>{ui.stage}<span className="planner-stage-select-wrap"><select value={planStage} onChange={(event) => setPlanStage(event.target.value)}><option value="Preparing land">{ui.prepare}</option><option value="Choosing seed">{ui.chooseSeed}</option><option value="Ready to plant">{ui.readyPlant}</option><option value="Already planted">{ui.planted}</option><option value="Growing crop">{ui.growing}</option><option value="Near harvest">{ui.nearHarvest}</option></select><ChevronRight className="planner-stage-chevron" size={17} aria-hidden="true"/></span></label></div>
          <div className="planner-controls planner-seed-controls planner-crop-controls" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) { setPlanCropMenuOpen(false); setPlanCropSearch(""); } }}><label htmlFor="planner-crop-search">{ui.cropToPlant}<span className="planner-seed-input-wrap"><input id="planner-crop-search" type="search" role="combobox" aria-autocomplete="list" aria-expanded={planCropMenuOpen} aria-controls="qonna-crop-options" value={planCropMenuOpen ? planCropSearch : getCropLabel(ETHIOPIAN_CROPS.find((item) => item.id === planCrop) || ETHIOPIAN_CROPS[0], language)} onFocus={() => { setPlanCropMenuOpen(true); setPlanCropSearch(""); }} onChange={(event) => { setPlanCropSearch(event.target.value); setPlanCropMenuOpen(true); }} placeholder={ui.cropSearchPlaceholder} autoComplete="off"/><ChevronRight className="planner-stage-chevron planner-crop-chevron" size={17} aria-hidden="true"/></span></label>{planCropMenuOpen && <div className="planner-crop-options" id="qonna-crop-options" role="listbox">{ETHIOPIAN_CROPS.filter((item) => { const query = planCropSearch.trim().toLocaleLowerCase(); return !query || item.name.toLocaleLowerCase().includes(query) || getCropLabel(item, language).toLocaleLowerCase().includes(query) || item.id.includes(query); }).map((item) => <button type="button" role="option" aria-selected={planCrop === item.id} key={item.id} onMouseDown={(event) => event.preventDefault()} onClick={() => { setPlanCrop(item.id); setPlanCropSearch(""); setPlanCropMenuOpen(false); }}>{getCropLabel(item, language)}</button>)}{!ETHIOPIAN_CROPS.some((item) => { const query = planCropSearch.trim().toLocaleLowerCase(); return query && (item.name.toLocaleLowerCase().includes(query) || getCropLabel(item, language).toLocaleLowerCase().includes(query) || item.id.includes(query)); }) && <p>{ui.cropNoResults}</p>}</div>}</div>
          <button className="save-farm planner-submit" onClick={() => { if (!farmProfile) { setFarmProfileOpen(true); return; } const prompt = createCropPlanPrompt(); setActiveTab("chat"); void sendChatMessage(prompt); }}>{farmProfile ? ui.buildPlan : ui.addDetailsFirst}<ArrowUpRight size={16}/></button>
          <p className="data-note planner-note">{ui.plannerNote}</p>
        </div>
      </section>}

      {activeTab === "location" && <section className="section-block location-overview location-page">
        <div className="location-page-heading">
          <div><span className="section-kicker">{ui.farmCoordinates}</span><h2>{ui.setField}</h2><p>Choose the point where your farm is located. QONNA uses it for local weather and farming guidance.</p></div>
        </div>
        <div className="location-panel">
          <div className="location-panel-top"><span className="location-status-dot"/><span>{locationCoordinates ? "SAVED FARM LOCATION" : "LOCATION NOT SET"}</span><span className="location-source-tag">{locationCoordinates ? locationSource : ui.notSelected}</span></div>
          <div className="location-place-name">{locationCoordinates ? locationLabel : ui.noPoint}</div>
          <div className="location-coord-cards">
            <div className="location-coord-card"><span>{ui.latitude}</span><strong>{locationCoordinates ? locationCoordinates.lat.toFixed(5) : "—"}</strong></div>
            <div className="location-coord-card"><span>{ui.longitude}</span><strong>{locationCoordinates ? locationCoordinates.lon.toFixed(5) : "—"}</strong></div>
          </div>
          <div className="location-edit-divider"><span>EDIT COORDINATES</span></div>
          <div className="location-coordinate-grid">
            <label>{ui.latitude}<input type="number" inputMode="decimal" step="any" min="3" max="15" value={locationDraft.lat} onChange={(event) => setLocationDraft((current) => ({ ...current, lat: event.target.value, label: "Exact coordinates" }))}/></label>
            <label>{ui.longitude}<input type="number" inputMode="decimal" step="any" min="33" max="48" value={locationDraft.lon} onChange={(event) => setLocationDraft((current) => ({ ...current, lon: event.target.value, label: "Exact coordinates" }))}/></label>
          </div>
          <button className="location-save-button" disabled={!Number.isFinite(Number(locationDraft.lat)) || !Number.isFinite(Number(locationDraft.lon)) || Number(locationDraft.lat) < 3 || Number(locationDraft.lat) > 15 || Number(locationDraft.lon) < 33 || Number(locationDraft.lon) > 48} onClick={() => applySelectedLocation(Number(locationDraft.lat), Number(locationDraft.lon), "Exact coordinates", "Coordinates")}>{ui.exactCoordinates}<ArrowUpRight size={16}/></button>
          <div className="location-secondary-actions">
            <button className="location-map-button" onClick={() => { setLocationDraft({ lat: String(locationCoordinates?.lat ?? 9), lon: String(locationCoordinates?.lon ?? 39.5), label: locationCoordinates ? locationLabel : "Choose a point" }); setLocationPickerOpen(true); }}><MapPin size={16}/>{ui.openMap}</button>
            <button className="location-gps-button" onClick={handleUseMyLocation} disabled={locationBusy}><MapPin size={15}/>{locationBusy ? ui.readingGps : ui.gpsOptional}</button>
          </div>
          <p className="location-helper">Your location stays on this device. You can move the pin any time.</p>
        </div>
      </section>}

      {panel && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setPanel(null); }}>
        <section className={"farm-form info-panel" + (panel === "notifications" ? " notification-info-panel" : "")} role="dialog" aria-modal="true" aria-labelledby="panel-title">
          <div className="form-top"><div><span className="section-kicker">QONNA</span><h2 id="panel-title">{panel === "weather" ? ui.weatherDetails : panel === "notifications" ? ui.notifications : panel === "scanner" ? ui.leafPhoto : ui.cropGuidance}</h2></div><button type="button" className="form-close" onClick={() => setPanel(null)} aria-label="Close">×</button></div>
          {panel === "weather" && <div className="panel-content">
            <p className="panel-lead">{weather ? `${weather.temperature}°C · ${weather.code === 0 ? ui.clear : weather.code <= 3 ? ui.partlyCloudy : ui.rainConditions}` : ui.noForecast}</p>
            <div className="detail-row"><span>{ui.rainChance}</span><strong>{weather?.rain == null ? "—" : `${weather.rain}%`}</strong></div>
            <div className="detail-row"><span>{ui.humidity}</span><strong>{weather ? `${weather.humidity}%` : "—"}</strong></div>
            <div className="detail-row"><span>Wind</span><strong>{weather ? `${weather.wind} km/h` : "—"}</strong></div>
            <div className="detail-row"><span>Location</span><strong>{locationLabel}</strong></div>
            {locationCoordinates && <div className="detail-row"><span>Selected by</span><strong>{locationSource}</strong></div>}
            {locationCoordinates && <div className="detail-row"><span>Coordinates</span><strong>{locationCoordinates.lat.toFixed(6)}, {locationCoordinates.lon.toFixed(6)}</strong></div>}
            {locationAccuracy !== null && <div className="detail-row"><span>GPS accuracy</span><strong>About ±{Math.round(locationAccuracy)} m</strong></div>}
            {!locationCoordinates && <p className="form-note">Allow location permission to load weather and agricultural data for your actual area. QONNA will not substitute another town.</p>}
            <p className="weather-attribution">Weather data by Open-Meteo</p>
            <button className="save-farm" onClick={() => { setPanel(null); handleUseMyLocation(); }}>Use my current location</button>
          </div>}
          {panel === "notifications" && <div className="panel-content notification-panel-content">
            <div className="notification-summary"><strong>{farmAlerts.length} alerts</strong><span>{locationCoordinates ? locationLabel : "Add your farm location for local alerts."}</span></div>
            <div className="browser-alert-setting"><div><strong>Browser alerts</strong><span>{browserNotificationStatus === "granted" ? "Enabled." : browserNotificationStatus === "denied" ? "Blocked in browser settings." : browserNotificationStatus === "unsupported" ? "Not supported by this browser." : "Optional alerts."}</span></div><button disabled={browserNotificationStatus === "granted" || browserNotificationStatus === "unsupported"} onClick={() => void enableBrowserNotifications()}>{browserNotificationStatus === "granted" ? "On" : browserNotificationStatus === "denied" ? "Blocked" : "Enable"}</button></div>
            {!locationCoordinates && <button className="notification-setup" onClick={() => { setPanel(null); setActiveTab("location"); setLocationDraft({lat:"9",lon:"39.5",label:"Choose a point"}); setLocationPickerOpen(true); }}><MapPin size={16}/> Set farm location <ArrowUpRight size={15}/></button>}
            {!farmProfile && <button className="notification-setup" onClick={() => { setPanel(null); setFarmProfileOpen(true); }}><Sprout size={16}/> Add your crop details <ArrowUpRight size={15}/></button>}
            {farmAlerts.length > 0 ? <div className="notification-list">{farmAlerts.map((alert) => { const expanded = expandedAlertIds.includes(alert.id); return <article className={"notification-card severity-" + alert.severity + (expanded ? " is-expanded" : "")} key={alert.id}><div className="notification-card-top"><span className="notification-kind">{alert.kind}</span><div className="notification-card-meta"><span className="notification-date">{alert.when}</span><button type="button" className="notification-close" aria-label="Dismiss notification" title="Dismiss" onClick={() => { setDismissedAlerts((items) => [...items, alert.id].slice(-100)); setExpandedAlertIds((items) => items.filter((id) => id !== alert.id)); }}><X size={14}/></button></div></div><h3>{alert.title}</h3><div className="notification-preview-row"><p>{alert.message}</p><button type="button" className="notification-details" aria-expanded={expanded} onClick={() => setExpandedAlertIds((items) => expanded ? items.filter((id) => id !== alert.id) : [...items, alert.id])}>{expanded ? "Show less" : "See details"}</button></div>{expanded && <div className="notification-expanded"><div className="notification-action"><strong>What to do</strong><span>{alert.action}</span></div></div>}</article>; })}</div> : locationCoordinates && farmProfile ? <div className="notification-empty"><Bell size={22}/><strong>No current warnings</strong><p>QONNA will add an alert when the forecast or your crop stage indicates something worth acting on.</p></div> : <p className="form-note">Add your farm location and crop details to make alerts relevant to your field.</p>}

            <button className="save-farm" onClick={() => setPanel(null)}>Close</button>
          </div>}
          {panel === "scanner" && <div className="panel-content">
            <p className="panel-lead">Choose a clear photo of one affected leaf.</p>
            <input ref={scanInputRef} className="scan-input" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => { const file = event.target.files?.[0]; if (file) { attachChatPhoto(file); setPanel(null); document.getElementById("voice-section")?.scrollIntoView({ behavior: "smooth" }); } event.currentTarget.value = ""; }}/>
            <button className="save-farm" onClick={() => scanInputRef.current?.click()}>Choose leaf photo</button>
            <p className="form-note">QONNA will inspect visible symptoms and suggest possible causes. This is an AI assessment, not a confirmed diagnosis. Add the crop name and send the photo in the chat.</p>
          </div>}

        </section>
      </div>}

      {voiceOpen && <div className="modal-backdrop voice-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) closeVoice(); }}>
        <section className="voice-modal" role="dialog" aria-modal="true" aria-labelledby="voice-modal-title">
          <div className="voice-modal-top"><span className="voice-brand-mark">QONNA <span>VOICE</span></span><button className="form-close" onClick={closeVoice} aria-label="Close voice assistant"><X size={18}/></button></div>
          <div className="voice-modal-center">
              <div className="voice-modal-orb-stage">
              <GeometricOrb
                state={voiceSpeaking ? "speaking" : voiceBusy ? "processing" : listening ? "listening" : "idle"}
                activityRef={voiceAmplitudeRef}
                config={{ numLines: 22, radius: 1.5, lineWidth: 2.1, background: "#17271c", enableZoom: false, enablePan: false }}
              />
            </div>
            <h2 id="voice-modal-title">{voiceSpeaking ? (language === "አማርኛ" ? "QONNA እየተናገረ ነው" : language === "Afaan Oromoo" ? "QONNA dubbachaa jira" : "Qonna is speaking") : voiceBusy ? ui.voiceThinking : listening ? ui.voiceListening : ui.voiceModalTitle}</h2>
            <p>{voiceStatus}</p>
            {liveTranscript && <div className="live-transcript" aria-live="polite"><span>{ui.hearingYou}</span><p>{liveTranscript}</p></div>}
            <input ref={voicePhotoInputRef} className="visually-hidden-input" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={(event) => { attachChatPhoto(event.target.files?.[0]); event.currentTarget.value = ""; }}/>
            {chatPhotoUrl && <div className="voice-photo-ready"><Image src={chatPhotoUrl} alt="Photo ready to send" width={58} height={58} unoptimized/><span>{chatPhoto?.name || "Photo ready"}</span><button onClick={() => { setChatPhoto(null); URL.revokeObjectURL(chatPhotoUrl); setChatPhotoUrl(""); }} aria-label="Remove photo">?</button></div>}
            <div className="voice-photo-actions">
              <button className="voice-photo-button" onClick={() => { stopLiveCapture(); voiceStartingRef.current = false; setVoiceStatus(ui.photoGuidance); voicePhotoInputRef.current?.click(); }} disabled={voiceBusy}><Plus size={16}/> {ui.addPhotoVoice}</button>
              {chatPhoto && <button className="voice-photo-send" onClick={() => void sendChatMessage()} disabled={voiceBusy}>{voiceBusy ? "Checking photo?" : "Send photo"}</button>}
            </div>
          </div>
        </section>
      </div>}

      {cameraOpen && <div className="modal-backdrop camera-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) closeCamera(); }}>
        <section className="camera-modal" role="dialog" aria-modal="true" aria-labelledby="camera-modal-title">
          <div className="form-top"><div><span className="section-kicker">{ui.fieldCamera}</span><h2 id="camera-modal-title">{ui.takeFieldPhoto}</h2></div><button className="form-close" onClick={closeCamera} aria-label="Close camera"><X size={18}/></button></div>
          {cameraStream ? <video ref={videoRef} autoPlay playsInline muted className="camera-preview"/> : <div className="camera-placeholder"><Camera size={32}/><p>{cameraError || ui.allowCamera}</p></div>}
          {cameraError && <p className="camera-error">{cameraError}</p>}
          <div className="camera-actions"><button className="camera-capture" onClick={captureCameraPhoto} disabled={!cameraStream}><span/></button><button className="camera-choose" onClick={() => { closeCamera(); chatPhotoRef.current?.click(); }}>{ui.chooseExisting}</button></div>
        </section>
      </div>}

      {locationPickerOpen && <div className="modal-backdrop location-modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setLocationPickerOpen(false); }}>
        <section className="farm-form location-picker" role="dialog" aria-modal="true" aria-labelledby="location-picker-title">
          <div className="form-top"><div><span className="section-kicker">{ui.farmCoordinates}</span><h2 id="location-picker-title">{ui.choosePoint}</h2><p className="location-intro">{ui.mapIntro}</p></div><button type="button" className="form-close" onClick={() => setLocationPickerOpen(false)} aria-label="Close">×</button></div>
          <form className="location-search-form" onSubmit={searchLocation}>
            <input value={locationSearch} onChange={(event) => setLocationSearch(event.target.value)} placeholder={ui.mapSearchPlaceholder} aria-label={ui.mapSearchPlaceholder} />
            <button type="submit" disabled={locationSearchBusy}>{locationSearchBusy ? ui.loading : ui.mapSearch}</button>
          </form>
          {locationResults.length > 0 && <div className="location-results">{locationResults.map((result, index) => <button type="button" key={result.lat + ":" + result.lon + ":" + index} onClick={() => { setLocationDraft({ lat: String(result.lat), lon: String(result.lon), label: result.label }); setLocationSearchError(""); }}><MapPin size={14}/><span>{result.label}</span><small>{result.type}</small></button>)}</div>}
          {locationSearchError && <p className="location-search-error" role="status">{locationSearchError}</p>}
          <div className="location-map-wrap"><LocationMap latitude={Number(locationDraft.lat) || 9} longitude={Number(locationDraft.lon) || 39.5} onPick={(lat, lon) => setLocationDraft((current) => ({ ...current, lat: String(lat), lon: String(lon), label: "Pinned farm location" }))}/><div className="location-map-hint">{ui.mapHint}</div></div>
          <div className="location-coordinate-grid">
            <label>{ui.latitude}<input type="number" inputMode="decimal" step="any" min="3" max="15" value={locationDraft.lat} onChange={(event) => setLocationDraft((current) => ({ ...current, lat: event.target.value, label: "Exact coordinates" }))}/></label>
            <label>{ui.longitude}<input type="number" inputMode="decimal" step="any" min="33" max="48" value={locationDraft.lon} onChange={(event) => setLocationDraft((current) => ({ ...current, lon: event.target.value, label: "Exact coordinates" }))}/></label>
          </div>
          <p className="location-coordinate-readout">Selected point: {Number(locationDraft.lat).toFixed(6)}, {Number(locationDraft.lon).toFixed(6)}</p>
          <div className="location-picker-actions"><button type="button" className="location-gps-button" onClick={handleUseMyLocation} disabled={locationBusy}><MapPin size={15}/>{locationBusy ? ui.readingGps : ui.useCurrentLocation}</button><button type="button" className="save-farm" disabled={locationDraft.label === "Choose a point" || !Number.isFinite(Number(locationDraft.lat)) || !Number.isFinite(Number(locationDraft.lon)) || Number(locationDraft.lat) < 3 || Number(locationDraft.lat) > 15 || Number(locationDraft.lon) < 33 || Number(locationDraft.lon) > 48} onClick={() => { const source = locationDraft.label.startsWith("Pinned") ? "Map" : locationDraft.label === "Exact coordinates" ? "Coordinates" : locationDraft.label === "GPS device location" || locationDraft.label === locationLabel ? locationSource : "Search"; applySelectedLocation(Number(locationDraft.lat), Number(locationDraft.lon), locationDraft.label, source); setLocationPickerOpen(false); }}>{ui.useLocation}</button></div>
          <p className="form-note">{ui.mapIntro} Weather and farm information will reload for this point. Search results show place centres, not field boundaries.</p>
        </section>
      </div>}

      {farmProfileOpen && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setFarmProfileOpen(false); }}>
        <form className="farm-form" onSubmit={saveFarmProfile}>
          <div className="form-top"><div><span className="section-kicker">{ui.farmDetails}</span><h2>{farmProfile ? ui.editFarm : ui.addFarm}</h2></div><button type="button" className="form-close" onClick={() => setFarmProfileOpen(false)} aria-label="Close">×</button></div>
          <label>{ui.farmName}<input required value={farmDraft.name} onChange={(event) => setFarmDraft({...farmDraft,name:event.target.value})} placeholder={ui.farmNamePlaceholder}/></label>
          <label>{ui.woreda}<input required value={farmDraft.woreda} onChange={(event) => setFarmDraft({...farmDraft,woreda:event.target.value})} placeholder={ui.woredaPlaceholder}/></label>
          <label>{ui.mainCrop}<select value={farmDraft.crop} onChange={(event) => setFarmDraft({...farmDraft,crop:event.target.value})}>{ETHIOPIAN_CROP_OPTIONS.map((crop) => <option key={crop} value={crop}>{displayCrop(crop)}</option>)}<option value="Other / mixed">{language === "አማርኛ" ? "ሌላ / የተቀላቀለ" : language === "Afaan Oromoo" ? "Kan biraa / makaa" : "Other / mixed"}</option></select></label>
          <p className="form-note">{ui.farmFormNote}</p>
          <label>{ui.farmSizeOptional}<input inputMode="decimal" type="number" min="0" step="0.01" value={farmDraft.area} onChange={(event) => setFarmDraft({...farmDraft,area:event.target.value})} placeholder={ui.farmSizePlaceholder}/></label>
          <p className="form-note">This profile stays in this browser on this device. Account sync will come later.</p>
          <button className="save-farm" type="submit">{ui.saveFarmProfile}</button>
        </form>
      </div>}

      <nav className="bottom-nav">
        {[[ "chat", ui.chat, Mic ], [ "weather", t.weather, Sun ], [ "farm", t.farm, Sprout ], [ "planner", ui.plannerNav, CalendarDays ]].map(([key,label,Icon]) => {
          const I = Icon as typeof CloudSun;
          return <button key={key as string} className={activeTab === key ? "nav-item active" : "nav-item"} onClick={() => { setActiveTab(key as string); if (key === "farm" && !farmProfile) setFarmProfileOpen(true); }}>{key === "chat" ? <Image src="/icon.png" alt="" width={21} height={21} className="qonna-nav-logo" /> : <I size={19}/>}<span>{label as string}</span></button>;
        })}
      </nav>
    </main>
  );
}
