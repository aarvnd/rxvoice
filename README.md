# RxVoice

**Voice-first prescriptions for busy Indian OPDs.** The doctor speaks, RxVoice writes a clean prescription, the doctor confirms, and the app reads the instructions aloud to the patient in Hindi.

Built for *Scaler x Wispr Flow: Build for Bharat* (Round 2). Theme: **Healthcare access**.

## The problem

In a busy government or private OPD, a doctor sees 60 to 150 patients a day and gets 2 to 4 minutes with each one. Prescriptions are handwritten in a hurry and are often hard to read. Many patients are low-literacy, rural, and speak Hindi or Bhojpuri, so they cannot read the medicine name, dose or timing, and they take medicines wrongly. The doctor also has no quick record of what was given at the last visit.

## What RxVoice does

1. **Speak.** The doctor dictates while examining the patient: *"Patient Ramesh Kumar, age 45, fever and body ache. Paracetamol 650 one tablet three times a day after food for 5 days."*
2. **Structured prescription.** The speech becomes a patient record and a medicine table: name, strength, dose, frequency, timing, duration, advice and follow-up.
3. **Review and confirm.** Every field is editable. Unclear medicine names are highlighted in amber and never guessed. Nothing is saved until the doctor confirms.
4. **Print.** One click prints a clinic-letterhead prescription.
5. **Read to patient.** The app speaks the instructions in simple Hindi: *"पैरासिटामोल, एक गोली, दिन में तीन बार, खाना खाने के बाद, पाँच दिन तक।"*
6. **History.** Search by patient, see a visit timeline, or say *"last prescription for Ramesh"* / *"Ramesh ko pichhli baar kya diya tha"* to open the last visit and repeat it.

## Live demo

Try it in Chrome: https://rxvoice-nine.vercel.app

The hosted demo keeps its data in temporary storage, so saved prescriptions can reset. Use Docker (below) for a persistent setup.

## Run it

You need Docker. No keys, no `.env` file.

```bash
git clone https://github.com/aarvnd/rxvoice.git
cd rxvoice
docker compose up --build
```

Open **http://localhost:3000**.

- **Browsers:** Chrome, Edge and Safari use the browser's built-in speech recognition, with live words as you speak. Firefox, Brave, Opera and other browsers without a working speech service switch to on-device recognition automatically (a Whisper model running in WebAssembly, downloaded once, about 40 MB for English): record, stop, and the text appears. Still no key.
- **No microphone?** Click **Use sample dictation**, or use **Type or paste instead**. The full flow works without speaking.
- **Print and share** work in every browser: Print opens the letterhead in the browser print dialog; Share offers copy, WhatsApp and the device share menu.

### Run without Docker

```bash
npm install
npm run build
npm start        # http://localhost:3000
npm test         # parser tests
```

## Works without any secret key

RxVoice uses no paid service. Speech-to-text and text-to-speech run in the browser, and the prescription parser is rule-based code in this repo.

`ANTHROPIC_API_KEY` is an optional upgrade for parsing. If it is not set, the UI shows the badge **"AI key not set, using built-in parser"** and everything still works. See `.env.example`.

## Features

- Mic orb with live audio-level rings and waveform (Web Audio API), English and Hindi dictation
- Rule-based parser with a dictionary of about 80 common Indian OPD medicines, brand names and mis-heard spellings (Dolo, PCM, Pan 40, Azee), fuzzy matching, Hindi number words, OD/BD/TDS
- Safety checks: unclear names flagged, daily-dose warnings (for example paracetamol above 4 g a day), doctor confirmation required
- Editable prescription card, confirm dialog, letterhead print view, share as text
- Hindi read-aloud for the patient
- History with search, date filters, patient timeline, "Repeat last prescription", stats strip
- Command palette (Ctrl/Cmd + K), light and dark mode, works on phone and tablet
- Clinic and doctor settings stored in the database

## Tech

| Part | Choice |
| --- | --- |
| Backend | Node.js, Express |
| Database | SQLite (better-sqlite3), with a JSON file fallback |
| Frontend | React, Vite, TypeScript, Tailwind CSS, shadcn/ui-style components on Radix, framer-motion, lucide-react |
| Speech to text | Browser Web Speech API (`en-IN`, `hi-IN`), with on-device Whisper (transformers.js) as the fallback |
| Text to speech | Browser `speechSynthesis` |
| Parsing | Own rule-based parser in `server/parser.js` |
| Container | Multi-stage Dockerfile, one service on port 3000 |

### API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/parse` | Dictation text to structured prescription and warnings |
| POST | `/api/prescriptions` | Save a confirmed prescription |
| GET | `/api/prescriptions?patient=name` | List, newest first |
| GET | `/api/prescriptions/:id` | One prescription |
| GET | `/api/patient-instructions/:id?lang=hi` | Simple spoken instructions |

### Project layout

```
server/   Express API, parser, medicine dictionary, Hindi instructions, database
web/      React app (pages, components, hooks)
test/     Parser unit tests (node --test)
docs/     Pitch deck and demo script
```

## Safety note

RxVoice is a writing aid for a qualified doctor. It is **not a medical device** and does not make clinical decisions. The doctor must read and confirm every prescription before it is saved, printed or read to the patient.

## Screenshots

| Main screen | Prescription from English dictation |
| --- | --- |
| ![Main screen](docs/screenshots/main.png) | ![Prescription filled from dictation](docs/screenshots/prescription.png) |

| Hinglish dictation | Doctor confirmation |
| --- | --- |
| ![Hinglish dictation](docs/screenshots/hinglish.png) | ![Confirm dialog](docs/screenshots/confirm.png) |

| Read to patient in Hindi | History |
| --- | --- |
| ![Hindi instructions with day icons](docs/screenshots/read-to-patient.png) | ![History](docs/screenshots/history.png) |

| Printed letterhead |
| --- |
| ![Print view](docs/screenshots/print.png) |

## Demo video

Watch the demo on YouTube: https://www.youtube.com/watch?v=a7yEVanaBXk
