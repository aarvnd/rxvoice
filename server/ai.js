'use strict';
/**
 * Optional AI upgrade for parsing. Completely optional: with no key the
 * built-in rule parser does all the work. With ANTHROPIC_API_KEY (or
 * OPENAI_API_KEY) set, the model's reading of the dictation is used, then
 * checked against the medicine list and the same safety warnings. Any error,
 * timeout or odd output falls straight back to the rule parser.
 */
const { parsePrescription, normalizePrescription, computeWarnings, findMedicineByName, fuzzyMedicine } = require('./parser');

const TIMEOUT_MS = 8000;
const isRealKey = (value) => typeof value === 'string' && value.trim().length > 10 && !/your[_-]?key|placeholder|changeme/i.test(value);
const anthropicKey = () => (isRealKey(process.env.ANTHROPIC_API_KEY) ? process.env.ANTHROPIC_API_KEY.trim() : '');
const openaiKey = () => (isRealKey(process.env.OPENAI_API_KEY) ? process.env.OPENAI_API_KEY.trim() : '');

function aiKeySet() {
  return Boolean(anthropicKey() || openaiKey());
}

const SYSTEM_PROMPT = `You convert an Indian OPD doctor's spoken prescription (English, Hindi or Hinglish) into JSON.
Return ONLY a JSON object with this exact shape, no prose:
{"patient":{"name":"","age":null,"gender":""},"complaints":"","diagnosis":"","medicines":[{"name":"","strength":"","dose":"","frequency":"","timing":"","duration":"","unclear":false,"note":""}],"advice":"","followUp":""}
Rules:
- gender is "M", "F" or "". age is a number or null.
- name is the generic medicine name in English. strength like "650 mg". dose like "1 tablet" or "5 ml".
- frequency is one of "Once a day", "Twice a day", "Three times a day", "Four times a day", "When needed", "Once a week".
- timing like "After food", "Before food", "At night", "Morning", "Morning and evening" or "".
- duration like "5 days" or "1 week". followUp like "After 5 days" or "".
- Never invent a medicine, strength or dose. If you are not sure which medicine was said, copy the spoken words into name and set unclear to true.
- Write complaints, diagnosis in English. Leave anything not spoken as an empty string.`;

async function postJson(url, headers, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: Object.assign({ 'content-type': 'application/json' }, headers),
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function askAnthropic(text) {
  const data = await postJson('https://api.anthropic.com/v1/messages', {
    'x-api-key': anthropicKey(),
    'anthropic-version': '2023-06-01',
  }, {
    model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
    max_tokens: 1200,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: `Dictation:\n${text}` }],
  });
  return (data.content || []).filter((block) => block.type === 'text').map((block) => block.text).join('');
}

async function askOpenAI(text) {
  const data = await postJson('https://api.openai.com/v1/chat/completions', {
    authorization: `Bearer ${openaiKey()}`,
  }, {
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: `Dictation:\n${text}` }],
  });
  return data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
}

function extractJson(raw) {
  const textOut = String(raw || '');
  const start = textOut.indexOf('{');
  const end = textOut.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('no JSON in model output');
  return JSON.parse(textOut.slice(start, end + 1));
}

/** The model's medicine names are re-checked against our own list. */
function verifyMedicines(prescription) {
  prescription.medicines = prescription.medicines.filter((med) => med.name);
  for (const med of prescription.medicines) {
    const known = findMedicineByName(med.name);
    if (known) { med.name = known.name; continue; }
    const firstWord = med.name.toLowerCase().split(/\s+/)[0];
    const fuzzy = fuzzyMedicine(firstWord);
    if (fuzzy && med.name.split(/\s+/).length === 1) {
      med.note = [med.note, `Heard "${med.name}", matched to ${fuzzy.med.name}`].filter(Boolean).join('. ');
      med.name = fuzzy.med.name;
    } else if (!med.unclear) {
      med.note = [med.note, 'Not in built-in medicine list'].filter(Boolean).join('. ');
    }
  }
  return prescription;
}

/**
 * Parse a dictation. Always resolves; never throws.
 * @returns {Promise<{prescription: object, warnings: object[], engine: 'rules'|'ai', aiKeySet: boolean}>}
 */
async function parseSmart(text, lang) {
  const rules = parsePrescription(text, lang);
  const keySet = aiKeySet();
  if (!keySet || !String(text || '').trim()) return Object.assign(rules, { engine: 'rules', aiKeySet: keySet });
  try {
    const raw = anthropicKey() ? await askAnthropic(text) : await askOpenAI(text);
    const candidate = normalizePrescription(extractJson(raw));
    if (!candidate.medicines.length && rules.prescription.medicines.length) throw new Error('model returned no medicines');
    candidate.lang = rules.prescription.lang;
    candidate.transcript = rules.prescription.transcript;
    if (!candidate.patient.name) candidate.patient.name = rules.prescription.patient.name;
    if (candidate.patient.age === null) candidate.patient.age = rules.prescription.patient.age;
    if (!candidate.followUp) candidate.followUp = rules.prescription.followUp;
    candidate.followUpDate = candidate.followUp === rules.prescription.followUp ? rules.prescription.followUpDate : '';
    verifyMedicines(candidate);
    return { prescription: candidate, warnings: computeWarnings(candidate), engine: 'ai', aiKeySet: true };
  } catch (err) {
    console.warn('[ai] falling back to built-in parser:', err.message);
    return Object.assign(rules, { engine: 'rules', aiKeySet: true });
  }
}

module.exports = { parseSmart, aiKeySet };
