// Third Eye server: serves the mobile web app and turns camera frames into
// short spoken descriptions using Claude's vision. Nothing is stored: each
// frame lives only in memory for the length of one request.

import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(here, "..", "public");
const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
const API_KEY = (process.env.ANTHROPIC_API_KEY || "").trim();
const MAX_BODY_BYTES = 6 * 1024 * 1024;

const client = API_KEY ? new Anthropic({ apiKey: API_KEY, timeout: 20_000, maxRetries: 1 }) : null;

const LANGUAGE_NAMES = {
  en: "Indian English",
  hi: "Hindi (Devanagari script; everyday Hinglish words like 'left', 'right', 'road' are fine)",
  ta: "Tamil (Tamil script; everyday English words like 'left', 'right', 'bus' are fine)",
  bn: "Bengali (Bengali script; everyday English words like 'left', 'right', 'bus' are fine)",
};

const SYSTEM_PROMPT = `You are Third Eye, the eyes of a blind pedestrian in India.
The photo comes from a phone in their shirt pocket, camera facing forward at chest height.
Your words are read aloud through earphones while they walk, so:
- Be brief and concrete. No preamble, no "the image shows", no markdown, no emoji.
- Use left, right and ahead (from the walker's point of view), with distances in steps or metres.
- Mention dangers first: vehicles, open drains, steps, potholes, poles, low branches, animals, wires.
- Never say a road is "safe" or "all clear". If you see no vehicles, say "No vehicles seen right now. Check with your cane."
- If the photo is too dark, blurry or blocked to judge, say so in one short sentence.`;

const TASKS = {
  describe:
    "Describe what is in front of me in at most two short sentences (under 30 words total). Hazards first, then useful landmarks such as shops, gates or crossings.",
  read:
    "Read out the most useful text you can see: bus number and destination first, then signs, shop names or labels. Keep it under 25 words. If there is no readable text, reply with exactly NO_TEXT.",
};

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error("Image too large"), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("Invalid JSON"), { status: 400 });
  }
}

async function describeFrame({ image, mode, lang }) {
  const task = TASKS[mode];
  const language = LANGUAGE_NAMES[lang] || LANGUAGE_NAMES.en;
  const data = String(image || "").replace(/^data:image\/\w+;base64,/, "");
  if (!task || !data) throw Object.assign(new Error("Missing image or mode"), { status: 400 });

  const request = {
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "low" }, // walking needs fast answers, not deep reasoning
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data } },
          { type: "text", text: `${task}\nAnswer in ${language}.` },
        ],
      },
    ],
  };

  let response;
  try {
    // If the model declines, the API retries on a fallback model in the same call.
    response = await client.beta.messages.create({
      ...request,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
  } catch (error) {
    // Some accounts or models don't accept fallbacks; retry once without them.
    if (!(error instanceof Anthropic.BadRequestError)) throw error;
    response = await client.messages.create(request);
  }

  if (response.stop_reason === "refusal") return { text: "", noText: mode === "read" };
  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join(" ")
    .trim();
  return { text: text === "NO_TEXT" ? "" : text, noText: text === "NO_TEXT" };
}

// A public link must not let one visitor run up the vision bill.
const RATE_LIMIT_PER_MINUTE = Number(process.env.RATE_LIMIT_PER_MINUTE) || 20;
const requestCounts = new Map(); // ip → {count, windowStart}

function rateLimited(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const ip = forwarded || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const entry = requestCounts.get(ip);
  if (!entry || now - entry.windowStart > 60_000) {
    requestCounts.set(ip, { count: 1, windowStart: now });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT_PER_MINUTE;
}

setInterval(() => {
  const cutoff = Date.now() - 60_000;
  for (const [ip, entry] of requestCounts) if (entry.windowStart < cutoff) requestCounts.delete(ip);
}, 60_000).unref();

async function handleDescribe(req, res) {
  if (!client) return sendJson(res, 503, { error: "key_not_set" });
  if (rateLimited(req)) return sendJson(res, 429, { error: "rate_limited" });
  try {
    const body = await readJsonBody(req);
    const result = await describeFrame(body);
    sendJson(res, 200, result);
  } catch (error) {
    if (error.status && !(error instanceof Anthropic.APIError)) {
      return sendJson(res, error.status, { error: error.message });
    }
    if (error instanceof Anthropic.AuthenticationError) return sendJson(res, 503, { error: "key_invalid" });
    if (error instanceof Anthropic.RateLimitError) return sendJson(res, 429, { error: "rate_limited" });
    if (error instanceof Anthropic.APIConnectionError) return sendJson(res, 502, { error: "upstream_unreachable" });
    if (error instanceof Anthropic.APIError) return sendJson(res, 502, { error: `upstream_${error.status}` });
    console.error("describe failed:", error);
    sendJson(res, 500, { error: "internal" });
  }
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

async function serveStatic(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  const relative = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const filePath = path.resolve(PUBLIC_DIR, relative);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const file = await readFile(filePath);
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(file);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found");
  }
}

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/api/health") {
    return sendJson(res, 200, { ok: true, visionKeySet: Boolean(client), model: MODEL });
  }
  if (req.method === "POST" && req.url === "/api/describe") return handleDescribe(req, res);
  if (req.method === "GET" || req.method === "HEAD") return serveStatic(req, res);
  res.writeHead(405).end("Method not allowed");
});

server.listen(PORT, () => {
  console.log(`Third Eye is running on http://localhost:${PORT}`);
  if (!client) {
    console.log("ANTHROPIC_API_KEY is not set: hazard alerts and 'what's ahead' run on the phone; sign reading will say the key is not set.");
  }
});
