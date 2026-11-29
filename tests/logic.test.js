import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, stripWakeWord, detectIntent, detectYesNo, detectLanguage, alertText, t } from "../public/js/i18n.js";
import { severityOf, zoneOf } from "../public/js/hazards.js";
import { findPlace } from "../public/js/navigation.js";

const intentOf = (raw) => detectIntent(stripWakeWord(normalize(raw)).rest);

test("wake word is recognised in several scripts", () => {
  assert.deepEqual(stripWakeWord(normalize("Third Eye, start walking")), { heard: true, rest: "start walking" });
  assert.equal(stripWakeWord(normalize("थर्ड आई आगे क्या है")).heard, true);
  assert.equal(stripWakeWord(normalize("தேர்ட் ஐ முன்னாடி என்ன இருக்கு")).heard, true);
  assert.equal(stripWakeWord(normalize("chai do bhaiya")).heard, false);
  // Only words after the wake word count, so the app's own voice before it is dropped.
  assert.equal(stripWakeWord(normalize("walking mode on I will tell you third eye start walking")).rest, "start walking");
  assert.equal(stripWakeWord(normalize("thirdeye what's ahead")).rest, "whats ahead");
});

test("commands match by intent across languages and mixed speech", () => {
  assert.equal(intentOf("Third Eye, what's in front of me?"), "describe");
  assert.equal(intentOf("Third Eye, aage kya hai"), "describe");
  assert.equal(intentOf("थर्ड आई, सामने क्या है"), "describe");
  assert.equal(intentOf("munnadi enna irukku"), "describe");
  assert.equal(intentOf("সামনে কী আছে"), "describe");
  assert.equal(intentOf("which bus is this"), "read");
  assert.equal(intentOf("कौन सी बस है"), "read");
  assert.equal(intentOf("take me to the bus stop"), "navigate");
  assert.equal(intentOf("chemist le chalo"), "navigate");
  assert.equal(intentOf("start walking"), "start");
  assert.equal(intentOf("quiet"), "quiet");
  assert.equal(intentOf("stop"), "stop");
  assert.equal(intentOf("नमस्ते"), null);
});

test("'bus stop' is not heard as 'stop'", () => {
  assert.notEqual(intentOf("take me to the bus stop"), "stop");
});

test("yes / no in four languages", () => {
  for (const yes of ["yes", "haan", "हाँ", "சரி", "হ্যাঁ"]) assert.equal(detectYesNo(normalize(yes)), "yes", yes);
  for (const no of ["no", "nahi", "नहीं", "வேண்டாம்", "না"]) assert.equal(detectYesNo(normalize(no)), "no", no);
  assert.equal(detectYesNo(normalize("what")), null, "'ha' must not match inside 'what'");
});

test("language choice", () => {
  assert.equal(detectLanguage(normalize("Hindi")), "hi");
  assert.equal(detectLanguage(normalize("தமிழ்")), "ta");
  assert.equal(detectLanguage(normalize("Bangla please")), "bn");
  assert.equal(detectLanguage(normalize("English")), "en");
});

test("alerts stay short and use the user's language", () => {
  assert.equal(alertText("urgent", "motorcycle", "right", "en"), "Stop. Scooter from right.");
  assert.equal(alertText("caution", "person", "ahead", "en"), "Person ahead.");
  assert.equal(alertText("urgent", "car", "left", "hi"), "रुकिए। बाएँ से कार।");
  for (const lang of ["en", "hi", "ta", "bn"]) {
    assert.ok(alertText("urgent", "motorcycle", "right", lang).split(/\s+/).length <= 5, lang);
  }
});

test("never tells the user the road is safe", () => {
  for (const lang of ["en", "hi", "ta", "bn"]) {
    const text = t("nothingSeen", lang).toLowerCase();
    assert.ok(!text.includes("safe") && !text.includes("clear"), lang);
  }
});

test("hazard severity", () => {
  const scooter = { cls: "motorcycle", zone: "right", cx: 0.8, area: 0.1, heightRatio: 0.3 };
  assert.equal(severityOf(scooter, { ...scooter, area: 0.05 }), "urgent", "approaching fast");
  assert.equal(severityOf(scooter, scooter), "caution", "present but not approaching");
  assert.equal(severityOf({ cls: "car", zone: "ahead", cx: 0.5, area: 0.25, heightRatio: 0.5 }, null), "urgent", "close ahead");
  assert.equal(severityOf({ cls: "car", zone: "left", cx: 0.1, area: 0.01, heightRatio: 0.1 }, null), null, "far away");
  assert.equal(severityOf({ cls: "person", zone: "ahead", cx: 0.5, area: 0.3, heightRatio: 0.9 }, null), "caution");
  assert.equal(zoneOf(0.1), "left");
  assert.equal(zoneOf(0.5), "ahead");
  assert.equal(zoneOf(0.9), "right");
});

test("destinations in several languages", () => {
  assert.equal(findPlace(normalize("take me to the chemist")).id, "chemist");
  assert.equal(findPlace(normalize("मंदिर ले चलो")).id, "temple");
  assert.equal(findPlace(normalize("பஸ் ஸ்டாப் போகணும்")).id, "busStop");
  assert.equal(findPlace(normalize("unknown place")), null);
});
