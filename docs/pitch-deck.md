# RxVoice

**Voice-first prescriptions for busy Indian OPDs**

The doctor speaks. RxVoice writes a clean prescription, the doctor confirms it, and the app reads the instructions to the patient in Hindi.

Scaler x Wispr Flow: Build for Bharat, Round 2. Theme: Healthcare access.

Built by Arvind Kumar (github.com/aarvnd/rxvoice)

---

## 1. The problem

**Doctors have no time to write.**

- In a busy government or private OPD, one doctor sees 60 to 150 patients a day.
- That leaves 2 to 4 minutes per patient for history, examination and the prescription.
- So the prescription is handwritten in a hurry, and it is often hard to read.

**Patients cannot read what they are given.**

- Many OPD patients are low-literacy, rural, and speak Hindi or Bhojpuri.
- They cannot read the medicine name, the dose or the timing on an English prescription.
- They take medicines at the wrong time, in the wrong amount, or stop too early.

**There is no quick record.**

- At the next visit, the doctor has no fast way to see what was given last time.

---

## 2. The solution

RxVoice replaces handwriting and typing with speech. One flow, end to end:

1. **Speak.** The doctor dictates while examining the patient, hands free. Example: "Patient Ramesh Kumar, age 45, fever and body ache. Paracetamol 650 one tablet three times a day after food for 5 days."
2. **Structured prescription.** The speech becomes patient details and a medicine table: name, strength, dose, frequency, timing, duration, advice, follow-up.
3. **Doctor confirms.** Every field can be edited. Nothing is saved until the doctor confirms.
4. **Print.** One click prints a clean, readable letterhead prescription.
5. **Read to patient.** The app speaks the instructions in simple Hindi: "Paracetamol, ek goli, din mein teen baar, khana khane ke baad, paanch din tak."
6. **History.** Every confirmed prescription is saved. The doctor says "last prescription for Ramesh" or "Ramesh ko pichhli baar kya diya tha" and sees the last visit, and can repeat it in one click.

Dictation works in English, Hindi and mixed Hinglish, because that is how doctors in North India actually speak.

---

## 3. How it works

1. **Speech to text.** The doctor taps the mic and speaks. The browser's Web Speech API turns the speech into text, in English (en-IN) or Hindi (hi-IN). If there is no mic, the doctor can type or paste.
2. **Text to structure.** Our own rule-based parser on the server splits the text into patient name, age, gender, complaints, medicines, advice and follow-up.
3. **Medicine matching.** Each medicine is matched against a dictionary of about 100 common OPD medicines, with brand names and mis-heard spellings. "Dolo 650" becomes Paracetamol 650 mg. Fuzzy matching corrects small speech errors.
4. **Hindi and Hinglish.** Phrases like "din mein teen baar", "khane ke baad" and "paanch din" become "three times a day", "after food" and "5 days".
5. **Safety checks.** Unclear names are flagged, unusual daily doses get a warning, and the doctor must tick a confirmation before saving.
6. **Outputs.** A printed letterhead with morning, noon and night marks; simple Hindi instructions spoken aloud; and a saved record in SQLite for the next visit.

---

## 4. What problems it solves

| Problem today | With RxVoice |
| --- | --- |
| Doctor loses time writing or typing each prescription | Doctor speaks while examining; the prescription writes itself |
| Handwriting is unreadable for the chemist and the patient | Clean printed prescription with name, strength, dose, frequency, timing and duration |
| Low-literacy patients cannot read English instructions | Instructions are read aloud in simple Hindi, with morning, noon and night icons |
| Wrong dose or timing because of misreading | Structured fields, dose warnings, and the doctor confirms every prescription |
| No quick record of the last visit | Searchable history, patient timeline, and "repeat last prescription" in one click |
| Voice tools usually need paid AI and internet keys | Works with no secret key and no paid service |

---

## 5. Who it is for, and how many

**Primary users: OPD doctors and small clinics in India.**

- India has roughly 13 lakh or more registered allopathic doctors (approx, based on National Medical Commission figures reported in Parliament). Not all of them are in active practice.
- A large share of them work in OPDs and small clinics, where the prescription is still handwritten.
- Our first target is single-doctor and small clinics in Tier 2 and Tier 3 towns and in district hospitals, where patient load is highest and patients are least able to read English.

**Second users: their patients.**

- One doctor seeing about 80 patients a day writes about 2,000 prescriptions a month (approx, assuming 25 working days). Every doctor we onboard reaches that many patients.
- The patients who benefit most are those who cannot read the prescription: older people, low-literacy patients, and people who read only Hindi or a regional language.

**Who pays later:** clinics and small hospitals, not patients.

---

## 6. What it depends on

| Need | What we use today | Cost |
| --- | --- | --- |
| Speech to text | Browser Web Speech API in Chrome or Edge (en-IN, hi-IN) | Free |
| Understanding the dictation | Our own rule-based parser with a dictionary of about 80 common OPD medicines, fuzzy matching for mis-heard names, and Hindi number words | Free, runs on our server |
| Reading to the patient | Browser speechSynthesis with a Hindi voice | Free |
| Storage | SQLite on the clinic's own machine or server | Free |
| Optional AI upgrade | An LLM key (Anthropic or OpenAI) to improve parsing of unusual dictations | Optional, pay per use |

The app starts and runs the full flow with **no secret key at all**.

---

## 7. If a dependency gets costly or stops working

- **The LLM gets costly or goes down.** Nothing breaks. The built-in rule-based parser is the default, and the LLM is only an optional upgrade. The app shows "AI key not set, using built-in parser" and keeps working.
- **Browser speech recognition stops working or the internet is weak.** The doctor can type or paste the dictation into the same box, and the rest of the flow is unchanged.
- **Browser speech becomes paid or restricted.** We can swap it for open-source models that we host ourselves on our own VPS: Whisper or AI4Bharat IndicConformer for speech to text, and AI4Bharat Indic TTS for reading aloud. The parser only needs text, so the swap does not touch the rest of the product.
- **No lock-in.** All prescription data stays local in SQLite. We do not depend on any vendor to read our own data.

---

## 8. Safety

A prescription is a medical document, so the product is built around the doctor's judgement.

- **The doctor always confirms.** Nothing is saved, and the confirm step needs an explicit tick.
- **Unclear words are flagged, not guessed.** If a medicine name is not confidently matched, the row is marked "Please check" in amber and shows exactly what was heard.
- **Dose sanity checks.** For a few common drugs the app warns about an unusual daily dose, for example paracetamol above 4 g a day.
- **Deterministic by default.** The default parser is rule-based, so the same dictation always gives the same result.
- **Not a medical device.** RxVoice is a writing aid. It does not diagnose and does not replace medical judgement.

---

## 9. Launch plan

**First users (first 2 months)**

- Start with 5 to 10 doctors and clinics that I can visit in person: near my university in Greater Noida, and in my home district in Bihar.
- Free for individual doctors. I sit in the OPD, watch real dictations, and add the medicines and phrases the parser misses.

**Product next**

- Hindi first, then Bhojpuri and more Indian languages for both dictation and read-aloud.
- Share the prescription with the patient on WhatsApp, as text and as audio.
- A clinic plan: several doctors, shared patient history, clinic letterhead.

**How it grows**

- Doctor referrals: doctors trust other doctors, and every printed prescription carries the RxVoice name.
- Medical colleges: residents and interns in high-load OPDs.
- Chemist networks: chemists gain the most from readable prescriptions and already know every clinic in their area.

**Revenue later:** free for individual doctors, a paid monthly plan for clinics and hospitals.

---

## 10. What is built today

- A working app that starts with one command: `docker compose up --build`, then open `http://localhost:3000`.
- The full core flow: speak, structured prescription, edit and confirm, print, read aloud in Hindi, saved in history, retrieve the last visit.
- English, Hindi and Hinglish dictation, a sample dictation button for testing without a microphone, and a typed fallback.
- Morning, noon and night dose icons on screen and on the printed prescription, patient history with timeline, and clinic settings.
- No secret keys and no paid services.

**Code:** github.com/aarvnd/rxvoice

Thank you.
