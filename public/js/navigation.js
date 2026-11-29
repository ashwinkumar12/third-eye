// Turn-by-turn walking directions. For this prototype the routes are mocked
// (fixed steps, spoken every few seconds) so the voice flow can be shown end
// to end without a maps API key. A real build would swap in GPS + a maps API.

import { t } from "./i18n.js";

export const PLACES = {
  chemist: {
    words: ["chemist", "pharmacy", "medical", "medicine", "dawai", "केमिस्ट", "दवाई", "दवा", "फ़ार्मेसी", "मेडिकल", "மருந்து", "மருந்தகம்", "மெடிக்கல்", "ওষুধ", "ফার্মেসি", "কেমিস্ট"],
    name: "Apollo Pharmacy",
    distance: 300,
    steps: [["straight", 120], ["left", 20], ["straight", 140], ["right", 20], ["arrive"]],
  },
  busStop: {
    words: ["bus stop", "bus stand", "बस स्टॉप", "बस स्टैंड", "பஸ் ஸ்டாப்", "பேருந்து நிறுத்தம்", "বাস স্টপ", "বাস স্ট্যান্ড"],
    name: "MG Road bus stop",
    distance: 450,
    steps: [["straight", 200], ["right", 30], ["straight", 220], ["arrive"]],
  },
  hospital: {
    words: ["hospital", "clinic", "doctor", "अस्पताल", "हॉस्पिटल", "क्लिनिक", "மருத்துவமனை", "ஆஸ்பத்திரி", "হাসপাতাল", "ক্লিনিক"],
    name: "City Hospital",
    distance: 800,
    steps: [["straight", 300], ["left", 40], ["straight", 400], ["right", 20], ["arrive"]],
  },
  station: {
    words: ["station", "railway", "metro", "स्टेशन", "रेलवे", "मेट्रो", "ஸ்டேஷன்", "ரயில் நிலையம்", "மெட்ரோ", "স্টেশন", "মেট্রো"],
    name: "Central Railway Station",
    distance: 1200,
    steps: [["straight", 500], ["right", 50], ["straight", 600], ["left", 30], ["arrive"]],
  },
  temple: {
    words: ["temple", "mandir", "मंदिर", "கோயில்", "கோவில்", "মন্দির"],
    name: "Shiva Temple",
    distance: 250,
    steps: [["straight", 150], ["left", 20], ["straight", 80], ["arrive"]],
  },
  market: {
    words: ["market", "bazaar", "sabzi", "बाज़ार", "बाजार", "मार्केट", "மார்க்கெட்", "சந்தை", "বাজার", "মার্কেট"],
    name: "Gandhi Market",
    distance: 600,
    steps: [["straight", 250], ["right", 30], ["straight", 300], ["arrive"]],
  },
};

export function findPlace(text) {
  for (const [id, place] of Object.entries(PLACES)) {
    if (place.words.some((word) => text.includes(word))) return { id, ...place };
  }
  return null;
}

export class Navigator {
  constructor({ say, stepMs = 9000 }) {
    this.say = say;
    this.stepMs = stepMs;
    this.timer = null;
    this.place = null;
  }

  get active() {
    return Boolean(this.timer);
  }

  start(place, lang, { onDone } = {}) {
    this.cancel();
    this.place = place;
    let index = 0;
    this.say(t("navStart", lang));
    this.timer = setInterval(() => {
      const [kind, metres] = place.steps[index++];
      if (kind === "arrive") {
        this.say(t("navArrived", lang, { name: place.name }));
        this.cancel();
        onDone?.();
        return;
      }
      const key = kind === "left" ? "navLeft" : kind === "right" ? "navRight" : "navStraight";
      this.say(t(key, lang, { m: metres }));
    }, this.stepMs);
  }

  cancel() {
    clearInterval(this.timer);
    this.timer = null;
    this.place = null;
  }
}
