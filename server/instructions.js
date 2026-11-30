'use strict';
/**
 * Turns a structured prescription into short spoken instructions for the
 * patient. Hindi is written in Devanagari so a hi-IN text-to-speech voice
 * pronounces it properly. The mapping is tolerant of doctor edits such as
 * "3 times a day", "TDS" or "thrice daily".
 */
const { freqPerDay, findMedicineByName } = require('./parser');

const HINDI_NUMBERS = ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह',
  'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस', 'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस',
  'अट्ठाईस', 'उनतीस', 'तीस'];
const ENGLISH_NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

const hiNumber = (n) => (Number.isInteger(n) && n >= 0 && n < HINDI_NUMBERS.length ? HINDI_NUMBERS[n] : n === 45 ? 'पैंतालीस' : n === 60 ? 'साठ' : n === 90 ? 'नब्बे' : String(n));
const enNumber = (n) => (Number.isInteger(n) && n >= 0 && n < ENGLISH_NUMBERS.length ? ENGLISH_NUMBERS[n] : String(n));

function parseAmount(text) {
  const hit = /(\d+(?:\.\d+)?|1\/2)/.exec(String(text || ''));
  if (!hit) return null;
  return hit[1] === '1/2' ? 0.5 : Number(hit[1]);
}

const DOSE_UNITS = [
  { re: /tab|goli/i, hi: 'गोली', en: ['tablet', 'tablets'] },
  { re: /cap/i, hi: 'कैप्सूल', en: ['capsule', 'capsules'] },
  { re: /\bml\b/i, hi: 'एम एल', en: ['ml', 'ml'] },
  { re: /tablespoon/i, hi: 'बड़ा चम्मच', en: ['tablespoon', 'tablespoons'] },
  { re: /spoon|chammach|tsp/i, hi: 'चम्मच', en: ['teaspoon', 'teaspoons'] },
  { re: /drop|boond/i, hi: 'बूँद', en: ['drop', 'drops'] },
  { re: /puff/i, hi: 'पफ़', en: ['puff', 'puffs'] },
  { re: /sachet|packet|pouch/i, hi: 'पैकेट', en: ['sachet', 'sachets'] },
  { re: /unit/i, hi: 'यूनिट', en: ['unit', 'units'] },
];

function doseText(dose, lang) {
  const d = String(dose || '').trim();
  if (!d) return '';
  const amount = parseAmount(d);
  const unit = DOSE_UNITS.find((u) => u.re.test(d));
  if (amount === null || !unit) return d;
  if (lang === 'hi') {
    if (amount === 0.5) return `${unit.hi === 'गोली' ? 'आधी' : 'आधा'} ${unit.hi}`;
    if (amount === 1.5) return `डेढ़ ${unit.hi}`;
    if (amount === 2.5) return `ढाई ${unit.hi}`;
    return `${hiNumber(amount)} ${unit.hi}`;
  }
  if (amount === 0.5) return `half ${unit.en[0]}`;
  return `${enNumber(amount)} ${amount > 1 ? unit.en[1] : unit.en[0]}`;
}

function frequencyText(frequency, lang) {
  const f = String(frequency || '').toLowerCase().trim();
  if (!f) return '';
  if (/when needed|as needed|if needed|sos|prn|zaroorat/.test(f)) return lang === 'hi' ? 'ज़रूरत पड़ने पर' : 'only when needed';
  if (/week/.test(f)) return lang === 'hi' ? 'हफ्ते में एक बार' : 'once a week';
  const hours = /every\s*(\d+)\s*h/.exec(f);
  if (hours) return lang === 'hi' ? `हर ${hiNumber(Number(hours[1]))} घंटे में` : `every ${hours[1]} hours`;
  const perDay = freqPerDay(f);
  if (!perDay) return lang === 'hi' ? '' : f;
  if (lang === 'hi') return `दिन में ${hiNumber(perDay)} बार`;
  if (perDay === 1) return 'once a day';
  if (perDay === 2) return 'twice a day';
  return `${enNumber(perDay)} times a day`;
}

function timingText(timing, lang) {
  const t = String(timing || '').toLowerCase();
  if (!t.trim()) return '';
  const hi = [];
  const en = [];
  if (/morning.*afternoon.*(night|evening)/.test(t)) { hi.push('सुबह, दोपहर और रात को'); en.push('morning, afternoon and night'); }
  else if (/morning and night|morning.*night/.test(t)) { hi.push('सुबह और रात को'); en.push('morning and night'); }
  else if (/morning and evening|morning.*evening|subah.*shaam/.test(t)) { hi.push('सुबह और शाम को'); en.push('morning and evening'); }
  else if (/night|bedtime|raat|\bhs\b/.test(t)) { hi.push('रात को सोने से पहले'); en.push('at night before sleeping'); }
  else if (/morning|subah/.test(t)) { hi.push('सुबह'); en.push('in the morning'); }
  else if (/evening|shaam/.test(t)) { hi.push('शाम को'); en.push('in the evening'); }
  else if (/afternoon|dopahar/.test(t)) { hi.push('दोपहर को'); en.push('in the afternoon'); }
  if (/after (food|meal|eating|breakfast|lunch|dinner)|khane ke baad/.test(t)) { hi.push('खाना खाने के बाद'); en.push('after food'); }
  else if (/empty stomach|khali pet/.test(t)) { hi.push('खाली पेट'); en.push('on an empty stomach'); }
  else if (/before (food|meal|eating|breakfast|lunch|dinner)|khane se pehle/.test(t)) { hi.push('खाना खाने से पहले'); en.push('before food'); }
  else if (/with (food|meal)/.test(t)) { hi.push('खाने के साथ'); en.push('with food'); }
  if (!hi.length) return String(timing).trim();
  return (lang === 'hi' ? hi : en).join(', ');
}

function durationText(duration, lang) {
  const d = String(duration || '').toLowerCase().trim();
  if (!d) return '';
  if (/continue|long term|lifelong|jaari/.test(d)) return lang === 'hi' ? 'डॉक्टर के कहने तक जारी रखें' : 'continue until the doctor says to stop';
  const hit = /(\d+)\s*(day|din|week|haft|month|mahin)/.exec(d);
  if (!hit) return String(duration).trim();
  const n = Number(hit[1]);
  const unit = /week|haft/.test(hit[2]) ? 'week' : /month|mahin/.test(hit[2]) ? 'month' : 'day';
  if (lang === 'hi') return `${hiNumber(n)} ${{ day: 'दिन', week: n > 1 ? 'हफ्ते' : 'हफ्ते', month: n > 1 ? 'महीने' : 'महीने' }[unit]} तक`;
  return `for ${enNumber(n)} ${unit}${n > 1 ? 's' : ''}`;
}

function followUpText(prescription, lang) {
  const f = String(prescription.followUp || '').toLowerCase();
  const hit = /(\d+)\s*(day|week|month)/.exec(f);
  if (hit) {
    const n = Number(hit[1]);
    if (lang === 'hi') return `${hiNumber(n)} ${{ day: 'दिन', week: 'हफ्ते', month: 'महीने' }[hit[2]]} बाद दोबारा दिखाने आएँ।`;
    return `Please come back for a review after ${enNumber(n)} ${hit[2]}${n > 1 ? 's' : ''}.`;
  }
  if (prescription.followUpDate) {
    const date = new Date(`${prescription.followUpDate}T00:00:00Z`);
    if (!Number.isNaN(date.getTime())) {
      const pretty = date.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });
      return lang === 'hi' ? `${pretty} को दोबारा दिखाने आएँ।` : `Please come back for a review on ${pretty}.`;
    }
  }
  if (f.trim()) return lang === 'hi' ? `दोबारा दिखाना है: ${prescription.followUp}।` : `Follow-up: ${prescription.followUp}.`;
  return '';
}

function medicineName(med, lang) {
  const known = findMedicineByName(med.name);
  const strength = /(\d+(?:\.\d+)?)/.exec(String(med.strength || ''));
  const base = lang === 'hi' && known && known.hi ? known.hi : med.name;
  return strength ? `${base} ${strength[1]}` : base;
}

/**
 * @param {object} prescription structured prescription
 * @param {'hi'|'en'} lang
 * @returns {{ text: string, lines: string[], lang: string }}
 */
function buildInstructions(prescription, lang) {
  const language = lang === 'en' ? 'en' : 'hi';
  const p = prescription || {};
  const meds = Array.isArray(p.medicines) ? p.medicines : [];
  const name = p.patient && p.patient.name ? p.patient.name : '';
  const lines = [];
  const clear = meds.filter((med) => med && med.name && !med.unclear);
  const unclearCount = meds.length - clear.length;

  if (language === 'hi') {
    lines.push(name ? `नमस्ते ${name} जी।` : 'नमस्ते।');
    if (clear.length) lines.push(clear.length === 1 ? 'आपको एक दवा लेनी है।' : `आपको ${hiNumber(clear.length)} दवाइयाँ लेनी हैं।`);
  } else {
    lines.push(name ? `Hello ${name}.` : 'Hello.');
    if (clear.length) lines.push(clear.length === 1 ? 'You have one medicine to take.' : `You have ${enNumber(clear.length)} medicines to take.`);
  }

  clear.forEach((med, index) => {
    const parts = [
      medicineName(med, language),
      doseText(med.dose, language),
      frequencyText(med.frequency, language),
      timingText(med.timing, language),
      durationText(med.duration, language),
    ].filter(Boolean);
    const ordinal = language === 'hi'
      ? (clear.length > 1 ? `${['पहली', 'दूसरी', 'तीसरी', 'चौथी', 'पाँचवीं', 'छठी', 'सातवीं', 'आठवीं'][index] || 'अगली'} दवा: ` : '')
      : (clear.length > 1 ? `Medicine ${index + 1}: ` : '');
    lines.push(`${ordinal}${parts.join(', ')}${language === 'hi' ? '।' : '.'}`);
  });

  if (unclearCount > 0) {
    lines.push(language === 'hi'
      ? 'बाकी दवा के बारे में डॉक्टर से पूछ लें।'
      : 'Please ask the doctor about the remaining medicine.');
  }
  if (p.advice) lines.push(language === 'hi' ? `डॉक्टर की सलाह: ${p.advice}।` : `Doctor's advice: ${p.advice}.`);
  const follow = followUpText(p, language);
  if (follow) lines.push(follow);
  lines.push(language === 'hi'
    ? 'दवा समय पर लें। कोई परेशानी हो तो डॉक्टर से मिलें।'
    : 'Take your medicines on time. If you feel worse, see the doctor.');

  return { text: lines.join(' '), lines, lang: language };
}

module.exports = { buildInstructions, doseText, frequencyText, timingText, durationText };
