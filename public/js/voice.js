// Speaking (text-to-speech) and listening (speech-to-text) through the
// browser's Web Speech API. Urgent alerts interrupt anything else being said.

import { LANGUAGES } from "./i18n.js";

let audioContext = null;

function getAudioContext() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

// Two quick high beeps before an urgent alert; one soft chirp when listening starts.
export function beep({ urgent = false } = {}) {
  try {
    const ctx = getAudioContext();
    const pulses = urgent ? [0, 0.16] : [0];
    for (const offset of pulses) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = urgent ? 1320 : 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.13);
    }
  } catch {
    // Audio feedback is a nicety; speech still works without it.
  }
}

// Speaks one utterance at a time. While it talks, the microphone is paused
// (onBusyChange) so Third Eye never hears its own voice as a command.
export class Speaker {
  constructor({ onSpeak, onBusyChange } = {}) {
    this.lang = "en";
    this.queue = [];
    this.current = null;
    this.busy = false;
    this.lastMessage = "";
    this.recent = []; // [{text, time}] for echo filtering
    this.onSpeak = onSpeak;
    this.onBusyChange = onBusyChange;
    this.synth = window.speechSynthesis;
    this.voices = [];
    if (this.synth) {
      const loadVoices = () => (this.voices = this.synth.getVoices());
      loadVoices();
      this.synth.addEventListener?.("voiceschanged", loadVoices);
    }
  }

  get speaking() {
    return this.busy;
  }

  setBusy(busy) {
    if (this.busy === busy) return;
    this.busy = busy;
    this.onBusyChange?.(busy);
  }

  setLanguage(lang) {
    this.lang = lang;
  }

  voiceFor(lang) {
    const code = LANGUAGES[lang].speech;
    return (
      this.voices.find((v) => v.lang === code) ||
      this.voices.find((v) => v.lang.replace("_", "-").startsWith(code.slice(0, 2))) ||
      null
    );
  }

  // urgent: interrupt everything. priority: jump the queue (hazard alerts go
  // before answers and directions). transient: drop if not said within 3 s.
  say(text, { urgent = false, priority = false, transient = false, lang = this.lang, remember = true } = {}) {
    if (!text) return;
    if (remember) this.lastMessage = text;
    const now = Date.now();
    this.recent = this.recent.filter((r) => now - r.time < 10_000).concat({ text, time: now });
    this.onSpeak?.(text, { urgent });
    if (!this.synth) return;

    const item = { text, lang, transient, createdAt: now };
    if (urgent) {
      this.queue = [];
      this.current = null;
      this.synth.cancel();
      this.setBusy(true);
      beep({ urgent: true });
      setTimeout(() => this.play(item), 320);
      return;
    }
    if (priority) this.queue.unshift(item);
    else this.queue.push(item);
    if (!this.busy) this.next();
  }

  next() {
    while (this.queue.length) {
      const item = this.queue.shift();
      if (item.transient && Date.now() - item.createdAt > 3000) continue;
      this.play(item);
      return;
    }
    this.current = null;
    this.setBusy(false);
  }

  play(item) {
    this.setBusy(true);
    const utterance = new SpeechSynthesisUtterance(item.text);
    utterance.lang = LANGUAGES[item.lang].speech;
    const voice = this.voiceFor(item.lang);
    if (voice) utterance.voice = voice;
    utterance.rate = 1.05;
    this.current = utterance;

    let finished = false;
    const done = () => {
      if (finished || this.current !== utterance) return; // cancelled or replaced
      finished = true;
      clearTimeout(watchdog);
      this.next();
    };
    // Some browsers occasionally never fire onend; don't leave the mic paused forever.
    const watchdog = setTimeout(done, 3000 + item.text.length * 120);
    utterance.onend = utterance.onerror = done;
    this.synth.speak(utterance);
  }

  repeat(fallback) {
    this.say(this.lastMessage || fallback, { remember: Boolean(this.lastMessage) });
  }

  cancel() {
    this.queue = [];
    this.current = null;
    this.synth?.cancel();
    this.setBusy(false);
  }
}

export class Listener {
  constructor({ onResult, onError }) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.supported = Boolean(Recognition);
    this.onResult = onResult;
    this.onError = onError;
    this.active = false;
    this.paused = false;
    this.running = false;
    this.lang = "en";
    this.resumeTimer = null;
    if (!this.supported) return;

    this.recognition = new Recognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = false;
    this.recognition.maxAlternatives = 1;

    this.recognition.onstart = () => (this.running = true);
    this.recognition.onresult = (event) => {
      if (this.paused) return; // anything heard while we were talking is our own voice
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result.isFinal) continue;
        const { transcript, confidence } = result[0];
        this.onResult(transcript, confidence);
      }
    };
    this.recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      if (event.error === "not-allowed" || event.error === "service-not-allowed") this.active = false;
      this.onError?.(event.error);
    };
    // Chrome ends recognition every so often; keep listening while active.
    this.recognition.onend = () => {
      this.running = false;
      if (this.active && !this.paused) setTimeout(() => this.safeStart(), 250);
    };
  }

  safeStart() {
    if (!this.active || this.paused || this.running) return;
    try {
      this.recognition.start();
    } catch {
      // Already started: nothing to do.
    }
  }

  start(lang = this.lang) {
    if (!this.supported) return;
    this.lang = lang;
    this.recognition.lang = LANGUAGES[lang].speech;
    this.active = true;
    this.safeStart();
  }

  // Stop hearing while Third Eye speaks; resume shortly after it finishes,
  // so the tail of its own voice isn't picked up either.
  pause() {
    if (!this.supported) return;
    clearTimeout(this.resumeTimer);
    this.paused = true;
    try {
      this.recognition.abort(); // also cancels a start that hasn't finished yet
    } catch {
      // Not running: nothing to abort.
    }
  }

  resume(delayMs = 450) {
    if (!this.supported) return;
    clearTimeout(this.resumeTimer);
    this.resumeTimer = setTimeout(() => {
      this.paused = false;
      this.safeStart();
    }, delayMs);
  }

  setLanguage(lang) {
    if (!this.supported || lang === this.lang) return;
    this.lang = lang;
    this.recognition.lang = LANGUAGES[lang].speech;
    if (this.running) this.recognition.abort(); // onend restarts it with the new language
  }

  stop() {
    this.active = false;
    this.recognition?.abort();
  }
}

// Lets the play/pause button on wired or Bluetooth earphones act as
// push-to-talk. Browsers only route media keys to a page that is playing
// audio, so a silent loop keeps the media session alive.
export function enableEarphoneButton(onPress) {
  if (!("mediaSession" in navigator)) return;
  const sampleRate = 8000;
  const samples = sampleRate; // one second of silence
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const writeString = (offset, text) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples * 2, true);

  const audio = new Audio(URL.createObjectURL(new Blob([buffer], { type: "audio/wav" })));
  audio.loop = true;
  audio.volume = 0.01;
  audio.play().catch(() => {});

  navigator.mediaSession.metadata = new MediaMetadata({ title: "Third Eye", artist: "Listening for your voice" });
  const press = () => {
    audio.play().catch(() => {});
    onPress();
  };
  for (const action of ["play", "pause", "nexttrack", "previoustrack"]) {
    try {
      navigator.mediaSession.setActionHandler(action, press);
    } catch {
      // Not every browser supports every action.
    }
  }
}
