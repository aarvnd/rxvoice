# RxVoice demo script (about 2 min 30 s)

Record in Chrome at 1080p with the app open at `http://localhost:3000`. Allow the microphone before you start recording. Speak slowly and clearly. Total must stay under 3 minutes.

| Time | What to do on screen | What to say |
| --- | --- | --- |
| 0:00 - 0:15 | Show the New Prescription screen. Do not click yet. | "A doctor in an Indian OPD gets two to four minutes per patient. Prescriptions are handwritten in a hurry, and many patients cannot read them. This is RxVoice. The doctor just speaks." |
| 0:15 - 0:45 | Click the mic orb (or press Space). Dictate. Watch the rings, waveform and transcript, and the card filling on the right. Click the orb again to stop. | Dictate: "Patient Ramesh Kumar, age 45, fever and body ache. Paracetamol 650 one tablet three times a day after food for 5 days. Cetirizine 10 mg once at night for 3 days. Review after 5 days." |
| 0:45 - 1:00 | Point at the filled card: patient, complaints, two medicine rows, follow-up date. | "The speech became a structured prescription: patient, complaints, each medicine with strength, dose, frequency, timing and duration, and the follow-up date. This parser is my own rule-based code. No AI key is set." |
| 1:00 - 1:15 | Click the duration cell of Cetirizine and change `3 days` to `5 days`. Then click the mic, say "Zorvimax 200 twice a day for 3 days", and stop. An amber "Please check" row appears. Remove that row with the bin icon. | "The doctor can edit any field. If a medicine name is not recognised, it is marked Please check and shown as heard. It is never guessed." |
| 1:15 - 1:30 | Click **Confirm & Save**. Tick the checkbox. Click **Confirm & Save** in the dialog. Show the toast. | "Nothing is final until the doctor confirms. Now it is saved." |
| 1:30 - 1:45 | Click **Print**. Show the letterhead preview for 3 seconds. Cancel the print dialog. | "One click prints a clean letterhead prescription that a chemist can actually read." |
| 1:45 - 2:05 | Click **Read to patient (Hindi)**. Let it speak the first two lines. Show the Hindi text on screen. | (Stay silent while it speaks.) Then: "The patient hears the instructions in simple Hindi, so they know what to take and when." |
| 2:05 - 2:25 | Click **Next patient**. Click the mic and say "last prescription for Ramesh Kumar". The last-visit panel opens. Click **Repeat last prescription**. | "At the next visit the doctor just asks for the last prescription, and can repeat it in one click." |
| 2:25 - 2:35 | Open **History**. Show the stats strip, search "Sunita", switch to Timeline. | "Every visit is saved and searchable, with a timeline per patient." |
| 2:35 - 2:45 | Switch the language tab to हिन्दी and click **Use sample dictation**. Show the Hinglish dictation parsed. | "It also understands Hindi and Hinglish dictation. It runs with one Docker command, and needs no secret key. This is RxVoice." |

## Before recording

- Run `docker compose up --build` and open `http://localhost:3000` in Chrome.
- Check that a Hindi voice is installed (Windows: Settings > Time & language > Speech > add Hindi). Without it the browser reads with its default voice.
- If the microphone misbehaves during recording, click **Use sample dictation** and continue. The flow is the same.
- Keep the browser zoom at 100% and hide bookmarks for a clean frame.

## After recording

- Upload to YouTube as Public or Unlisted.
- Paste the link into the **Demo video** section of `README.md`.
