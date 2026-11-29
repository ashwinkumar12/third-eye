// Everything Third Eye says, in English, Hindi, Tamil and Bengali, plus the
// words it listens for. Commands are matched by intent across all four
// languages at once, so mixed speech like "Third Eye, aage kya hai" works.

export const LANGUAGES = {
  en: { speech: "en-IN", label: "English" },
  hi: { speech: "hi-IN", label: "हिंदी" },
  ta: { speech: "ta-IN", label: "தமிழ்" },
  bn: { speech: "bn-IN", label: "বাংলা" },
};

const STRINGS = {
  welcome: {
    en: "Welcome to Third Eye. Which language do you want: English, Hindi, Tamil or Bengali?",
  },
  langSet: { en: "Okay, English.", hi: "ठीक है, हिंदी।", ta: "சரி, தமிழ்.", bn: "ঠিক আছে, বাংলা।" },
  intro: {
    en: "Put me in your shirt pocket with the camera facing out. I'll warn you about what's ahead. Say 'Third Eye' anytime to ask me something.",
    hi: "मुझे कैमरा बाहर की तरफ़ करके शर्ट की जेब में रखें। आगे जो भी होगा, मैं आपको बताऊँगा। कुछ भी पूछने के लिए कभी भी 'थर्ड आई' बोलें।",
    ta: "கேமரா வெளியே பார்க்கும்படி என்னை சட்டைப் பையில் வையுங்கள். முன்னால் என்ன இருக்கிறது என்று எச்சரிப்பேன். எதையும் கேட்க எப்போது வேண்டுமானாலும் 'தேர்ட் ஐ' என்று சொல்லுங்கள்.",
    bn: "ক্যামেরা বাইরের দিকে রেখে আমাকে শার্টের পকেটে রাখুন। সামনে কী আছে আমি সতর্ক করে দেব। কিছু জিজ্ঞেস করতে যেকোনো সময় 'থার্ড আই' বলুন।",
  },
  ready: {
    en: "Third Eye is ready. I'm watching the road.",
    hi: "थर्ड आई तैयार है। मैं रास्ता देख रहा हूँ।",
    ta: "தேர்ட் ஐ தயார். நான் பாதையைப் பார்த்துக்கொண்டிருக்கிறேன்.",
    bn: "থার্ড আই তৈরি। আমি রাস্তা দেখছি।",
  },
  yes: { en: "Yes?", hi: "हाँ, बोलिए?", ta: "சொல்லுங்கள்?", bn: "হ্যাঁ, বলুন?" },
  alreadyWatching: {
    en: "I'm already watching the road. Ask me anything.",
    hi: "मैं पहले से रास्ता देख रहा हूँ। कुछ भी पूछिए।",
    ta: "நான் ஏற்கனவே பாதையைப் பார்த்துக்கொண்டிருக்கிறேன். எதையும் கேளுங்கள்.",
    bn: "আমি আগে থেকেই রাস্তা দেখছি। যা খুশি জিজ্ঞেস করুন।",
  },
  okay: { en: "Okay.", hi: "ठीक है।", ta: "சரி.", bn: "ঠিক আছে।" },
  confirmStop: {
    en: "Did you say stop the directions?",
    hi: "क्या आपने रास्ता बताना बंद करने को कहा?",
    ta: "வழிகாட்டலை நிறுத்தச் சொன்னீர்களா?",
    bn: "আপনি কি পথ দেখানো থামাতে বললেন?",
  },
  navStopped: {
    en: "Directions stopped. I'm still watching the road.",
    hi: "रास्ता बताना बंद। मैं अब भी रास्ता देख रहा हूँ।",
    ta: "வழிகாட்டல் நிறுத்தப்பட்டது. இன்னும் பாதையைப் பார்த்துக்கொண்டிருக்கிறேன்.",
    bn: "পথ দেখানো বন্ধ। আমি এখনও রাস্তা দেখছি।",
  },
  whatDoYouWant: { en: "What do you want?", hi: "आप क्या चाहते हैं?", ta: "உங்களுக்கு என்ன வேண்டும்?", bn: "আপনি কী চান?" },
  quietOn: {
    en: "Quiet mode. I'll only warn you about urgent dangers.",
    hi: "शांत मोड। सिर्फ़ ज़रूरी खतरों के बारे में बताऊँगा।",
    ta: "அமைதி முறை. அவசர ஆபத்துகளை மட்டும் சொல்வேன்.",
    bn: "চুপ মোড। শুধু জরুরি বিপদের কথা বলব।",
  },
  quietOff: { en: "Alerts back on.", hi: "अलर्ट फिर से चालू।", ta: "எச்சரிக்கைகள் மீண்டும் இயங்குகின்றன.", bn: "সতর্কবার্তা আবার চালু।" },
  help: {
    en: "Say 'Third Eye', then: what's ahead, read this, which bus is this, take me to the chemist, quiet, repeat, change language, or stop.",
    hi: "'थर्ड आई' बोलकर पूछिए: आगे क्या है, ये पढ़ो, कौन सी बस है, केमिस्ट ले चलो, चुप, फिर से बोलो, भाषा बदलो, या बंद करो।",
    ta: "'தேர்ட் ஐ' என்று சொல்லி கேளுங்கள்: முன்னாடி என்ன இருக்கு, இதைப் படி, எந்த பஸ், மருந்துக் கடைக்கு கூட்டிட்டு போ, அமைதி, மீண்டும் சொல், மொழியை மாற்று, அல்லது நிறுத்து.",
    bn: "'থার্ড আই' বলে জিজ্ঞেস করুন: সামনে কী আছে, এটা পড়ো, কোন বাস, ওষুধের দোকানে নিয়ে চলো, চুপ, আবার বলো, ভাষা বদলাও, বা থামো।",
  },
  noisy: {
    en: "Sorry, it's noisy. Please say that again.",
    hi: "माफ़ कीजिए, बहुत शोर है। कृपया फिर से बोलें।",
    ta: "மன்னிக்கவும், சத்தமாக இருக்கிறது. மீண்டும் சொல்லுங்கள்.",
    bn: "দুঃখিত, খুব আওয়াজ। আবার বলুন।",
  },
  noisyFallback: {
    en: "Press your earphone button, or tap the screen, and speak.",
    hi: "ईयरफ़ोन का बटन दबाएँ या स्क्रीन पर टैप करें, फिर बोलें।",
    ta: "இயர்போன் பட்டனை அழுத்துங்கள் அல்லது திரையைத் தட்டுங்கள், பிறகு பேசுங்கள்.",
    bn: "ইয়ারফোনের বোতাম টিপুন বা স্ক্রিনে ট্যাপ করুন, তারপর বলুন।",
  },
  unknown: {
    en: "I didn't understand. Say 'help' to hear options.",
    hi: "मैं समझा नहीं। विकल्प सुनने के लिए 'मदद' बोलें।",
    ta: "எனக்குப் புரியவில்லை. விருப்பங்களைக் கேட்க 'உதவி' என்று சொல்லுங்கள்.",
    bn: "বুঝতে পারিনি। বিকল্প শুনতে 'সাহায্য' বলুন।",
  },
  noRepeat: { en: "Nothing to repeat yet.", hi: "अभी दोहराने को कुछ नहीं है।", ta: "மீண்டும் சொல்ல இன்னும் எதுவும் இல்லை.", bn: "এখনও আবার বলার মতো কিছু নেই।" },
  looking: { en: "Looking.", hi: "देख रहा हूँ।", ta: "பார்க்கிறேன்.", bn: "দেখছি।" },
  reading: { en: "Reading.", hi: "पढ़ रहा हूँ।", ta: "படிக்கிறேன்.", bn: "পড়ছি।" },
  cantRead: {
    en: "I can't read it clearly. Move a little closer.",
    hi: "साफ़ नहीं पढ़ पा रहा। थोड़ा पास जाइए।",
    ta: "தெளிவாகப் படிக்க முடியவில்லை. கொஞ்சம் அருகில் செல்லுங்கள்.",
    bn: "পরিষ্কার পড়তে পারছি না। একটু কাছে যান।",
  },
  keyNotSet: {
    en: "I can't read signs in this version yet. I'll keep warning you about vehicles and people around you.",
    hi: "इस वर्शन में मैं अभी बोर्ड नहीं पढ़ सकता। मैं आसपास की गाड़ियों और लोगों के बारे में बताता रहूँगा।",
    ta: "இந்தப் பதிப்பில் என்னால் இன்னும் பலகைகளைப் படிக்க முடியாது. சுற்றியுள்ள வாகனங்கள், மனிதர்கள் பற்றி தொடர்ந்து எச்சரிப்பேன்.",
    bn: "এই সংস্করণে আমি এখনও সাইন পড়তে পারি না। আশেপাশের গাড়ি আর মানুষের ব্যাপারে সতর্ক করতে থাকব।",
  },
  visionFailed: {
    en: "Sorry, I couldn't get an answer. Try again in a moment.",
    hi: "माफ़ कीजिए, जवाब नहीं मिला। थोड़ी देर में फिर कोशिश करें।",
    ta: "மன்னிக்கவும், பதில் கிடைக்கவில்லை. சிறிது நேரத்தில் மீண்டும் முயற்சிக்கவும்.",
    bn: "দুঃখিত, উত্তর পেলাম না। একটু পরে আবার চেষ্টা করুন।",
  },
  seeList: { en: "I can see {list}.", hi: "मुझे {list} दिख रहा है।", ta: "எனக்கு {list} தெரிகிறது.", bn: "আমি {list} দেখতে পাচ্ছি।" },
  nothingSeen: {
    en: "No vehicles seen right now. Check with your cane.",
    hi: "अभी कोई गाड़ी नहीं दिख रही। अपनी छड़ी से जाँच लें।",
    ta: "இப்போது வாகனம் எதுவும் தெரியவில்லை. உங்கள் கைத்தடியால் சரிபாருங்கள்.",
    bn: "এখন কোনো গাড়ি দেখছি না। আপনার লাঠি দিয়ে দেখে নিন।",
  },
  cameraBlocked: {
    en: "I can't see. Check the camera isn't covered by your pocket.",
    hi: "मुझे दिख नहीं रहा। देखिए कैमरा जेब से ढका तो नहीं है।",
    ta: "எனக்குத் தெரியவில்லை. கேமரா பையால் மூடப்படவில்லையா என்று பாருங்கள்.",
    bn: "আমি দেখতে পাচ্ছি না। ক্যামেরা পকেটে ঢাকা পড়েছে কিনা দেখুন।",
  },
  cameraDenied: {
    en: "I need the camera to see. Please allow camera access.",
    hi: "देखने के लिए मुझे कैमरा चाहिए। कृपया कैमरे की अनुमति दें।",
    ta: "பார்க்க எனக்கு கேமரா தேவை. கேமரா அனுமதியை வழங்குங்கள்.",
    bn: "দেখার জন্য ক্যামেরা দরকার। ক্যামেরার অনুমতি দিন।",
  },
  modelLoading: { en: "Getting my eyes ready. One moment.", hi: "आँखें तैयार कर रहा हूँ। एक पल।", ta: "கண்களைத் தயார் செய்கிறேன். ஒரு நிமிடம்.", bn: "চোখ তৈরি করছি। এক মুহূর্ত।" },
  modelFailed: {
    en: "I couldn't load hazard detection. Please use your cane.",
    hi: "खतरा पहचानने वाला हिस्सा लोड नहीं हुआ। कृपया अपनी छड़ी का इस्तेमाल करें।",
    ta: "ஆபத்து கண்டறிதல் ஏற்றப்படவில்லை. உங்கள் கைத்தடியைப் பயன்படுத்துங்கள்.",
    bn: "বিপদ শনাক্ত করার অংশ লোড হয়নি। আপনার লাঠি ব্যবহার করুন।",
  },
  offline: {
    en: "I've lost connection. I'll still warn you about vehicles and people, but I can't read signs or describe the scene right now.",
    hi: "इंटरनेट कट गया है। मैं गाड़ियों और लोगों के बारे में बताता रहूँगा, पर अभी बोर्ड नहीं पढ़ सकता।",
    ta: "இணைப்பு துண்டிக்கப்பட்டது. வாகனங்கள், மனிதர்கள் பற்றி எச்சரிப்பேன், ஆனால் இப்போது பலகைகளைப் படிக்க முடியாது.",
    bn: "সংযোগ চলে গেছে। গাড়ি আর মানুষের ব্যাপারে সতর্ক করব, কিন্তু এখন সাইন পড়তে পারব না।",
  },
  online: { en: "I'm back.", hi: "मैं वापस आ गया।", ta: "மீண்டும் இணைந்துவிட்டேன்.", bn: "আমি ফিরে এসেছি।" },
  navWhere: {
    en: "Where do you want to go? For example: chemist, bus stop, hospital, station or temple.",
    hi: "आप कहाँ जाना चाहते हैं? जैसे: केमिस्ट, बस स्टॉप, अस्पताल, स्टेशन या मंदिर।",
    ta: "எங்கே போக வேண்டும்? உதாரணமாக: மருந்துக் கடை, பஸ் ஸ்டாப், மருத்துவமனை, ஸ்டேஷன் அல்லது கோயில்.",
    bn: "কোথায় যেতে চান? যেমন: ওষুধের দোকান, বাস স্টপ, হাসপাতাল, স্টেশন বা মন্দির।",
  },
  navOffer: {
    en: "{name}, {dist} metres away. Shall I start?",
    hi: "{name}, {dist} मीटर दूर। शुरू करूँ?",
    ta: "{name}, {dist} மீட்டர் தூரம். தொடங்கட்டுமா?",
    bn: "{name}, {dist} মিটার দূরে। শুরু করব?",
  },
  navStart: { en: "Starting. Walk straight ahead.", hi: "शुरू कर रहा हूँ। सीधे चलिए।", ta: "தொடங்குகிறேன். நேராக நடங்கள்.", bn: "শুরু করছি। সোজা হাঁটুন।" },
  navStraight: { en: "Keep straight for {m} metres.", hi: "{m} मीटर तक सीधे चलते रहिए।", ta: "{m} மீட்டர் நேராகச் செல்லுங்கள்.", bn: "{m} মিটার সোজা চলুন।" },
  navLeft: { en: "In {m} metres, turn left.", hi: "{m} मीटर बाद बाएँ मुड़िए।", ta: "{m} மீட்டரில் இடது பக்கம் திரும்புங்கள்.", bn: "{m} মিটার পরে বাঁদিকে ঘুরুন।" },
  navRight: { en: "In {m} metres, turn right.", hi: "{m} मीटर बाद दाएँ मुड़िए।", ta: "{m} மீட்டரில் வலது பக்கம் திரும்புங்கள்.", bn: "{m} মিটার পরে ডানদিকে ঘুরুন।" },
  navArrived: { en: "You have arrived at {name}.", hi: "आप {name} पहुँच गए हैं।", ta: "நீங்கள் {name} வந்துவிட்டீர்கள்.", bn: "আপনি {name}-এ পৌঁছে গেছেন।" },
  navCancel: { en: "Okay, cancelled.", hi: "ठीक है, रद्द किया।", ta: "சரி, ரத்து செய்தேன்.", bn: "ঠিক আছে, বাতিল।" },
  urgent: { en: "Stop. {obj} {dir}.", hi: "रुकिए। {dir} {obj}।", ta: "நில்லுங்கள். {dir} {obj}.", bn: "থামুন। {dir} {obj}।" },
  caution: { en: "{obj} {dir}.", hi: "{dir} {obj}।", ta: "{dir} {obj}.", bn: "{dir} {obj}।" },
};

// "from" is used for urgent alerts ("Stop. Scooter from right"), "on" for caution alerts.
const DIRECTIONS = {
  from: {
    left: { en: "from left", hi: "बाएँ से", ta: "இடப்பக்கத்திலிருந்து", bn: "বাঁদিক থেকে" },
    right: { en: "from right", hi: "दाएँ से", ta: "வலப்பக்கத்திலிருந்து", bn: "ডানদিক থেকে" },
    ahead: { en: "ahead", hi: "आगे", ta: "முன்னால்", bn: "সামনে" },
  },
  on: {
    left: { en: "on your left", hi: "बाईं तरफ़", ta: "இடப்பக்கம்", bn: "বাঁদিকে" },
    right: { en: "on your right", hi: "दाईं तरफ़", ta: "வலப்பக்கம்", bn: "ডানদিকে" },
    ahead: { en: "ahead", hi: "आगे", ta: "முன்னால்", bn: "সামনে" },
  },
};

// COCO-SSD class names → words people actually use on Indian streets.
export const OBJECTS = {
  person: { en: "person", hi: "कोई व्यक्ति", ta: "ஒருவர்", bn: "একজন মানুষ" },
  bicycle: { en: "cycle", hi: "साइकिल", ta: "சைக்கிள்", bn: "সাইকেল" },
  car: { en: "car", hi: "कार", ta: "கார்", bn: "গাড়ি" },
  motorcycle: { en: "scooter", hi: "स्कूटर", ta: "ஸ்கூட்டர்", bn: "স্কুটার" },
  bus: { en: "bus", hi: "बस", ta: "பஸ்", bn: "বাস" },
  truck: { en: "truck", hi: "ट्रक", ta: "லாரி", bn: "ট্রাক" },
  dog: { en: "dog", hi: "कुत्ता", ta: "நாய்", bn: "কুকুর" },
  cow: { en: "cow", hi: "गाय", ta: "மாடு", bn: "গরু" },
  horse: { en: "horse", hi: "घोड़ा", ta: "குதிரை", bn: "ঘোড়া" },
  bench: { en: "bench", hi: "बेंच", ta: "பெஞ்ச்", bn: "বেঞ্চ" },
  chair: { en: "chair", hi: "कुर्सी", ta: "நாற்காலி", bn: "চেয়ার" },
  "potted plant": { en: "plant pot", hi: "गमला", ta: "செடித் தொட்டி", bn: "টব" },
  "fire hydrant": { en: "hydrant", hi: "पानी का पाइप", ta: "நீர்க் குழாய்", bn: "জলের কল" },
};

export function t(key, lang, vars = {}) {
  const entry = STRINGS[key];
  if (!entry) return key;
  const template = entry[lang] || entry.en;
  return template.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? ""));
}

export function objectWord(cls, lang) {
  const entry = OBJECTS[cls];
  return entry ? entry[lang] || entry.en : cls;
}

// "a dog on your right" in English; other languages don't use articles here.
export function listPhrase(cls, zone, lang) {
  let obj = objectWord(cls, lang);
  if (lang === "en") obj = `${/^[aeiou]/.test(obj) ? "an" : "a"} ${obj}`;
  return `${obj} ${directionWord("on", zone, lang)}`;
}

export function directionWord(kind, zone, lang) {
  return DIRECTIONS[kind][zone][lang] || DIRECTIONS[kind][zone].en;
}

export function alertText(level, cls, zone, lang) {
  let obj = objectWord(cls, lang);
  if (lang === "en") obj = obj.charAt(0).toUpperCase() + obj.slice(1);
  return t(level, lang, { obj, dir: directionWord(level === "urgent" ? "from" : "on", zone, lang) });
}

// ---------------------------------------------------------------- listening

export const WAKE_WORDS = [
  "third eye", "3rd eye", "third i", "3rd i", "thirdeye", "third-eye", "third aye", "third ai", "थर्ड eye", "थर्ड आई", "थर्ड आय", "तीसरी आँख", "तीसरी आंख",
  "தேர்ட் ஐ", "தர்ட் ஐ", "மூன்றாவது கண்", "থার্ড আই", "তৃতীয় চোখ",
];

// Checked in order: the first intent with a matching phrase wins. "Navigate"
// and "read" come before "stop" so "bus stop" isn't heard as "stop".
const INTENTS = [
  ["navigate", ["take me", "go to", "navigate", "directions", "le chalo", "le chalo", "jana hai", "ले चलो", "ले चलिए", "जाना है", "पहुँचा", "கூட்டிட்டு போ", "அழைத்துச் செல்", "போகணும்", "போக வேண்டும்", "নিয়ে চলো", "নিয়ে যাও", "যেতে চাই"]],
  ["read", ["read", "which bus", "bus number", "what does it say", "sign", "padho", "kaun si bus", "कौन सी बस", "कौनसी बस", "पढ़ो", "पढ़िए", "पढ़", "படி", "எந்த பஸ்", "எந்த பேருந்து", "পড়ো", "পড়", "কোন বাস"]],
  ["describe", ["what's in front", "what is in front", "in front of me", "what's ahead", "what is ahead", "describe", "look", "aage kya", "saamne kya", "samne kya", "आगे क्या", "सामने क्या", "munnadi enna", "முன்னாடி என்ன", "முன்னால் என்ன", "முன்ன என்ன", "samne ki", "সামনে কী", "সামনে কি"]],
  ["start", ["start walking", "start", "begin", "let's go", "chalo", "chalna shuru", "चलना शुरू", "शुरू करो", "चलो", "நடக்க ஆரம்பி", "ஆரம்பி", "தொடங்கு", "হাঁটা শুরু", "শুরু করো", "শুরু কর"]],
  ["quietOff", ["alerts on", "talk again", "unmute", "resume", "speak again", "बोलना शुरू", "अलर्ट चालू", "மீண்டும் பேசு", "আবার কথা বলো"]],
  ["quiet", ["quiet", "silent", "mute", "chup", "चुप", "शांत", "அமைதி", "சத்தம் வேண்டாம்", "চুপ"]],
  ["repeat", ["repeat", "again", "say that", "phir se", "dobara", "फिर से", "दोबारा", "மீண்டும் சொல்", "திரும்ப சொல்", "আবার বলো", "আবার"]],
  ["help", ["help", "what can i say", "madad", "मदद", "உதவி", "সাহায্য"]],
  ["language", ["change language", "language", "bhasha", "भाषा", "மொழி", "ভাষা"]],
  ["stop", ["stop", "band karo", "ruko", "बंद करो", "बंद", "रुको", "நிறுத்து", "থামো", "বন্ধ করো"]],
];

const YES = ["yes", "yeah", "yep", "ok", "okay", "sure", "start", "haan", "han", "ha", "हाँ", "हां", "जी", "ठीक है", "ஆமா", "ஆம்", "சரி", "ஓகே", "হ্যাঁ", "হাঁ", "ঠিক আছে", "আচ্ছা"];
const NO = ["no", "nope", "cancel", "nahi", "nahin", "नहीं", "नही", "मत", "இல்லை", "வேண்டாம்", "நோ", "না", "বাতিল"];

const LANGUAGE_WORDS = {
  en: ["english", "इंग्लिश", "अंग्रेज़ी", "अंग्रेजी", "ஆங்கிலம்", "இங்கிலீஷ்", "ইংরেজি", "ইংলিশ"],
  hi: ["hindi", "हिंदी", "हिन्दी", "ஹிந்தி", "இந்தி", "হিন্দি"],
  ta: ["tamil", "तमिल", "தமிழ்", "তামিল"],
  bn: ["bengali", "bangla", "bangali", "बंगाली", "बांग्ला", "பெங்காலி", "বাংলা", "বাঙালি"],
};

export function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[.,!?।॥"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsPhrase(text, phrase) {
  const clean = phrase.replace(/'/g, "");
  // Latin phrases must match whole words ("ha" must not match "what").
  if (/^[a-z0-9 ]+$/.test(clean)) return new RegExp(`(^|\\s)${clean}(\\s|$)`).test(text);
  return text.includes(clean);
}

// Commands follow the wake word, so only the words after it count. Anything
// before it ("…I'm watching the road, third eye what's ahead") is ignored.
export function stripWakeWord(text) {
  let best = null;
  for (const wake of WAKE_WORDS) {
    const index = text.lastIndexOf(wake);
    if (index !== -1 && (!best || index + wake.length > best.end)) best = { end: index + wake.length };
  }
  return best ? { heard: true, rest: text.slice(best.end).trim() } : { heard: false, rest: text };
}

export function detectIntent(text) {
  for (const [intent, phrases] of INTENTS) {
    if (phrases.some((phrase) => containsPhrase(text, phrase))) return intent;
  }
  return null;
}

export function detectYesNo(text) {
  if (NO.some((word) => containsPhrase(text, word))) return "no";
  if (YES.some((word) => containsPhrase(text, word))) return "yes";
  return null;
}

export function detectLanguage(text) {
  for (const [code, words] of Object.entries(LANGUAGE_WORDS)) {
    if (words.some((word) => containsPhrase(text, word))) return code;
  }
  return null;
}
