// Rear camera access, frame capture for the vision API, and a cheap
// brightness check that tells when the lens is covered or it's too dark.

export class Camera {
  constructor(video) {
    this.video = video;
    this.stream = null;
    this.canvas = document.createElement("canvas");
    this.tiny = document.createElement("canvas");
    this.tiny.width = 32;
    this.tiny.height = 24;
  }

  get running() {
    return Boolean(this.stream) && this.video.readyState >= 2;
  }

  // withAudio asks for camera and microphone in one prompt, then drops the
  // audio track: speech recognition opens the microphone on its own.
  start(options) {
    // Page load and the first tap may both ask; share one request (one prompt).
    this.starting ||= this.open(options).finally(() => (this.starting = null));
    return this.starting;
  }

  async open({ withAudio = false } = {}) {
    if (this.stream) return;
    const stream = await navigator.mediaDevices.getUserMedia({
      // Only ask for the back camera. Asking for a size like 1280×720 makes
      // phones crop their 4:3 sensor, so the user would see less of the road.
      video: { facingMode: { ideal: "environment" } },
      audio: withAudio,
    });
    stream.getAudioTracks().forEach((track) => {
      track.stop();
      stream.removeTrack(track);
    });
    this.stream = stream;
    this.video.srcObject = this.stream;
    await this.video.play();
    this.fitStage();
    // Phones report the real size a moment later and change it on rotation.
    this.video.onresize = () => this.fitStage();
  }

  // Match the preview box to the camera's real aspect ratio, so nothing is cropped.
  fitStage() {
    const { videoWidth: w, videoHeight: h } = this.video;
    const stage = this.video.parentElement;
    if (w && h && stage) stage.style.setProperty("--camera-ratio", `${w} / ${h}`);
  }

  stop() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.video.srcObject = null;
  }

  // JPEG data URL, scaled so the long side is at most 1024 px. Kept only in memory.
  captureJpeg(maxSide = 1024) {
    const { videoWidth: w, videoHeight: h } = this.video;
    if (!w || !h) return null;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    this.canvas.width = Math.round(w * scale);
    this.canvas.height = Math.round(h * scale);
    this.canvas.getContext("2d").drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
    return this.canvas.toDataURL("image/jpeg", 0.75);
  }

  // Average brightness 0–255 from a 32×24 thumbnail.
  brightness() {
    if (!this.running) return null;
    const ctx = this.tiny.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(this.video, 0, 0, this.tiny.width, this.tiny.height);
    const { data } = ctx.getImageData(0, 0, this.tiny.width, this.tiny.height);
    let total = 0;
    for (let i = 0; i < data.length; i += 4) total += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    return total / (data.length / 4);
  }
}
