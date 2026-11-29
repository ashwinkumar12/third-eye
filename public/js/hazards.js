// On-device hazard detection. COCO-SSD runs in the browser (TensorFlow.js),
// so once the model has loaded, vehicle and people alerts keep working
// without internet and no frame ever leaves the phone for this step.

const TFJS_URL = "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js";
const COCO_URL = "https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js";

const VEHICLES = new Set(["bicycle", "car", "motorcycle", "bus", "truck"]);
const ANIMALS = new Set(["dog", "cow", "horse"]);
const OBSTACLES = new Set(["bench", "chair", "potted plant", "fire hydrant"]);
const WATCHED = new Set(["person", ...VEHICLES, ...ANIMALS, ...OBSTACLES]);

const REPEAT_COOLDOWN_MS = 10_000;
const HISTORY_MS = 2_000;
const MIN_SCORE = 0.5;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.appendChild(script);
  });
}

export function zoneOf(centerX) {
  if (centerX < 0.35) return "left";
  if (centerX > 0.65) return "right";
  return "ahead";
}

// Turns one raw detection into a normalised object with position and size.
export function describeBox(prediction, frameWidth, frameHeight) {
  const [x, y, w, h] = prediction.bbox;
  const cx = (x + w / 2) / frameWidth;
  return {
    cls: prediction.class,
    score: prediction.score,
    cx,
    heightRatio: h / frameHeight,
    area: (w * h) / (frameWidth * frameHeight),
    zone: zoneOf(cx),
    box: [x / frameWidth, y / frameHeight, w / frameWidth, h / frameHeight],
  };
}

// Pure decision logic, kept separate from the camera so it's easy to test.
// Returns "urgent", "caution" or null for one object, given the same object
// as seen roughly a second earlier (or null).
export function severityOf(obj, previous) {
  const growth = previous ? obj.area / Math.max(previous.area, 1e-6) : 1;
  const approaching = growth > 1.35 && obj.area > 0.04;
  const isMover = VEHICLES.has(obj.cls) || ANIMALS.has(obj.cls);

  if (isMover) {
    if (approaching) return "urgent";
    if (obj.zone === "ahead" && (obj.area > 0.18 || obj.heightRatio > 0.55)) return "urgent";
    if (obj.area > 0.06) return "caution";
    return null;
  }
  if (obj.cls === "person") {
    if (obj.zone === "ahead" && obj.heightRatio > 0.75) return "caution";
    return null;
  }
  if (OBSTACLES.has(obj.cls) && obj.zone === "ahead" && obj.area > 0.05) return "caution";
  return null;
}

export class HazardWatcher {
  constructor({ camera, onAlert, onDetections }) {
    this.camera = camera;
    this.onAlert = onAlert;
    this.onDetections = onDetections;
    this.model = null;
    this.timer = null;
    this.busy = false;
    this.history = []; // [{time, objects}]
    this.lastSpoken = new Map(); // key → {time, rank}
    this.latest = [];
  }

  async load() {
    if (this.model) return;
    if (!window.cocoSsd) {
      await loadScript(TFJS_URL);
      await loadScript(COCO_URL);
    }
    this.model = await window.cocoSsd.load({ base: "lite_mobilenet_v2" });
  }

  // One-off look, used for "what's ahead?" when the cloud description isn't available.
  async snapshot() {
    await this.load();
    const video = this.camera.video;
    const predictions = await this.model.detect(video, 10, MIN_SCORE);
    return predictions
      .filter((p) => WATCHED.has(p.class))
      .map((p) => describeBox(p, video.videoWidth, video.videoHeight));
  }

  start(intervalMs = 600) {
    this.stop();
    this.timer = setInterval(() => this.tick(), intervalMs);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.history = [];
  }

  findPrevious(obj, now) {
    const old = this.history.find((entry) => now - entry.time >= 700);
    if (!old) return null;
    let best = null;
    for (const candidate of old.objects) {
      if (candidate.cls !== obj.cls) continue;
      const distance = Math.abs(candidate.cx - obj.cx);
      if (distance < 0.25 && (!best || distance < Math.abs(best.cx - obj.cx))) best = candidate;
    }
    return best;
  }

  async tick() {
    if (this.busy || !this.model || !this.camera.running) return;
    this.busy = true;
    try {
      const video = this.camera.video;
      const predictions = await this.model.detect(video, 10, MIN_SCORE);
      const now = Date.now();
      const objects = predictions
        .filter((p) => WATCHED.has(p.class))
        .map((p) => describeBox(p, video.videoWidth, video.videoHeight));

      this.latest = objects;
      this.onDetections?.(objects);

      const candidates = [];
      for (const obj of objects) {
        const level = severityOf(obj, this.findPrevious(obj, now));
        if (level) candidates.push({ ...obj, level });
      }
      // Most urgent and biggest first; speak at most one alert per tick.
      candidates.sort((a, b) => (a.level === b.level ? b.area - a.area : a.level === "urgent" ? -1 : 1));
      for (const hazard of candidates) {
        if (this.shouldSpeak(hazard, now)) {
          this.onAlert(hazard);
          break;
        }
      }

      this.history.push({ time: now, objects });
      this.history = this.history.filter((entry) => now - entry.time <= HISTORY_MS);
    } catch (error) {
      console.warn("Hazard detection failed for one frame", error);
    } finally {
      this.busy = false;
    }
  }

  // Don't repeat the same alert within 10 s unless it got more serious.
  shouldSpeak(hazard, now) {
    const key = `${hazard.cls}:${hazard.zone}`;
    const rank = (hazard.level === "urgent" ? 10 : 0) + hazard.area;
    const last = this.lastSpoken.get(key);
    if (last && now - last.time < REPEAT_COOLDOWN_MS && rank <= last.rank * 1.25) return false;
    this.lastSpoken.set(key, { time: now, rank });
    return true;
  }
}
