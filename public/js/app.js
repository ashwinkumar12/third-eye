// Third Eye main flow. There are no modes: once it's open and a language is
// set, it always watches the road (hazards first), always listens for
// "Third Eye", and answers questions. The phone stays in a shirt pocket, so
// nothing needs a tap after the first one; the screen is for sighted helpers.

import {
  LANGUAGES, t, alertText, objectWord, listPhrase,
  normalize, stripWakeWord, detectIntent, detectYesNo, detectLanguage,
} from "./i18n.js";
import { Speaker, Listener, beep, enableEarphoneButton } from "./voice.js";
import { Camera } from "./camera.js";
import { HazardWatcher } from "./hazards.js";
import { Navigator, findPlace } from "./navigation.js";

const LANG_KEY = "thirdEye.lang"; // the only thing ever saved: your language choice
const LISTEN_WINDOW_MS = 8000;
const CONFIRM_WINDOW_MS = 12000;
const LOW_CONFIDENCE = 0.45;
const VEHICLE_CLASSES = new Set(["bicycle", "car", "motorcycle", "bus", "truck"]);

const $ = (id) => document.getElementById(id);
const ui = {
  splash: $("splash"),
  startButton: $("start-button"),
  main: $("main"),
  micState: $("mic-state"),
  status: $("status"),
  message: $("message"),
  heard: $("heard"),
  languages: $("language-choice"),
  video: $("camera"),
  overlay: $("overlay"),
  typedForm: $("typed-form"),
  typedInput: $("typed-input"),
  tryRead: $("try-read"),
  unsupported: $("unsupported"),
};

const state = {
  phase: "splash", // splash → chooseLanguage → ready
  lang: localStorage.getItem(LANG_KEY) || null,
  watching: false,
  quiet: false,
  pending: null, // {type: "stop" | "nav" | "navWhere", place?, until}
  listenUntil: 0,
  failures: 0,
  online: navigator.onLine,
  visionKeySet: false,
  wakeLock: null,
  darkSince: 0,
  lastBlockedWarning: 0,
};

const speaker = new Speaker({
  onSpeak: (text, { urgent }) => {
    ui.message.textContent = text;
    ui.message.classList.toggle("urgent", urgent);
  },
  // The microphone is off while Third Eye talks, so it never hears itself.
  onBusyChange: (busy) => {
    if (busy) listener.pause();
    else listener.resume();
    showMicState(busy ? "speaking" : "listening");
  },
});
const listener = new Listener({ onResult: (text, confidence) => handleSpeech(text, confidence), onError: handleListenError });
const camera = new Camera(ui.video);
const hazards = new HazardWatcher({ camera, onAlert: handleHazard, onDetections: drawDetections });
const navigator_ = new Navigator({ say: (text) => say(text, { transient: false }) });

const lang = () => state.lang || "en";
const say = (text, options) => speaker.say(text, options);
const sayKey = (key, vars, options) => say(t(key, lang(), vars), options);

// ------------------------------------------------------------------ startup

async function begin() {
  if (state.phase !== "splash") return;
  state.phase = state.lang ? "ready" : "chooseLanguage";
  ui.splash.hidden = true;
  ui.main.hidden = false;
  beep(); // also unlocks audio on mobile browsers
  enableEarphoneButton(pushToTalk);
  listener.start(lang());
  refreshHealth();
  showMicState("listening");
  if (!listener.supported) ui.unsupported.hidden = false;

  // Camera and hazard model start right away, so the preview shows while the language is chosen.
  const cameraReady = ensureCamera();
  hazards.load().catch((error) => console.warn(error));

  if (state.phase === "chooseLanguage") {
    ui.languages.hidden = false;
    sayKey("welcome");
  } else {
    applyLanguage(state.lang);
    sayKey("ready");
    if (await cameraReady) startWatching();
  }
  updateStatus();
}

function applyLanguage(code) {
  state.lang = code;
  localStorage.setItem(LANG_KEY, code);
  document.documentElement.lang = code;
  speaker.setLanguage(code);
  listener.setLanguage(code);
}

function chooseLanguage(code) {
  applyLanguage(code);
  state.phase = "ready";
  ui.languages.hidden = true;
  sayKey("langSet");
  sayKey("intro");
  if (!state.watching) startWatching(); // no command needed: it just starts
  updateStatus();
}

async function refreshHealth() {
  try {
    const response = await fetch("/api/health", { cache: "no-store" });
    const health = await response.json();
    state.visionKeySet = Boolean(health.visionKeySet);
    ui.tryRead.hidden = !state.visionKeySet; // only suggest sign reading when it works
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- listening

// Earphone play/pause button (works with the phone in a pocket): stop
// talking and listen for a question without needing the wake word.
function pushToTalk() {
  if (state.phase === "splash") return begin();
  speaker.cancel();
  beep();
  state.listenUntil = Date.now() + LISTEN_WINDOW_MS;
  showMicState("question");
}

function showMicState(kind) {
  const labels = {
    speaking: "Speaking…",
    listening: listener.supported ? "Listening. Say “Third Eye” and ask." : "Voice input not available in this browser",
    question: "Listening for your question…",
  };
  ui.micState.textContent = labels[kind];
  ui.micState.dataset.state = kind;
}

// Backup for speakers without earphones: ignore text that is mostly words
// Third Eye said in the last few seconds.
function isEcho(text) {
  const words = text.split(" ").filter((w) => w.length > 1);
  if (words.length < 3) return false;
  const spoken = new Set(
    speaker.recent
      .filter((r) => Date.now() - r.time < 8000)
      .flatMap((r) => normalize(r.text).split(" ")),
  );
  const overlap = words.filter((w) => spoken.has(w)).length / words.length;
  return overlap >= 0.6;
}

function handleSpeech(raw, confidence = 1, { typed = false } = {}) {
  const text = normalize(raw);
  if (!text) return;
  ui.heard.textContent = `Heard: “${raw.trim()}”`;
  const lowConfidence = confidence > 0 && confidence < LOW_CONFIDENCE;

  if (state.phase === "chooseLanguage") {
    const code = detectLanguage(text);
    if (code) return chooseLanguage(code);
    return lowConfidence ? noisy() : sayKey("welcome");
  }
  if (state.phase !== "ready") return;

  const now = Date.now();
  const { heard, rest } = stripWakeWord(text);
  if (!typed && !heard && isEcho(text)) return;
  if (state.pending && now > state.pending.until) state.pending = null;
  // A short, clear command ("start walking", "aage kya hai") works without the
  // wake word too; longer chatter without "Third Eye" is street talk.
  const shortCommand = text.split(" ").length <= 5 && detectIntent(text);
  const expectingSpeech = typed || heard || state.pending || now < state.listenUntil || shortCommand;
  if (!expectingSpeech) return;
  if (heard && !rest) {
    state.listenUntil = now + LISTEN_WINDOW_MS;
    return sayKey("yes");
  }
  state.listenUntil = 0;
  runCommand(rest, lowConfidence);
}

function runCommand(command, lowConfidence) {
  if (state.pending) {
    const pending = state.pending;
    if (pending.type === "navWhere") {
      const place = findPlace(command);
      if (place) return offerRoute(place);
    } else {
      const answer = detectYesNo(command);
      if (answer) {
        state.pending = null;
        state.failures = 0;
        return answer === "yes" ? confirmPending(pending) : declinePending();
      }
    }
  }

  const intent = detectIntent(command);
  if (!intent) {
    const place = findPlace(command);
    if (place) return offerRoute(place); // "chemist jana hai" without "take me"
    if (lowConfidence) return noisy();
    state.listenUntil = Date.now() + LISTEN_WINDOW_MS;
    return sayKey("unknown");
  }
  if (lowConfidence && (intent === "stop" || intent === "navigate")) return noisy();

  state.failures = 0;
  state.pending = null;
  switch (intent) {
    case "start": return sayKey("alreadyWatching"); // "start walking" etc.: it's always on
    case "stop": return askToStop();
    case "describe": return describeScene();
    case "read": return readText();
    case "navigate": {
      const place = findPlace(command);
      if (place) return offerRoute(place);
      state.pending = { type: "navWhere", until: Date.now() + CONFIRM_WINDOW_MS };
      return sayKey("navWhere");
    }
    case "quiet":
      state.quiet = true;
      updateStatus();
      return sayKey("quietOn");
    case "quietOff":
      state.quiet = false;
      updateStatus();
      return sayKey("quietOff");
    case "repeat": return speaker.repeat(t("noRepeat", lang()));
    case "help": return sayKey("help");
    case "language":
      state.phase = "chooseLanguage";
      ui.languages.hidden = false;
      return say(t("welcome", "en"), { lang: "en" });
  }
}

function noisy() {
  state.failures += 1;
  state.listenUntil = Date.now() + LISTEN_WINDOW_MS; // let them repeat without the wake word
  if (state.failures >= 2) {
    state.failures = 0;
    return sayKey("noisyFallback");
  }
  sayKey("noisy");
}

function handleListenError(error) {
  if (error === "not-allowed" || error === "service-not-allowed") {
    ui.unsupported.hidden = false;
    ui.unsupported.textContent = "Microphone permission is off. Allow the microphone, then reload.";
  } else if (error === "network") {
    goOffline();
  }
}

// ------------------------------------------------------------ confirmations

// "Stop" ends directions (after a yes/no check). Hazard alerts never stop
// while the app is open; with no route, "stop" just cuts off the current speech.
function askToStop() {
  if (!navigator_.active) {
    speaker.cancel();
    return sayKey("okay");
  }
  state.pending = { type: "stop", until: Date.now() + CONFIRM_WINDOW_MS };
  sayKey("confirmStop");
}

function offerRoute(place) {
  state.pending = { type: "nav", place, until: Date.now() + CONFIRM_WINDOW_MS };
  sayKey("navOffer", { name: place.name, dist: place.distance });
}

function confirmPending(pending) {
  if (pending.type === "stop") {
    navigator_.cancel();
    sayKey("navStopped");
  } else if (pending.type === "nav") {
    navigator_.start(pending.place, lang(), { onDone: updateStatus });
  }
  updateStatus();
}

function declinePending() {
  state.listenUntil = Date.now() + LISTEN_WINDOW_MS;
  sayKey("whatDoYouWant");
}

// ----------------------------------------------------------------- watching

async function ensureCamera() {
  try {
    await camera.start({ withAudio: true });
    return true;
  } catch (error) {
    console.warn("Camera failed", error);
    sayKey("cameraDenied");
    return false;
  }
}

// Always on once started: hazard detection runs for as long as the app is open.
async function startWatching() {
  if (state.watching || !(await ensureCamera())) return;
  state.watching = true;
  updateStatus();
  requestWakeLock();
  try {
    await hazards.load();
  } catch (error) {
    console.warn(error);
    state.watching = false;
    updateStatus();
    return sayKey("modelFailed");
  }
  hazards.start();
}

function handleHazard(hazard) {
  if (!state.watching) return;
  const urgent = hazard.level === "urgent";
  if (state.quiet && !urgent) return;
  say(alertText(hazard.level, hazard.cls, hazard.zone, lang()), { urgent, priority: true, transient: !urgent });
}

// Warn if the lens is covered or it's too dark for 3 seconds.
setInterval(() => {
  if (!state.watching) return;
  const brightness = camera.brightness();
  const now = Date.now();
  if (brightness === null || brightness > 18) {
    state.darkSince = 0;
    return;
  }
  state.darkSince ||= now;
  if (now - state.darkSince >= 3000 && now - state.lastBlockedWarning > 15000) {
    state.lastBlockedWarning = now;
    sayKey("cameraBlocked");
  }
}, 1000);

async function requestWakeLock() {
  try {
    state.wakeLock = await navigator.wakeLock?.request("screen");
  } catch {
    // Not supported or refused; the app still works while the screen is on.
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.watching) requestWakeLock();
});

// ------------------------------------------------------- describe and read

async function askVision(mode) {
  const image = camera.captureJpeg();
  if (!image) throw new Error("no_frame");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch("/api/describe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image, mode, lang: lang() }),
      signal: controller.signal,
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(body.error || "vision_failed"), { code: body.error });
    return body;
  } finally {
    clearTimeout(timeout);
  }
}

// Offline / no-key fallback: describe what the on-device model sees.
async function describeLocally() {
  let objects;
  try {
    objects = hazards.timer ? hazards.latest : await hazards.snapshot();
  } catch {
    return sayKey("modelFailed");
  }
  const seen = new Map();
  for (const obj of [...objects].sort((a, b) => b.area - a.area)) {
    const key = `${obj.cls}:${obj.zone}`;
    if (!seen.has(key)) seen.set(key, listPhrase(obj.cls, obj.zone, lang()));
  }
  const phrases = [...seen.values()].slice(0, 4);
  const anyVehicle = objects.some((obj) => VEHICLE_CLASSES.has(obj.cls));
  if (phrases.length) sayKey("seeList", { list: phrases.join(", ") });
  if (!anyVehicle) sayKey("nothingSeen");
}

async function describeScene() {
  if (!(await ensureCamera())) return;
  sayKey("looking", {}, { remember: false });
  if (!state.online || !state.visionKeySet) return describeLocally();
  try {
    const { text } = await askVision("describe");
    if (text) say(text);
    else describeLocally();
  } catch (error) {
    if (error.code === "upstream_unreachable" || error.name === "TypeError") goOffline();
    describeLocally();
  }
}

async function readText() {
  if (!(await ensureCamera())) return;
  if (!state.visionKeySet) return sayKey("keyNotSet");
  if (!state.online) return sayKey("offline");
  sayKey("reading", {}, { remember: false });
  try {
    const { text, noText } = await askVision("read");
    if (noText || !text) return sayKey("cantRead");
    say(text);
  } catch (error) {
    if (error.code === "key_not_set" || error.code === "key_invalid") return sayKey("keyNotSet");
    if (error.name === "TypeError") return goOffline();
    sayKey("visionFailed");
  }
}

// ------------------------------------------------------------ connectivity

let reconnectTimer = null;

function goOffline() {
  if (!state.online) return;
  state.online = false;
  updateStatus();
  sayKey("offline");
  clearInterval(reconnectTimer);
  reconnectTimer = setInterval(async () => {
    if (navigator.onLine && (await refreshHealth())) goOnline();
  }, 5000);
}

function goOnline() {
  clearInterval(reconnectTimer);
  if (state.online) return;
  state.online = true;
  updateStatus();
  sayKey("online");
}

window.addEventListener("offline", goOffline);
window.addEventListener("online", async () => {
  if (await refreshHealth()) goOnline();
});

// ----------------------------------------------------------------- display

function updateStatus() {
  const parts = [];
  if (state.phase === "chooseLanguage") parts.push("Choose a language");
  else parts.push(state.watching ? "Watching the road" : "Starting the camera…");
  if (navigator_.active) parts.push(`Going to ${navigator_.place.name}`);
  if (state.quiet) parts.push("Quiet");
  if (!state.online) parts.push("Offline");
  parts.push(LANGUAGES[lang()].label);
  ui.status.textContent = parts.join(" · ");
}

function clearOverlay() {
  ui.overlay.getContext("2d").clearRect(0, 0, ui.overlay.width, ui.overlay.height);
}

function drawDetections(objects) {
  const { videoWidth: w, videoHeight: h } = ui.video;
  if (!w) return;
  ui.overlay.width = w;
  ui.overlay.height = h;
  const ctx = ui.overlay.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = Math.max(3, w / 200);
  const fontSize = Math.round(w / 28);
  ctx.font = `${fontSize}px system-ui, sans-serif`;
  for (const obj of objects) {
    const [x, y, boxW, boxH] = [obj.box[0] * w, obj.box[1] * h, obj.box[2] * w, obj.box[3] * h];
    ctx.strokeStyle = VEHICLE_CLASSES.has(obj.cls) ? "#ffb020" : "#4cc2ff";
    ctx.strokeRect(x, y, boxW, boxH);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillText(objectWord(obj.cls, "en"), x + 4, y > fontSize + 8 ? y - 6 : y + fontSize + 2);
  }
}

// ------------------------------------------------------------------ wiring

// Ask for camera and microphone as soon as the page opens, in one prompt.
// If it's refused here, the first tap asks again and says why it's needed.
camera.start({ withAudio: true }).catch((error) => console.warn("Permission not granted yet", error));

// Browsers only allow speech after one tap, so the whole first screen is a button.
ui.splash.addEventListener("click", begin);
document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && event.target === document.body) {
    event.preventDefault();
    pushToTalk();
  }
});
ui.languages.addEventListener("click", (event) => {
  const code = event.target.closest("button")?.dataset.lang;
  if (code) chooseLanguage(code);
});
ui.typedForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = ui.typedInput.value.trim();
  if (!value) return;
  if (state.phase === "splash") begin();
  handleSpeech(value, 1, { typed: true });
  ui.typedInput.value = "";
});
