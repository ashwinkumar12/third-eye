# Third Eye

**Your phone sees the road for you.**

Third Eye is a voice-first walking guide for blind and low-vision people in India. You put the phone in your shirt pocket with the back camera facing out and wear earphones. The camera watches the path, Third Eye tells you what's ahead, and you talk back to it in English, Hindi, Tamil or Bengali, including mixed speech like "Third Eye, aage kya hai?".

It reuses a phone people already own instead of smart glasses that cost tens of thousands of rupees. Nothing is stored: no video, photos, audio or transcripts. The only thing saved on the phone is your language choice.

## Run it

You need Docker. No API key is required to start.

```bash
docker compose up --build
```

Open **http://localhost:3000** in **Google Chrome** (desktop or Android), tap the big button, and allow the camera and microphone.

Without a key, the core flow works fully: language choice, walking mode, spoken hazard alerts for vehicles, people and animals, "what's ahead?" (from on-device detection), mocked turn-by-turn directions, and quiet, repeat, help and stop. Sign and bus-number reading says the key is not set.

### Optional: turn on scene description and sign reading

```bash
cp .env.example .env   # then put your key in .env
docker compose up --build
```

| Variable | Required | What it does |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | No | Enables cloud scene description ("what's in front of me?") and text reading ("which bus is this?") with Claude vision. |
| `ANTHROPIC_MODEL` | No | Vision model. Defaults to `claude-opus-5-5`. |
| `PORT` | No | Port inside the container. Defaults to `3000`. |

## Try it

There are no modes and nothing to tap after the first tap. Once Third Eye is open, it always watches the road, warns about hazards first, and listens for questions. The phone stays in a shirt pocket.

To ask something, say **"Third Eye"** and your question. Short, clear commands work without the wake word too. You can also press your earphone's play/pause button to make it listen, or type commands under **Type a command** if you have no microphone.

| You say | Third Eye does |
| --- | --- |
| *(one tap to open)* | Asks for camera and microphone, turns the camera on and starts watching. On first launch, it asks for a language. |
| "English" / "Hindi" / "தமிழ்" / "বাংলা" | Sets the language. Hazard alerts start straight away. |
| *(automatic, always)* | "Stop. Scooter from right." (urgent, with a beep, interrupts any other speech) or "Person ahead." (caution, goes ahead of other answers). The same alert isn't repeated within 10 s unless it gets closer. |
| "Third Eye, what's in front of me?" / "aage kya hai" / "munnadi enna irukku" | Describes the scene in one or two sentences. |
| "Third Eye, read this sign" / "Which bus is this?" / "कौन सी बस है" | Reads bus numbers, signs and labels. Needs the API key. |
| "Third Eye, take me to the chemist" / "मंदिर ले चलो" | Offers a route ("Apollo Pharmacy, 300 metres away. Shall I start?"), then gives turn-by-turn directions while alerts keep running. |
| "Quiet" / "Alerts on" | Pauses or resumes non-urgent alerts. Urgent alerts always play. |
| "Repeat" | Says the last message again. |
| "Help" | Lists what you can say. |
| "Change language" | Asks for the language again. |
| "Stop" | During directions, asks "Did you say stop the directions?", then stops them. Otherwise it stops the current speech. Hazard alerts never stop while the app is open. |

### When things go wrong

- **Noise:** if speech recognition confidence is low, it says "Sorry, it's noisy. Please say that again." After two failures, it suggests the earphone button or a tap. Hazard alerts keep running.
- **Misheard commands:** starting and stopping directions are confirmed with yes/no in any of the four languages.
- **Hearing itself:** the microphone is off while Third Eye speaks, so it never takes its own voice as a command.
- **Unknown requests:** "I didn't understand. Say 'help' to hear options."
- **Camera covered or too dark** for 3 seconds: "I can't see. Check the camera isn't covered by your pocket."
- **No internet:** hazard alerts keep working on the phone. It says what it can't do, retries every 5 seconds, and says "I'm back" when it reconnects.
- **It never says "safe" or "all clear".** With nothing detected it says "No vehicles seen right now. Check with your cane."

## Deploy live (Render, free)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/ashwinkumar12/third-eye)

The button reads `render.yaml`, builds the Dockerfile on Render's free plan and serves it over HTTPS. Leave `ANTHROPIC_API_KEY` empty to run without cloud vision. Vision requests are limited to 20 per minute per visitor (`RATE_LIMIT_PER_MINUTE`). The free plan sleeps when idle, so the first visit can take about 30 seconds.

## Test on a phone

Mobile browsers only allow the camera on `https` (or `localhost`). To try it on an Android phone, expose the container over HTTPS, for example:

```bash
npx localtunnel --port 3000      # or: cloudflared tunnel --url http://localhost:3000
```

Open the printed `https://` link in Chrome on the phone.

## How it works

```
Phone (Chrome)                                      Server (Node, Docker)
─────────────────────────────────────────────       ──────────────────────────────
Web Speech API  ── speech → intent (4 languages)
Camera ─┬─ COCO-SSD (TensorFlow.js, on device)
        │    every 0.6 s → hazard rules → spoken alert
        └─ "what's ahead" / "read this" ── 1 JPEG ──▶  /api/describe → Claude vision
                                           ◀── short sentence in your language
SpeechSynthesis ◀── alerts, answers, directions
```

- **`public/js/i18n.js`**: every phrase in four languages, plus intent matching for commands, yes/no and language names across scripts.
- **`public/js/hazards.js`**: on-device detection, left/ahead/right zones, approach detection from box growth, and the 10-second repeat rule.
- **`public/js/voice.js`**: text-to-speech with urgent interruption and a beep, continuous speech recognition, and the earphone button as push-to-talk.
- **`public/js/navigation.js`**: mocked routes to a chemist, bus stop, hospital, station, temple and market.
- **`public/js/app.js`**: the voice flow, confirmations, noise handling, camera-blocked and offline handling.
- **`server/index.js`**: static hosting plus `/api/describe`, which sends one frame to Claude and returns a sentence. Frames are held in memory for one request only.

Run the logic tests with `npm install && npm test`.

## Prototype limits

- **Web app, not native:** the screen must stay on (the app requests a wake lock). A native Android build would run as a foreground service with the screen locked in a pocket.
- **Detection coverage:** the on-device model (COCO-SSD) detects vehicles, people, animals and some street furniture. Open drains, potholes, steps, poles and low branches need a custom model. Today they are covered only by the cloud scene description.
- **Mocked routes:** turn-by-turn directions are fixed routes spoken on a timer. A real build would use GPS and a maps API.
- **Speech recognition:** it uses Chrome's built-in recognition, which needs internet. Offline, alerts still play but voice commands may not be heard.
- **Not a cane replacement:** Third Eye works alongside the white cane, not instead of it.

## License

MIT
